/* guard.js - porteiro: a UNICA passagem para a porta MIDI. Tudo que nao esta nesta lista e recusado, leituras inclusive.
   Fontes: PROTOCOL.md, APP_MIDI.md (secoes 1-6), DUALCHAIN_PROTOCOL.md. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(require('../common/engine/instala.js').LT,require('../common/engine/efeito.js'),require('./engine/painel.js'),require('../common/engine/looper.js')); else root.GPGUARD=f(root.INSTALA.LT,root.EFEITO,root.PAINEL,root.LOOPER); })(typeof self!=='undefined'?self:this,function(IN,EF,PN,LP){
'use strict';
// ajustes globais (0x1008): id -> [min,max,posicao dentro dos 72 bytes da tabela 0x1007]
const SET={1:[-20,20,6],2:[0,2,8],3:[0,1,0xA],4:[0,1,0xC],5:[-20,20,0xE],6:[0,1,0x10],7:[0,1,0x12],8:[0,1,0x14],9:[-20,20,0x16],0x24:[0,1,0x46],0x28:[0,2,0x39],
  0x0E:[0,2,0x1C],0x0F:[0,16,0x1E],0x10:[0,16,0x20],0x11:[0,16,0x22],0x12:[0,16,0x24],0x13:[0,4,0x26],0x14:[0,1,0x28],0x15:[0,1,0x2A],0x18:[0,2,0x30],0x23:[0,1,0x44],0x1E:[0,1,0x3A],
  0x0D:[0,2,0x2C],0x1A:['ext',0,0x32],0x1C:['ext',0,0x34],0x0C:[0,2,0x2D],0x1F:['ext',0,0x3C],0x21:['ext',0,0x40]};
// EQ global (0x1005): id -> [min,max]
const EQ={1:[19,20000],8:[20,20000],0xA:[-20,20],9:[0.1,10],0xC:[20,20000],0xE:[-20,20],0xD:[0.1,10],0x10:[20,20000],0x12:[-20,20],0x11:[0.1,10],0x14:[20,20000],0x16:[-20,20],0x15:[0.1,10],0x1C:[20,20001],0x1E:[0,100]};
const SLOTS=[0,1,2,3,4,5,6,7,0x11,0x12,0x13];                                      // chaves da LT
const slotKind=s=>s>=0x11?'combo':s&1?'hold':'tap';
/** Funcao permitida nesse tipo de chave. */
function fnOk(kind,fn,t){ if(t===2&&(kind==='tap'||kind==='hold')&&(fn>=0x1B&&fn<=0x1E||fn>=0x2F&&fn<=0x32)) return true; /* Cena A..H, so na pagina Usuario */ if(!Number.isInteger(fn)||fn<0||fn>0x1A||fn===0x16) return false; const ctrl=(fn>=1&&fn<=4)||fn>=0x17;
  if(kind==='tap') return true; if(kind==='hold') return !ctrl&&fn!==8; if(kind==='combo') return fn!==8; return kind==='ext'&&fn!==0x15; }
const setOk=(id,v)=>{ const t=SET[id]; return !!t&&Number.isInteger(v)&&(t[0]==='ext'?fnOk('ext',v):v>=t[0]&&v<=t[1]); };
const eqOk=(id,v)=>{ const t=EQ[id]; return !!t&&typeof v==='number'&&Number.isFinite(v)&&v>=t[0]-1e-4&&v<=t[1]+1e-4; };
const PNUM={0:[0,100],1:[40,250],2:[0,19],3:[0,100],4:[0,100],5:[0,1],6:[-100,100]};
const ID=[0x21,0x25,0x7E,0x47,0x50,0x2D,0x32];
class GuardError extends Error{ constructor(m){ super('mensagem bloqueada pelo programa: '+m); this.code='guard'; } }
const no=m=>{ throw new GuardError(m); };

// formato fixo da gravacao de preset (1184 bytes): [posicao, tipo, tamanho]
const WR=[[0,0,4],[8,1,4],[16,2,88],[0x6C,8,16]]; for(let k=0;k<11;k++) WR.push([0x80+72*k,0x14,68]); for(let i=0;i<9;i++) WR.push([0x398+16*i,0xC,12]); for(let i=0;i<3;i++) WR.push([0x428+8*i,0x10,4]); for(let i=0;i<8;i++) WR.push([0x440+12*i,0xF,8]);

const crc32=u=>{ let c=~0; for(const x of u){ c^=x; for(let k=0;k<8;k++) c=c>>>1^(0xEDB88320&-(c&1)); } return ~c>>>0; };
class Guard{
  constructor(cat){ this.cat=cat; this.m=null; this.once=null; this.fx=null; this.fxd=null; this.refused=[]; }
  /** Autoriza UMA exclusao, pedida e confirmada pelo usuario. kind: ir | snap | nam */
  permitDelete(kind,slot){ const lim={ir:[20,0x17,0],snap:[17,0x29,0],nam:[32,0x29,0x40]}[kind]; if(!lim||!Number.isInteger(slot)||slot<0||slot>=lim[0]) no('exclusão inválida'); this.once={id:lim[1],v:lim[2]+slot,t:Date.now()}; }
  /** Autoriza UMA gravacao de efeito proprio: so este arquivo, neste lugar, salvo uma vez. */
  permitEfeito(k,bytes){ const b=Uint8Array.from(bytes||[]); if(!IN.vaga(k)) no('lugar de efeito inválido'); try{ EF.ler(b); }catch(x){ no('efeito inválido'); } if(b.length>IN.MAX) no('efeito grande demais'); this.fx={k,b,crc:crc32(b),st:0,at:0,tok:0}; }
  /** Autoriza UMA retirada de efeito proprio. */
  permitTirar(k){ if(!IN.vaga(k)) no('lugar de efeito inválido'); this.fxd={k,t:Date.now()}; }
  /** Mensagem 0x1003 versao 4: 9, 0 e 8 so leem; 1, 2, 3 e 6 so com o arquivo confirmado, nesta ordem; 7 so com permissao. */
  _efeito(v,n){ if(n<16||v[3]) return false; const x=new DataView(v.buffer,v.byteOffset,n), r=x.getUint32(4,true), a=x.getUint32(8,true), b=x.getUint32(12,true), l=n-16, p=v.subarray(16), F=this.fx;
    switch(v[1]){ case 9: case 0: return !l&&!r&&!a&&!b; case 8: return !l&&!r&&a<=IN.NV&&!b;
      case 1: if(l||!F||F.st!==0||r!==F.crc||a!==F.b.length||b) return false; F.st=1; return true;
      case 2: if(!F||F.st!==1||r!==F.crc||a!==F.at||!b||(F.tok&&b!==F.tok)||!l||l>1024||a+l>F.b.length||!p.every((y,i)=>y===F.b[a+i])) return false; F.tok=b; F.at+=l; return true;
      case 3: if(l||!F||F.st!==1||F.at!==F.b.length||r!==F.crc||a||b!==F.tok) return false; F.st=2; return true;
      case 6: this.fx=null; return !l&&!!F&&F.st===2&&r===F.crc&&a===F.k&&!b;
      case 7: { const D=this.fxd; this.fxd=null; return !l&&!!D&&Date.now()-D.t<15000&&!r&&a===D.k&&!b; }
      case 5: this.fx=null; return !l&&!r&&!a&&!b; default: return false; } }
  /** Confere um quadro. Lanca GuardError se ele nao puder sair. */
  check(b){ try{ this._frame(b); }catch(e){ this.m=null; this.refused.push(e.message); if(this.refused.length>50) this.refused.shift(); throw e; } }
  _frame(b){
    if(LP.ok(b)) return;                                                               // looper: CC 59 a 68, nada mais
    if(!b||b.length<14||b.length>14+2*183||b[0]!==0xF0||b[b.length-1]!==0xF7||ID.some((x,i)=>b[i+1]!==x)) no('não é um quadro da GP-200');
    for(let i=8;i<b.length-1;i++) if(!Number.isInteger(b[i])||b[i]<0||b[i]>(i<13?127:15)) no('byte inválido');
    if(b.length%2) no('tamanho ímpar');
    const cmd=b[8], n=b[9]|b[10]<<7, off=b[11]|b[12]<<7, c=(b.length-14)>>1; if(cmd!==0x11&&cmd!==0x12) no('comando '+cmd); if(c<1||off+c>n) no('tamanho incoerente');
    const p=new Uint8Array(c); for(let i=0;i<c;i++) p[i]=b[13+2*i]<<4|b[14+2*i];
    if(off===0){ if(c<Math.min(n,183)) no('quadro incompleto'); this.m=null; const type=p[0]|p[1]<<8;
      if(n>183&&!(cmd===0x12&&((n===1184&&type===0)||(n===4124&&type===0x100A)||(n===8220&&type===0x1013)))&&!(cmd===0x11&&type===0x1003&&n<=1044&&p[4]===4&&p[5]===2&&this.fx&&this.fx.st===1)) no('mensagem longa desconhecida');
      this.m={cmd,n,at:0,d:new Uint8Array(n)}; if(n>183) this._head(p,n); }
    const m=this.m; if(!m||m.cmd!==cmd||m.n!==n||m.at!==off) no('quadro fora de ordem');
    m.d.set(p,off); m.at+=c; if(m.at<n) return; this.m=null; this._msg(cmd,m.d);                          // o ultimo quadro so sai se a mensagem inteira for valida
  }
  _head(p,n){ const len=p[2]|p[3]<<8; if(n===1184){ this._wrHead(p); return; } if(len!==n-4) no('tamanho incoerente'); if((p[0]|p[1]<<8)===0x1003) return; this._item(p[0]|p[1]<<8,p.subarray(4)); }
  _item(t,v){ const s=v[0]|v[1]<<8; if(t===0x100A?s>=20:!(s<=16||(s>=0x40&&s<=0x5F))) no('slot '+s); if(v[2]||v[3]) no('cabeçalho'); this._name(v.subarray(8,24)); }
  _name(a,empty){ if(!a[0]&&!empty) no('nome vazio'); let end=false; for(const c of a){ if(!c) end=true; else if(end||c<32||c>126) no('nome inválido'); } }
  _wrHead(p){ const pc=p[6]; if(p[0]||p[1]||p[2]!==4||p[3]||p[4]!==1||p[5]||p[7]||p[8]!==1||p[9]||p[10]!==4||p[11]||p[12]!==pc||p[13]||p[14]!==pc||p[15]) no('cabeçalho de preset'); }
  _msg(cmd,d){
    const dv=new DataView(d.buffer), u16=o=>dv.getUint16(o,true), R=[]; let at=0;
    while(at<d.length){ if(d.length-at<4) no('registro cortado'); const t=u16(at), n=u16(at+2); if(at+4+n>d.length) no('registro cortado'); R.push({t,v:d.subarray(at+4,at+4+n),n}); at+=4+n; }
    if(cmd===0x12&&d.length===1184) return this._preset(d,dv);
    let pre=false; if(R[0].t===0){ const h=R.shift(); if(h.n!==4||h.v[1]||h.v[3]||h.v[0]>1||R.length!==1) no('prefixo'); pre=true; if(h.v[0]===1&&!(cmd===0x11&&R[0].t===1)) no('prefixo'); }
    if(R.length!==1) no('mais de um registro');
    const {t,v,n}=R[0], x=new DataView(v.buffer,v.byteOffset,v.byteLength), z=(a,b)=>{ for(let i=a;i<b;i++) if(v[i]) return false; return true; }, need=(ok,w)=>{ if(!ok) no('tipo 0x'+t.toString(16)+(w?' ('+w+')':'')); };
    if(cmd===0x11){ switch(t){
      case 1: return need(pre&&n===4&&!v[3]&&(d[4]===1?v[0]===v[2]&&!v[1]:v[0]===0xFF&&v[1]===0xFF)&&d[6]===v[2],'leitura');
      case 0x1006: case 0x1007: return need(!pre&&n===0);
      case 7: return need(!pre&&n===4&&z(1,4));
      case 0x1003: if(v[0]===5) return need(!pre&&PN.pode('lt',v),'cor da luz'); if(v[0]===4) return need(!pre&&this._efeito(v,n),'efeito'); return need(!pre&&n===4&&!v[3]&&(v[0]===1?z(1,4):v[0]===2?(v[1]===0?!v[2]:v[1]===5&&v[2]<=9):v[0]===3&&z(1,4)));
      case 0x1008: return need(!pre&&n===4&&!v[1]&&!!SET[v[0]]&&z(2,4),'id '+x.getUint16(0,true));
      case 0x100F: return need(!pre&&n===4&&v[0]<=2&&!v[1]&&SLOTS.includes(v[2])&&!v[3]);
      case 0x1005: return need(!pre&&n===8&&!v[1]&&!!EQ[v[0]]&&z(2,8));
      case 0x0F: return need(pre&&n===8&&v[0]<8&&z(1,8));
      case 0x1009: return need(!pre&&n===24&&v[0]<20&&!v[1]&&v[2]===1&&z(3,24));
      case 0x1012: return need(!pre&&n===24&&(v[0]<=16||(v[0]>=0x40&&v[0]<=0x5F))&&!v[1]&&v[2]===1&&z(3,24));
      default: return need(false,'leitura fora da lista'); } }
    switch(t){
      case 5: return need(pre&&n===12&&v[0]<=10&&v[1]<=12&&Number.isFinite(x.getFloat32(8,true)),'parâmetro');
      case 0x15: return need(!pre&&n===4&&v[0]<=10&&v[1]<=1,'liga/desliga');
      case 0x16: { const m=n===8&&v[0]<=10&&this.cat.dec(v[0],x.getUint32(4,true)); return need(pre&&!!m,'modelo'); }
      case 6: { const k=PNUM[v[0]], u=n===4?x.getInt16(2,true):NaN; return need(pre&&n===4&&!v[1]&&!!k&&u>=k[0]&&u<=k[1],'valor'); }
      case 8: return need(pre&&n===16&&v[2]<=11&&v[3]<=11&&perm(v.subarray(4,15)),'cadeia');
      case 0x0C: { const g=v[0]>>4, e=v[0]&15; return need(pre&&n===12&&g<=2&&e<=2&&(v[1]===0xFF||(v[1]<=10&&v[2]<=12))&&Number.isFinite(x.getFloat32(4,true))&&Number.isFinite(x.getFloat32(8,true)),'EXP'); }
      case 0x0F: return need(pre&&n===8&&v[0]<8&&z(1,4),'CTRL');
      case 0x10: return need(pre&&n===4&&v[0]<=2&&(v[1]<=10?v[2]<=12:(v[1]===0xB||v[1]===0xC||v[1]===0xFF)&&!v[2])&&!v[3],'acesso rápido');
      case 0x1003: if(n===4) return need(!pre&&v[0]===2&&!v[3]&&(v[1]===1||v[1]===4?!v[2]:(v[1]===2||v[1]===3)&&v[2]<=7),'cena'); return need(!pre&&n===12&&abOk(v),'A/B');
      case 7: case 9: case 11: need(pre&&n===(t===11?44:20)&&z(1,4),'texto'); return this._name(v.subarray(4),true);
      case 0x2003: need(!pre&&n===20&&z(1,4),'gravar'); return this._name(v.subarray(4));
      case 0x1001: { const u=n===4?u16le(v,2):-1, k=[[0,99],[0,100],[40,250]][v[0]]; return need(pre&&!!k&&!v[1]&&u>=k[0]&&u<=k[1],'bateria'); }
      case 0x1011: return need(pre&&n===4&&!v[0]&&!v[1]&&v[2]<=1&&!v[3],'bateria');
      case 0x1005: return need(!pre&&n===8&&!v[1]&&z(2,4)&&eqOk(v[0],x.getFloat32(4,true)),'EQ');
      case 0x100F: return need(!pre&&n===4&&v[0]<=2&&!v[1]&&SLOTS.includes(v[2])&&fnOk(slotKind(v[2]),v[3],v[0]),'chave');
      case 0x1008: { need(!pre&&n===4,'tamanho'); const id=u16le(v,0), val=x.getInt16(2,true); if(id===0) return need(val>=0&&val<=255,'preset');
        if(id===0x17||id===0x29){ const o=this.once; this.once=null; return need(!!o&&o.id===id&&o.v===val&&Date.now()-o.t<15000,'exclusão sem pedido do usuário'); }
        return need(setOk(id,val),'id '+id+' valor '+val); }
      case 0x100A: case 0x1013: { need(!pre&&n===(t===0x100A?4120:8216),'tamanho'); this._item(t,v); let s=0; for(let i=24;i<n;i++) s+=v[i]; return need(x.getUint32(4,true)===s>>>0,'soma'); }
      case 0x100C: case 0x1015: { need(!pre&&n===20&&z(1,4)&&(t===0x100C?v[0]<20:v[0]<=16||(v[0]>=0x40&&v[0]<=0x5F)),'slot'); return this._name(v.subarray(4,20)); }
      default: return need(false,'escrita fora da lista'); }
  }
  _preset(d,dv){ this._wrHead(d); const bad=w=>no('preset: '+w); for(const [o,t,n] of WR) if(dv.getUint16(o,true)!==t||dv.getUint16(o+2,true)!==n) bad('estrutura');
    if(dv.getUint16(0x1C,true)>19) bad('estilo'); if(!perm(d.subarray(0x74,0x7F))) bad('cadeia'); if(d[0x72]>11||d[0x73]>11) bad('loop');
    for(let k=0;k<11;k++){ const o=0x80+72*k; if(d[o+4]!==k||!this.cat.dec(k,dv.getUint32(o+8,true))) bad('bloco '+k); for(let i=0;i<15;i++) if(!Number.isFinite(dv.getFloat32(o+12+4*i,true))) bad('valor inválido'); }
    for(let i=0;i<9;i++) for(const q of [8,12]) if(!Number.isFinite(dv.getFloat32(0x398+16*i+q,true))) bad('EXP'); }
}
const u16le=(v,o)=>v[o]|v[o+1]<<8;
function perm(a){ let m=0; for(const x of a){ if(x>10||m>>x&1) return false; m|=1<<x; } return m===2047; }
function abOk(v){ const i8=o=>v[o]<<24>>24; return v[0]===1&&v[1]<=1&&!v[10]&&!v[11]&&(v[1]===0?v.subarray(2,12).every(x=>!x):v[2]<=v[3]&&v[3]<=v[4]&&v[4]<=11&&v[5]<=1&&Math.abs(i8(6))<=95&&v[7]<=200&&Math.abs(i8(8))<=100&&Math.abs(i8(9))<=100); }
return {Guard,GuardError,SET,EQ,SLOTS,slotKind,fnOk,setOk,eqOk};
});
