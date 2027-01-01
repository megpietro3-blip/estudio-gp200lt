/* guard.js - porteiro: a UNICA passagem para a porta MIDI. Tudo que nao esta nesta lista e recusado, leituras inclusive.
   Fonte: GP-200 Custom 0.8.2 Public Protocol 1.2.6 (capitulos 1 a 7). */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(require('../../common/engine/instala.js'),require('../../common/engine/efeito.js'),require('./engine/painel.js'),require('../../common/engine/looper.js')); else root.GPGUARD=f(root.INSTALA,root.EFEITO,root.PAINEL,root.LOOPER); })(typeof self!=='undefined'?self:this,function(IN,EF,PN,LP){
'use strict';
// ajustes globais (0x1008): seletor -> [min,max,posicao nos 72 bytes da leitura 0x1007,largura]
const SET={1:[-20,20,6],2:[0,2,8],3:[0,1,10],4:[0,1,12],5:[-20,20,14],6:[0,1,16],7:[0,1,18],8:[0,1,20],9:[-20,20,22],12:[0,2,45,1],14:[0,2,28],15:[0,16,30],16:[0,16,32],17:[-1,16,34],18:[-1,16,36],19:[0,4,38],20:[0,1,40],21:[0,1,42],
  24:[0,2,48],30:[0,1,58],31:[0,26,60],33:[0,26,64],35:[0,1,68],36:[0,1,70],40:[0,2,57,1]};
// EQ global (0x1005): seletor -> [min,max,1 = liga/desliga]
const EQ={0:[0,1,1],1:[19,20000],7:[0,1,1],8:[20,20000],9:[.1,10],10:[-20,20],11:[0,1,1],12:[20,20000],13:[.1,10],14:[-20,20],15:[0,1,1],16:[20,20000],17:[.1,10],18:[-20,20],19:[0,1,1],20:[20,20000],21:[.1,10],22:[-20,20],27:[0,1,1],28:[20,20001],30:[0,100]};
const SLOTS=[...Array(20).keys()];                                                 // 2i toque, 2i+1 segurar, 16..19 duas juntas
const NAMREC=7552, ABLEN=32, MX=0x3145584D;
const fnOk=fn=>Number.isInteger(fn)&&fn>=0&&fn<=26;
const setOk=(id,v)=>{ const t=SET[id]; return !!t&&Number.isInteger(v)&&v>=t[0]&&v<=t[1]; };
const eqOk=(id,v)=>{ const t=EQ[id]; return !!t&&typeof v==='number'&&Number.isFinite(v)&&(t[2]?v===0||v===1:v>=t[0]-1e-4&&v<=t[1]+1e-4); };
const PNUM={0:[0,100],1:[40,250],2:[0,19],3:[0,100],4:[0,100],5:[0,1],6:[-100,100]};
const ID=[0x21,0x25,0x7E,0x47,0x50,0x2D,0x32];
class GuardError extends Error{ constructor(m){ super('mensagem bloqueada pelo programa: '+m); this.code='guard'; } }
const no=m=>{ throw new GuardError(m); };
const TAB=new Uint32Array(256).map((_,i)=>{ for(let k=0;k<8;k++) i=i&1?i>>>1^0xEDB88320:i>>>1; return i; });
const crc32=u=>{ let c=0xFFFFFFFF; for(let i=0;i<u.length;i++) c=TAB[(c^u[i])&255]^c>>>8; return ~c>>>0; };

// formato fixo da gravacao de preset (1184 bytes): [posicao, tipo, tamanho]
const WR=[[0,0,4],[8,1,4],[16,2,88],[0x6C,8,16]]; for(let k=0;k<11;k++) WR.push([0x80+72*k,0x14,68]); for(let i=0;i<9;i++) WR.push([0x398+16*i,0xC,12]); for(let i=0;i<3;i++) WR.push([0x428+8*i,0x10,4]); for(let i=0;i<8;i++) WR.push([0x440+12*i,0xF,8]);

class Guard{
  constructor(cat){ this.cat=cat; this.m=null; this.once=null; this.nam=null; this.fx=null; this.refused=[]; }
  /** Autoriza UMA exclusao, pedida e confirmada pelo usuario. kind: ir | snap */
  permitDelete(kind,slot){ const lim={ir:[20,23],snap:[10,41]}[kind]; if(!lim||!Number.isInteger(slot)||slot<0||slot>=lim[0]) no('exclusão inválida'); this.once={id:lim[1],v:slot,t:Date.now()}; }
  /** Autoriza UMA gravacao de NAM: so este registro, neste slot, com um unico COMMIT. */
  permitNam(slot,rec){ if(!Number.isInteger(slot)||slot<0||slot>31||!rec||rec.length!==NAMREC) no('NAM inválido'); const r=Uint8Array.from(rec), d=new DataView(r.buffer);
    if(d.getUint32(0,true)!==0x314D414E||d.getUint32(4,true)!==slot||d.getUint32(12,true)!==0x41324C31||d.getUint32(8,true)!==crc32(r.subarray(64,7548))) no('registro de NAM inválido');
    let z=false; for(let i=16;i<48;i++){ if(!r[i]) z=true; else if(z||i>=32||!/[A-Za-z0-9 _-]/.test(String.fromCharCode(r[i]))) no('nome de NAM inválido'); } if(!r[16]) no('nome de NAM vazio');
    for(let i=48;i<64;i++) if(r[i]) no('registro de NAM inválido'); if(r.subarray(7548).some(x=>x)) no('registro de NAM inválido'); for(let i=64;i<7548;i+=4) if(!Number.isFinite(d.getFloat32(i,true))) no('peso de NAM inválido'); if(!(d.getFloat32(7544,true)>0)) no('escala de NAM inválida');
    this.nam={slot,r,st:0,at:0}; }
  /** Autoriza UMA gravacao de efeito proprio: so este arquivo, neste lugar, salvo uma vez. */
  permitEfeito(k,bytes){ const v=IN.VAGAS[k-1], b=Uint8Array.from(bytes||[]); if(!v||v.k!==k||v.f===3) no('lugar de efeito inválido'); let e; try{ e=EF.ler(b); }catch(x){ no('efeito inválido'); } if(b.length>IN.MAX||e.ocupa>v.cabe) no('o efeito não cabe nesse lugar'); this.fx={k,b,crc:crc32(b),st:0,at:0,tok:0}; }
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
      if(n>183&&!((cmd===0x12&&((n===1184&&type===0)||(n===4124&&type===0x100A)||(n===8220&&type===0x1013)))||(cmd===0x11&&n<=1060&&type===0x1009))) no('mensagem longa desconhecida');
      this.m={cmd,n,at:0,d:new Uint8Array(n)}; if(n>183) this._head(p,n); }
    const m=this.m; if(!m||m.cmd!==cmd||m.n!==n||m.at!==off) no('quadro fora de ordem');
    m.d.set(p,off); m.at+=c; if(m.at<n) return; this.m=null; this._msg(cmd,m.d);                          // o ultimo quadro so sai se a mensagem inteira for valida
  }
  _head(p,n){ const len=p[2]|p[3]<<8, t=p[0]|p[1]<<8; if(n===1184){ this._wrHead(p); return; } if(len!==n-4) no('tamanho incoerente'); if(t===0x1009){ if((p[6]===2||p[6]===7)&&p[7]===3) return; if(p[6]===6&&p[7]===2){ if(!this.fx||this.fx.st!==1) no('bloco de efeito sem pedido do usuário'); return; } if(!this.nam||p[6]!==5||p[7]!==2) no('bloco de NAM sem pedido do usuário'); return; } this._item(t,p.subarray(4)); }
  _item(t,v){ const s=v[0]|v[1]<<8; if(s>=(t===0x100A?20:10)) no('slot '+s); if(v[2]||v[3]) no('cabeçalho'); this._name(v.subarray(8,24)); }
  _name(a,empty){ if(!a[0]&&!empty) no('nome vazio'); let end=false; for(const c of a){ if(!c) end=true; else if(end||c<32||c>126) no('nome inválido'); } }
  _wrHead(p){ const pc=p[6]; if(p[0]||p[1]||p[2]!==4||p[3]||p[4]!==1||p[5]||p[7]||p[8]!==1||p[9]||p[10]!==4||p[11]||p[12]!==pc||p[13]||p[14]!==pc||p[15]) no('cabeçalho de preset'); }
  _msg(cmd,d){
    const dv=new DataView(d.buffer), u16=o=>dv.getUint16(o,true), R=[]; let at=0;
    while(at<d.length){ if(d.length-at<4) no('registro cortado'); const t=u16(at), n=u16(at+2); if(at+4+n>d.length) no('registro cortado'); R.push({t,v:d.subarray(at+4,at+4+n),n}); at+=4+n; }
    if(cmd===0x12&&d.length===1184) return this._preset(d,dv);
    let pre=false; if(R[0].t===0){ const h=R.shift(); if(h.n!==4||h.v[1]||h.v[3]||h.v[0]>1||R.length!==1) no('prefixo'); pre=true; if((h.v[0]||h.v[2])&&!(cmd===0x11&&R[0].t===1&&h.v[0]===1)) no('prefixo'); }
    if(R.length!==1) no('mais de um registro');
    const {t,v,n}=R[0], x=new DataView(v.buffer,v.byteOffset,v.byteLength), z=(a,b)=>{ for(let i=a;i<b;i++) if(v[i]) return false; return true; }, need=(ok,w)=>{ if(!ok) no('tipo 0x'+t.toString(16)+(w?' ('+w+')':'')); };
    if(cmd===0x11){ switch(t){
      case 1: return need(pre&&n===4&&!v[3]&&(d[4]===1?v[0]===v[2]&&!v[1]&&d[6]===v[2]:v[0]===0xFF&&v[1]===0xFF&&!v[2]&&!d[6]),'leitura');
      case 0x1006: return need(!pre&&n===0);
      case 0x1003: if(n===4) return need(!pre&&v[0]===3&&z(1,4),'carga do processador'); return need(!pre&&PN.pode('gp',v),'cor da luz');
      case 0x1009: if(n===32&&u16le(v,0)===0x5346) return need(!pre&&sfuOk(v,x),'chave de cena'); if(n>=32) return need(!pre&&this._mx(x,v,n),'extensão'); return need(!pre&&n===24&&v[0]<20&&!v[1]&&v[2]===1&&z(3,24));
      case 0x1012: return need(!pre&&n===24&&v[0]<10&&!v[1]&&v[2]===1&&z(3,24));
      default: return need(false,'leitura fora da lista'); } }
    switch(t){
      case 5: if(n===12&&v[1]===15) return need(pre&&v[0]===10&&z(2,4)&&!!this.cat.dec(10,x.getUint32(4,true))&&v[8]<=6&&v[10]===0x43&&v[11]===0x53,'cena'); { const m=n===12&&v[0]<=10&&this.cat.dec(v[0],x.getUint32(4,true)), q=m&&!m.none&&this.cat.model(m.f,m.i).p.find(p=>p.s===v[1]), y=q?x.getFloat32(8,true):NaN; return need(pre&&z(2,4)&&!!q&&!(v[0]===10&&v[1]>=13)&&Number.isFinite(y)&&((y>=q.mn-1e-3&&y<=q.mx+1e-3)||(q.sy!==undefined&&y>=0&&y<=10)),'parâmetro'); }
      case 0x15: return need(pre&&n===4&&v[0]<=10&&v[1]<=1&&z(2,4),'liga/desliga');
      case 0x16: { const m=n===8&&v[0]<=10&&this.cat.dec(v[0],x.getUint32(4,true)); return need(pre&&!!m&&z(1,4),'modelo'); }
      case 6: { const k=PNUM[v[0]], u=n===4?x.getInt16(2,true):NaN; return need(pre&&n===4&&!v[1]&&!!k&&u>=k[0]&&u<=k[1],'valor'); }
      case 7: case 9: case 11: need(pre&&n===(t===11?44:20)&&z(1,4),'texto'); return this._name(v.subarray(4),true);
      case 8: return need(pre&&n===16&&!v[1]&&v[2]<=11&&v[3]<=11&&perm(v.subarray(4,15))&&!v[15],'cadeia');
      case 0x0D: return need(pre&&n===4&&expId(v[0])&&(v[1]===0xFF?!v[2]:v[1]<=10&&v[2]<=14)&&!v[3],'EXP');
      case 0x0E: return need(pre&&n===8&&v[0]<=1&&expId(v[1])&&z(2,4)&&Number.isFinite(x.getFloat32(4,true)),'EXP');
      case 0x0F: return need(pre&&n===8&&v[0]<8&&z(2,4),'CTRL');
      case 0x10: return need(pre&&n===4&&v[0]<=2&&(v[1]<=10?v[2]<=14:(v[1]===11||v[1]===12||v[1]===0xFF)&&!v[2])&&!v[3],'acesso rápido');
      case 0x1001: { const u=n===4?u16le(v,2):-1, k=[[0,99],[0,100],[40,250]][v[0]]; return need(!pre&&!!k&&!v[1]&&u>=k[0]&&u<=k[1],'bateria'); }
      case 0x1011: return need(!pre&&n===4&&!v[0]&&!v[1]&&v[2]<=1&&!v[3],'bateria');
      case 0x1005: return need(!pre&&n===8&&!v[1]&&z(2,4)&&eqOk(v[0],x.getFloat32(4,true)),'EQ');
      case 0x100F: return need(!pre&&n===4&&v[0]<=2&&!v[1]&&v[2]<=19&&fnOk(v[3]),'chave');
      case 0x1008: { need(!pre&&n===4,'tamanho'); const id=u16le(v,0), val=x.getInt16(2,true); if(id===0) return need(val>=0&&val<=255,'preset');
        if(id===23||id===41){ const o=this.once; this.once=null; return need(!!o&&o.id===id&&o.v===val&&Date.now()-o.t<15000,'exclusão sem pedido do usuário'); }
        return need(setOk(id,val),'id '+id+' valor '+val); }
      case 0x2003: need(!pre&&n===20&&z(1,4),'gravar'); return this._name(v.subarray(4));
      case 0x100A: case 0x1013: { need(!pre&&n===(t===0x100A?4120:8216),'tamanho'); this._item(t,v); let s=0; for(let i=24;i<n;i++) s+=v[i]; need(x.getUint32(4,true)===s>>>0,'soma'); return need(t===0x100A||snapOk(v.subarray(24)),'captura fora do formato'); }
      case 0x100C: case 0x1015: need(!pre&&n===20&&z(1,4)&&v[0]<(t===0x100C?20:10),'slot'); return this._name(v.subarray(4,20));
      default: return need(false,'escrita fora da lista'); }
  }
  /** Extensao MXE1: servico, operacao e argumentos de cada pedido permitido. */
  _mx(x,v,n){ const u=o=>x.getUint32(o,true), k=v[2]+'/'+v[3], r=u(16), a=u(20), b=u(24), l=u(28), p=v.subarray(32), N=this.nam; if(x.getUint16(0,true)!==0x584D||u(4)!==MX||!u(8)||x.getUint16(12,true)!==1||x.getUint16(14,true)||l!==n-32) return false;
    switch(k){
      case '0/0': case '1/0': case '1/2': case '2/0': case '3/1': return !l&&!r&&!a&&!b;
      case '1/1': return l===ABLEN&&!a&&!b&&abOk(p);
      case '1/3': return l===4&&!r&&!a&&!b&&p[1]<=1&&Math.abs(p[2]<<24>>24)<=100&&!p[3];
      case '2/1': return !l&&a<4144&&!!b;
      case '3/0': case '5/0': return !l&&!r&&a<32&&!b;
      case '4/0': return l===44&&!r&&!a&&!b&&[...Array(11).keys()].every(i=>!!this.cat.dec(i,x.getUint32(32+4*i,true)));
      case '7/0': case '7/7': case '2/6': case '7/6': return !l&&!r&&!a&&!b;
      case '2/2': case '7/2': if(l||b||a!==(v[2]===7?6800:4144)) return false; this.sc={sv:v[2],r,at:0,len:a,tok:0}; return true;
      case '2/3': case '7/3': { const S=this.sc; if(!S||S.sv!==v[2]||r!==S.r||a!==S.at||!b||(S.tok&&b!==S.tok)||!l||a+l>S.len) return false; S.tok=b; S.at+=l; return true; }
      case '2/4': case '7/4': { const S=this.sc; this.sc=null; return !l&&!!S&&S.sv===v[2]&&S.at===S.len&&r===S.r&&b===S.tok&&!a; }
      case '2/5': return !l&&!a&&!b;
      case '7/1': return !l&&a<6800;
      case '5/5': return !l&&a<32&&b<NAMREC;
      case '5/1': if(l||!N||N.st!==0||a!==N.slot||b!==NAMREC) return false; N.st=1; N.rev=r; return true;
      case '5/2': if(!N||N.st!==1||r!==N.rev||a!==N.at||!b||(N.tok&&b!==N.tok)||!l||a+l>NAMREC||!p.every((y,i)=>y===N.r[a+i])) return false; N.tok=b; N.at+=l; return true;
      case '5/3': if(l||!N||N.st!==1||r!==N.rev||a!==N.slot||b!==N.tok||N.at!==NAMREC) return false; this.nam=null; return true;
      case '5/4': this.nam=null; return !l&&!r&&!a&&!b;
      // efeitos proprios: 9, 0 e 8 so leem; 1, 2, 3 e 6 so com o arquivo confirmado, nesta ordem
      case '6/9': case '6/0': return !l&&!r&&!a&&!b;
      case '6/8': return !l&&!r&&a<=IN.NV&&b<16;
      case '6/1': { const F=this.fx; if(l||!F||F.st!==0||r!==F.crc||a!==F.b.length||b) return false; F.st=1; return true; }
      case '6/2': { const F=this.fx; if(!F||F.st!==1||r!==F.crc||a!==F.at||!b||(F.tok&&b!==F.tok)||!l||a+l>F.b.length||!p.every((y,i)=>y===F.b[a+i])) return false; F.tok=b; F.at+=l; return true; }
      case '6/3': { const F=this.fx; if(l||!F||F.st!==1||F.at!==F.b.length||r!==F.crc||a||b!==F.tok) return false; F.st=2; return true; }
      case '6/6': { const F=this.fx; this.fx=null; return !l&&!!F&&F.st===2&&r===F.crc&&a===F.k&&!b; }
      case '6/5': this.fx=null; return !l&&!r&&!a&&!b;
      default: return false; } }
  _preset(d,dv){ this._wrHead(d); const bad=w=>no('preset: '+w); for(const [o,t,n] of WR) if(dv.getUint16(o,true)!==t||dv.getUint16(o+2,true)!==n) bad('estrutura');
    if(dv.getUint16(0x14,true)!==d[6]||dv.getUint16(0x70,true)!==d[6]) bad('slot'); if(dv.getUint16(0x1C,true)>19) bad('estilo'); if(!perm(d.subarray(0x74,0x7F))) bad('cadeia'); if(d[0x72]>11||d[0x73]>11) bad('loop');
    const md=d[0x22], w=dv.getUint32(0x80+720+12+52,true); if(md>1&&!(md>=0x80&&md<=0x8B&&d[0x72]<=(md&15)&&(md&15)<=d[0x73]&&w>>>20===0x434&&(w>>>8&15)===d[0x72]&&(w>>>12&15)===(md&15)&&(w>>>16&15)===d[0x73])) bad('A/B');
    let nam=0; for(let k=0;k<11;k++){ const o=0x80+72*k, m=d[o+4]===k&&this.cat.dec(k,dv.getUint32(o+8,true)); if(!m) bad('bloco '+k); if(m.f===11&&!m.none) nam++; const q=!m.none&&this.cat.model(m.f,m.i).p; if(q) for(const z of q) if(!z.x&&!(k===10&&z.s>=13)&&!Number.isFinite(dv.getFloat32(o+12+4*z.s,true))) bad('valor inválido'); } if(nam>1) bad('mais de um NAM');
    for(let i=0;i<9;i++) for(const q of [8,12]) if(!Number.isFinite(dv.getFloat32(0x398+16*i+q,true))) bad('EXP'); }
}
const u16le=(v,o)=>v[o]|v[o+1]<<8, expId=b=>b>>4<=2&&(b&15)<=2;
function perm(a){ let m=0; for(const x of a){ if(x>10||m>>x&1) return false; m|=1<<x; } return m===2047; }
/** Estado A/B de 32 bytes, com a conferencia do capitulo 3. */
function abOk(p){ const d=new DataView(p.buffer,p.byteOffset,32), u=o=>d.getUint32(o,true), f=d.getFloat32(16,true); return u(0)<=1&&u(4)<=u(8)&&u(8)<=u(12)&&u(12)<=11&&f>=0&&f<=100&&Math.abs(d.getInt32(20,true))<=32&&u(24)<=1&&u(28)===crc32(p.subarray(0,28)); }
/** Tabela das chaves de cena (SFU1 / SFU2): ler, ou mudar uma posicao. */
function sfuOk(v,x){ const two=v[12]===2, op=u16le(v,2), id=x.getUint32(4,true); if(id!==(two?0x32554653:0x31554653)||(!two&&v[12]!==1)||!x.getUint32(8,true)||v[15]||v.subarray(20).some(y=>y)) return false; if(op===0) return !v[13]&&!v[14]&&!x.getUint32(16,true); if(op!==1) return false; const f=v[14]; return v[13]<16&&(f<=26||(f>=27&&f<=30)||(two&&(f===35||(f>=47&&f<=50)))); }
/** Captura SnapTone como a especificacao pede (capitulo 6). */
function snapOk(b){ const d=new DataView(b.buffer,b.byteOffset,b.byteLength), u=o=>d.getUint32(o,true); if(b.length!==8192||String.fromCharCode(b[0],b[1],b[2],b[3])!=='VTSI'||u(4)!==0x1288||u(0x14)!==0x1200||u(0x78)||u(0x7C)!==0x80||u(0x80)!==0x80||u(0x84)!==0x400||d.getUint16(8,false)!==crc16(b.subarray(12,0x1288))) return false;
  for(let o=0x18;o<0x68;o+=8) if(!Number.isFinite(d.getFloat64(o,true))) return false; for(let o=0x68;o<0x1288;o+=4) if((o<0x78||o>=0x88)&&!Number.isFinite(d.getFloat32(o,true))) return false; for(let i=0x1288;i<8192;i++) if(b[i]) return false; return true; }
function crc16(u){ let c=0xFFFF; for(const x of u){ c^=x; for(let k=0;k<8;k++) c=c&1?c>>>1^0xA001:c>>>1; } return c; }
return {Guard,GuardError,SET,EQ,SLOTS,NAMREC,fnOk,setOk,eqOk,crc32,crc16,snapOk};
});
