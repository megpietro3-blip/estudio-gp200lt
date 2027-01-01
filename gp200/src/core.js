/* core.js - logica do Estudio GP-200, sem DOM: catalogo, IDs, preset, sessao com a pedaleira.
   Fonte: GP-200 Custom 0.8.2 Public Protocol 1.2.6. Usa MidiLink (engine/gp200usb.js) para portas, IR e SnapTone. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(require('./engine/gp200usb.js'),require('./guard.js'),require('../../common/engine/cenas.js'),require('../../common/engine/instala.js'),require('./engine/painel.js'),require('../../common/engine/looper.js'),require('../../common/engine/ordem.js')); else root.GPCORE=f(root.GP200USB,root.GPGUARD,root.GPCENAS,root.INSTALA,root.PAINEL,root.LOOPER,root.GPORDEM); })(typeof self!=='undefined'?self:this,function(U,G,SC,IN,PN,LP,OR){
'use strict';
const MODS=['PRE','WAH','DST','AMP','NR','CAB','EQ','MOD','DLY','RVB','VOL','NAM'], NB=11, CAB=5, EQF=6, PEQ=6, NAM=11;
const RD=1176, PR=1224, B0=0x78, BS=72;
const fin=(v,d)=>Number.isFinite(v)?v:d, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const _f=new Float32Array(1), _u=new Uint32Array(_f.buffer), toU=x=>{ _f[0]=x; return _u[0]; }, toF=u=>{ _u[0]=u>>>0; return _f[0]; };
class PedalError extends Error{ constructor(code,msg){ super(msg); this.code=code; } }

// ------------------------------------------------------------- catalogo e IDs
/** EQ: o indice 6 (EQ parametrico) e o 7 (Vazio) saem trocados nos codigos universais. A troca e a sua propria inversa. */
const eqx=(f,i)=>f===EQF&&(i===6||i===7)?13-i:i;
class Catalog{
  constructor(fams){ this.f=fams.map(f=>Object.assign({},f)); this.peq=true; this._nat(); }
  /** Nosso firmware troca Input e Output do NAM por Gain e Volume. */
  setNam(own){ for(const m of this.f[NAM].models) for(const q of m.p) if(q.s<2) q.n=own?['Gain','Volume'][q.s]:['Input','Output'][q.s]; }
  _nat(){ this.nat=this.f.map((f,k)=>k===NAM?null:new Map(f.models.map(m=>[m.id>>>0,m.i]))); }
  /** Ordem dos CAB lida da pedaleira. So aceita uma lista com os mesmos codigos. */
  setCab(ids){ const M=new Map(this.f[CAB].models.map(m=>[m.id>>>0,m])); if(ids.length!==M.size||new Set(ids).size!==ids.length||!ids.every(x=>M.has(x>>>0))) return false; this.f[CAB].models=ids.map((x,i)=>Object.assign({},M.get(x>>>0),{i})); this._nat(); return true; }
  /** Efeitos proprios instalados: o lugar passa a ter o nome e os controles do efeito novo. */
  setOwn(L){ this.f.forEach((g,f)=>{ if(f!==NAM&&(L.some(e=>e.f===f)||g.models.some(m=>m.fab))) g.models=g.models.map(m=>{ const o=m.fab||m, e=L.find(e=>e.f===f&&e.i===o.i); return e?{i:o.i,id:o.id,n:e.nome||o.n+' (com defeito)',fab:o,own:e,p:e.knobs.map((k,s)=>{ const r=x=>+(+x).toFixed(4); return {s,n:k.nome,mn:r(k.min),mx:r(k.max),st:r(k.passo)||.01,d:r(k.valor)}; })}:o; }); }); }
  /** O catalogo de fabrica, para a IA de timbres: os lugares ocupados por efeitos proprios ficam marcados como fora. */
  fabrica(){ const z=Object.create(this); z.f=this.f.map(g=>Object.assign({},g,{models:g.models.map(m=>m.fab?Object.assign({},m.fab,{fora:true}):m)})); return z; }
  count(f){ return this.f[f].count; }
  /** ID (u32) do modelo i da familia f no bloco pos ; i == count : Vazio. */
  enc(pos,f,i){
    const n=this.f[f]&&this.f[f].count;
    if(!(pos>=0&&pos<NB)||n===undefined||!Number.isInteger(i)||i<0||i>n) throw new PedalError('arg','modelo ou bloco inválido');
    if(f===NAM) return (0xEA0B0000|i)>>>0;
    if(i<n&&f===pos) return this.f[f].models[i].id>>>0;
    return (0xE9000000|f<<16|eqx(f,i))>>>0;
  }
  /** {f,i,none} ou null se o codigo nao e conhecido (nunca lanca). */
  dec(pos,id){
    id>>>=0; const hi=id>>>24;
    if(hi===0xEA||(hi>=0xE5&&hi<=0xE9)){ const f=(id>>>16)&255; if(f>NAM||(hi===0xEA&&f!==NAM)) return null; const i=eqx(f,id&0xFFFF); if(i>this.f[f].count) return null; return {f,i,none:i===this.f[f].count}; }
    const i=this.nat[pos]&&this.nat[pos].get(id); return i===undefined?null:{f:pos,i,none:false};
  }
  model(f,i){ return (this.f[f]&&this.f[f].models[i])||null; }
  /** Modelo com os controles que valem neste bloco. fl: 15 valores; sem ele, so os controles que existem sempre. */
  at(pos,f,i,fl){ const m=this.model(f,i); if(!m) return null; const p=m.p.filter(q=>!isRoute(pos,q.s)&&(!q.x||(fl&&toU(fl[q.x[0]])===q.x[1]))&&!(fl&&isMark(pos,q.s,toU(fl[q.s])))); return p.length===m.p.length?m:Object.assign({},m,{p}); }
}
/** Palavras do bloco VOL que guardam a cadeia A/B: nunca sao controle de efeito. */
const isRoute=(pos,s)=>pos===10&&(s===13||s===14);
/** Outras palavras de roteamento, reconhecidas pela marca: pan dos caminhos (PRE) e FX loop dentro do A/B (WAH). */
const isMark=(pos,s,u)=>s===13&&((pos===0&&u>>>16===0x504E)||(pos===1&&(u>>>16===0x5847||u>>>16===0x5846)));
const DIVS=['1/1','1/2','1/2D','1/2T','1/4','1/4D','1/4T','1/8','1/8D','1/8T','1/16'];   // Sync ligado: 0..10
/** Faixa que vale agora para o parametro q: com o Sync dele ligado, e uma divisao de nota. */
const eff=(q,fl)=>q.sy!==undefined&&fl[q.sy]>=0.5?Object.assign({},q,{mn:0,mx:10,st:1,d:4,o:DIVS,sf:'',div:true}):q;
const legal=(p,v)=>{ v=Number(v); if(!Number.isFinite(v)) return null; const st=p.st||1; v=Math.round(v/st)*st; return +clamp(v,p.mn,p.mx).toFixed(4); };

// ------------------------------------------------------------- preset (1176 bytes = resposta de leitura ; .prst = 1224)
const txt=(d,o,n)=>{ let s=''; for(let i=o;i<o+n&&d[i];i++) s+=d[i]>=32&&d[i]<127?String.fromCharCode(d[i]):'?'; return s; };
const ascii=(s,n)=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,'').slice(0,n);
const putTxt=(d,o,n,s)=>{ s=ascii(s,n); for(let i=0;i<n;i++) d[o+i]=i<s.length?s.charCodeAt(i):0; };
const isPerm=a=>Array.isArray(a)&&a.length===NB&&a.slice().sort((x,y)=>x-y).every((v,i)=>v===i);
function parseData(d){
  if(!d||d.length!==RD) throw new PedalError('file','preset com tamanho errado');
  const v=new DataView(d.buffer,d.byteOffset,d.byteLength), u16=o=>v.getUint16(o,true);
  if(u16(8)!==2||u16(10)!==88||u16(0x64)!==8||u16(0x66)!==16) throw new PedalError('file','preset fora do formato');
  const p={raw:Uint8Array.from(d), pc:u16(0x0C), tempo:u16(0x0E), pvol:d[0x10], pan:v.getInt8(0x13), style:u16(0x14), fx:{send:d[0x16],ret:d[0x18],mode:d[0x1A],p1:d[0x6A],p2:d[0x6B]},
    name:txt(d,0x1C,16), author:txt(d,0x2C,16), note:txt(d,0x3C,40), chain:Array.from(d.subarray(0x6C,0x6C+NB)), blocks:[], exp:[], quick:[], ctrl:[]};
  if(!isPerm(p.chain)){ p.chain=[...Array(NB).keys()]; p.badChain=true; }
  for(let k=0;k<NB;k++){ const o=B0+BS*k; if(u16(o)!==0x14||u16(o+2)!==0x44||d[o+4]!==k) throw new PedalError('file','preset com blocos fora do formato');
    p.blocks.push({id:v.getUint32(o+8,true), on:!!d[o+5], w:[...Array(15)].map((_,i)=>v.getUint32(o+12+4*i,true)), fl:[...Array(15)].map((_,i)=>v.getFloat32(o+12+4*i,true))}); }
  for(let i=0;i<9;i++){ const o=0x390+16*i; p.exp.push({g:d[o+4]>>4,n:d[o+4]&15,mod:d[o+5],par:u16(o+6),max:v.getFloat32(o+8,true),min:v.getFloat32(o+12,true)}); }
  for(let i=0;i<3;i++){ const o=0x420+8*i; p.quick.push({mod:d[o+5],par:u16(o+6)}); }
  for(let i=0;i<8;i++){ const o=0x438+12*i; p.ctrl.push({b:d[o+5],mask:v.getUint32(o+8,true)}); }
  return p;
}
/** Monta os 1176 bytes. Valores de controle fora da faixa nunca saem daqui; o que nao e controle volta bit a bit. */
function buildData(p,cat){
  const d=Uint8Array.from(p.raw), v=new DataView(d.buffer), pc=clamp(p.pc|0,0,255), st=abGet(p);
  d.set([0,0,4,0,1,0,pc,0],0); v.setUint16(0x0C,pc,true); v.setUint16(0x68,pc,true);
  v.setUint16(0x0E,clamp(Math.round(fin(p.tempo,120)),40,250),true); d[0x10]=clamp(Math.round(fin(p.pvol,50)),0,100); v.setInt8(0x13,clamp(Math.round(fin(p.pan,0)),-100,100));
  v.setUint16(0x14,p.style>=0&&p.style<=19?p.style:0,true); d[0x16]=clamp(p.fx.send|0,0,100); d[0x18]=clamp(p.fx.ret|0,0,100); d[0x1A]=st?0x80|st.split:p.fx.mode===1?1:0; d[0x6A]=clamp(p.fx.p1|0,0,11); d[0x6B]=clamp(p.fx.p2|0,0,11);
  putTxt(d,0x1C,16,p.name); putTxt(d,0x2C,16,p.author); putTxt(d,0x3C,40,p.note);
  if(!isPerm(p.chain)) throw new PedalError('file','ordem da cadeia inválida'); p.chain.forEach((k,i)=>{ d[0x6C+i]=k; });
  p.blocks.forEach((b,k)=>{ const o=B0+BS*k; v.setUint16(o,0x14,true); v.setUint16(o+2,0x44,true); d[o+4]=k; d[o+5]=b.on?1:0; const m=cat.dec(k,b.id); v.setUint32(o+8,b.id>>>0,true);
    const md=m&&cat.at(k,m.f,m.i,b.fl);
    for(let i=0;i<15;i++){ const x=b.fl[i], u=Number.isFinite(x)?toU(x):b.w[i], q=md&&md.p.find(z=>z.s===i); if(q&&!isMark(k,i,u)){ const e=eff(q,b.fl); v.setFloat32(o+12+4*i,clamp(fin(x,e.d),e.mn,e.mx),true); } else v.setUint32(o+12+4*i,u,true); } });
  const has=(k,s)=>{ if(k>=NB) return true; const b=p.blocks[k], m=cat.dec(k,b.id), md=m&&cat.at(k,m.f,m.i,b.fl); return !m||!!(md&&md.p.find(z=>z.s===s)); };
  p.exp.forEach((e,i)=>{ const o=0x390+16*i; if(!has(e.mod,e.par)) e={mod:0xFF,par:0,min:0,max:0}; d[o+5]=e.mod; v.setUint16(o+6,e.par,true); v.setFloat32(o+8,fin(e.max,0),true); v.setFloat32(o+12,fin(e.min,0),true); });
  p.quick.forEach((q,i)=>{ const o=0x420+8*i; if(!has(q.mod,q.par)) q={mod:0xFF,par:0}; d[o+5]=q.mod; v.setUint16(o+6,q.par,true); });
  p.ctrl.forEach((c,i)=>{ const o=0x438+12*i; d[o+5]=c.b; v.setUint32(o+8,c.mask>>>0,true); });
  return d;
}
/** Blocos com codigo que este programa nao conhece. */
const unknowns=(p,cat)=>p.blocks.map((b,k)=>cat.dec(k,b.id)?-1:k).filter(k=>k>=0);
function prstSum(d){ let s=0; for(let i=0;i<0x4C4;i++) s+=d[i]; return s>>>0; }
/** .prst -> 1176 bytes. */
function fromPrst(u8){
  if(!u8||u8.length!==PR) throw new PedalError('file','o arquivo .prst deve ter 1224 bytes (tem '+(u8?u8.length:0)+')');
  if(String.fromCharCode(...u8.subarray(0,4))!=='TSRP') throw new PedalError('file','não é um preset .prst da GP-200');
  const d=new Uint8Array(RD); d.set([0,0,4,0,1,0,u8[52],0]); d.set(u8.subarray(48,48+RD-8),8); parseData(d);
  return {data:d, sumOk:new DataView(u8.buffer,u8.byteOffset,PR).getUint32(0x4C4,false)===prstSum(u8)};
}
/** 1176 bytes -> .prst, com o cabecalho da especificacao (capitulo 4). */
function toPrst(d,fmt){ const o=new Uint8Array(PR), v=new DataView(o.buffer), s=(a,t)=>{ for(let i=0;i<4;i++) o[a+i]=t.charCodeAt(i); }, N=RD-8;
  s(0,'TSRP'); v.setUint16(10,fmt===undefined?6:fmt,true); s(16,'2-PG'); v.setUint16(20,0x100,true); v.setUint16(22,1,true); v.setUint32(32,40,true); v.setUint32(36,N+4,true); s(40,'MRAP'); v.setUint32(44,N+4,true);
  o.set(d.subarray(8),48); v.setUint32(0x4C0,N+48,true); v.setUint32(0x4C4,prstSum(o),false); return o; }

// ------------------------------------------------------------- sessao
const H0={type:0,value:new Uint8Array(4)};
const f32=x=>[...new Uint8Array(new Float32Array([x]).buffer)], u32b=x=>[x&255,x>>>8&255,x>>>16&255,x>>>24];
const T_CONF=0x16,T_PAR=5,T_SET=6,T_CHAIN=8,T_EXPT=0x0D,T_EXPV=0x0E,T_CTRL=0x0F,T_QUICK=0x10,T_BYP=0x15,T_CMD=0x1008,T_MX=0x1009;
const BIT={active:0,cab:1,p12:2,chain:3,snap:4,snapw:5,names:7,admit:8,namw:9,namr:10,cabmap:11,pan:12};
const crc32=G.crc32;
const MBS1=0x3153424D, MBS2=0x3253424D;
const TXT={name:[7,16],author:[9,16],note:[11,40]};
/** So portas da GP-200 comum. A LT e a JR falam outro dialeto. */
function pairInput(out,inputs,valid){
  const key=n=>n.toLowerCase().replace(/^midi\s*(?:in|out)\d*\s*\((.*)\)$/,'$1').replace(/\b(?:midi\s*)?(?:input|output|in|out)\b/g,'').replace(/[^a-z0-9]/g,'');
  const list=[];
  inputs.forEach(p=>{ if(p.state!=='disconnected'&&valid(p.name||'')) list.push(p); });
  for(const group of [list.filter(p=>p.name===out.name),list.filter(p=>key(p.name)===key(out.name)),list]){
    if(group.length===1) return group[0];
    if(group.length>1) throw new PedalError('noport','Mais de uma entrada MIDI compatível. Deixe só uma pedaleira conectada e tente novamente.');
  }
}
const ltPort=n=>/gp[ _-]?200[\s_-]*(lt|jr)/i.test(n), okPort=n=>/gp[ _-]?200/i.test(n)&&!/subdevice/i.test(n)&&!ltPort(n);
/** Escolhe entrada e saida. Devolve {out,inp} ou lanca com a explicacao. */
function findPorts(acc){ const L=m=>{ const r=[]; m.forEach(p=>{ if(p.state!=='disconnected') r.push(p); }); return r; }, O=L(acc.outputs), I=L(acc.inputs), o=O.filter(p=>okPort(p.name||''));
  if(!o.length){ if(O.some(p=>ltPort(p.name||''))) throw new PedalError('model','esta pedaleira é uma GP-200LT ou JR. Este programa é só para a GP-200 comum'); throw new PedalError('noport','não encontrei a GP-200. Confira o cabo USB e se ela está ligada'); }
  const i=I.filter(p=>okPort(p.name||'')), out=o[0], inp=pairInput(out,i,okPort); if(!inp) throw new PedalError('noport','achei a saída MIDI da GP-200, mas não a entrada. Feche outros programas de MIDI e tente de novo'); return {out,inp}; }

/** Eventos: on('change'), on('state'), on('log',txt), ... */
class Pedal{
  constructor(cat,o={}){ this.cat=cat; this.o=o; this.sleep=o.sleep||sleep; this.gap=o.gap===undefined?30:o.gap; this.confirmMs=o.confirmMs||1500; this.L={};
    this.link=null; this.p=null; this.live=false; this.dirty=false; this.busy=''; this.pend={}; this.undo={}; this.q=[]; this.run=false; this.wait=[]; this.waitM=[]; this.asm=null; this.gen=0; this.mx=null; this.fmt=6; this.abOk=false; }
  on(k,f){ (this.L[k]=this.L[k]||[]).push(f); return this; }
  emit(k,a){ for(const f of this.L[k]||[]) f(a); }
  log(t){ this.emit('log',t); }

  /** Prepara a conversa: porteiro, leitura do estado e recursos do firmware. So leituras. */
  async attach(link){ this.link=link; this.guard=link.guard=new G.Guard(this.cat); this.abOk=false; this.mx=null; this.dsp=null; this.glob=null; this.orig=null; this.gen++; this.asm=U.recAssembler(); this.wait=[]; this.waitM=[]; link.onrx=m=>this._rx(m); link.onnotify=null;
    await this.job(null,()=>this._setup()); this.emit('state'); }
  detach(){ this.gen++; this.link=null; this.abOk=false; this.mx=null; this.dsp=null; this.glob=null; this.live=false; this.pend={}; for(const j of this.q.splice(0)) j.rej(new PedalError('gone','a pedaleira foi desconectada')); for(const w of this.wait.splice(0)) w.res(null); for(const w of this.waitM.splice(0)) w.res(null); this.busy=''; this.emit('state'); }
  _need(){ if(!this.link) throw new PedalError('gone','conecte a pedaleira primeiro'); }
  _send(bytes){ this._need(); this.link._send(bytes); }
  _recs(recs,cmd=0x12){ for(const f of U.encodeRecords(cmd,recs)) this._send(f); }

  // fila unica: uma operacao por vez ; mesma chave = a mais nova substitui a que ainda nao comecou
  job(key,fn){ return new Promise((res,rej)=>{ const g=this.gen;
      if(key){ const i=this.q.findIndex(j=>j.key===key); if(i>=0){ this.q[i].res({ok:false,why:'trocado'}); this.q[i]={key,fn,res,rej,g}; return; } }
      this.q.push({key,fn,res,rej,g}); if(!this.run) this._pump(); }); }
  async _pump(){ this.run=true; try{ while(this.q.length){ const j=this.q.shift(); if(j.g!==this.gen){ j.rej(new PedalError('gone','a pedaleira foi desconectada')); continue; } try{ j.res(await j.fn()); }catch(e){ j.rej(e); } } } finally{ this.run=false; } this.emit('idle'); }
  async idle(){ while(this.run||this.q.length) await this.sleep(5); }
  _soft(pr){ pr.catch(e=>{ if(e.code!=='gone') this.log('Erro no envio: '+e.message); }); }
  has(b){ return !!this.mx&&!!(this.mx.flags>>>BIT[b]&1); }

  // ----- recepcao
  _rx(m){ if(m[8]!==0x12) return; const recs=this.asm(m); if(!recs) return; for(const w of this.waitM.slice()){ const r=w.test(recs); if(r!==undefined){ this.waitM.splice(this.waitM.indexOf(w),1); w.res(r); return; } } for(const r of recs) this._rec(r.type,r.value); }
  _rec(t,x){
    const dv=new DataView(x.buffer,x.byteOffset,x.byteLength), p=this.p;
    for(const w of this.wait.slice()){ const r=w.test(t,x,dv); if(r!==undefined){ this.wait.splice(this.wait.indexOf(w),1); w.res(r); } }
    if(t===T_CMD&&x.length>=4&&dv.getUint16(0,true)===0){ const pc=dv.getUint16(2,true); if(pc<256&&(!p||pc!==p.pc||!this.live)&&!this.sel) this._ext(pc); return; }
    if(!p||!this.live||this.sel) return;
    if(t===T_CONF&&x.length>=8){ const k=x[0], id=dv.getUint32(4,true); if(k<NB&&!this.own&&p.blocks[k].id!==id) this._ext(p.pc); }
    else if(t===T_PAR&&x.length>=12&&!this.own){ const b=p.blocks[x[0]], s=x[1], val=dv.getFloat32(8,true); if(b&&s<15&&!isRoute(x[0],s)&&Number.isFinite(val)&&!this.q.some(j=>j.key==='p'+x[0]+'.'+s)&&b.fl[s]!==val){ b.fl[s]=val; if(!p.exp.some(e=>e.mod===x[0]&&e.par===s)) this.dirty=true; this.emit('param',{k:x[0],s}); } }
    else if(t===T_BYP&&x.length>=4){ const b=p.blocks[x[0]], on=x[1]===1; if(b&&!this.q.some(j=>j.key==='b'+x[0])&&b.on!==on){ b.on=on; this.dirty=true; this.emit('change'); } }
    else if(t===T_CHAIN&&x.length>=15){ const c=Array.from(x.subarray(4,15)); if(isPerm(c)&&!this.own&&!this.q.some(j=>j.key==='chain'||j.key==='ab')&&c.join()!==p.chain.join()) this._ext(p.pc); }
    else if(t===T_SET&&x.length>=4){ const s=x[0], key='s'+s; if(!this.q.some(j=>j.key===key)&&!(s===5&&x[2]&0x80)) this._applySet(s,dv.getUint16(2,true)); }
  }
  _applySet(s,u){ const p=this.p, n=[()=>['pvol',u&255],()=>['tempo',u],()=>['style',u],()=>['send',u&255],()=>['ret',u&255],()=>['mode',u&255],()=>['pan',(u&255)<<24>>24]][s]; if(!n) return; const [k,v]=n(), o=s>=3&&s<=5?p.fx:p; if(o[k]!==v){ o[k]=v; this.dirty=true; this.emit('set',k); } }
  _ext(pc){ clearTimeout(this.extT); this.extT=setTimeout(()=>{ if(this.link) this._soft(this.job('load',()=>this._load(pc))); },this.o.extMs===undefined?250:this.o.extMs); }
  /** Espera uma mensagem. Registrar ANTES de enviar. */
  expect(test,ms){ let w; const pr=new Promise(res=>{ w={test,res}; this.wait.push(w); }); this.sleep(ms).then(()=>{ const i=this.wait.indexOf(w); if(i>=0){ this.wait.splice(i,1); w.res(null); } }); return pr; }
  /** Espera uma mensagem inteira (lista de registros). Registrar ANTES de enviar. */
  _msg(test,ms){ let w; const pr=new Promise(res=>{ w={test,res}; this.waitM.push(w); }); this.sleep(ms).then(()=>{ const i=this.waitM.indexOf(w); if(i>=0){ this.waitM.splice(i,1); w.res(null); } }); return pr; }

  // ----- extensao MXE1
  async _mx(service,op,x={},ms=3000){ this._need(); const pl=x.payload||new Uint8Array(0), v=new Uint8Array(32+pl.length), d=new DataView(v.buffer); let nonce=0; while(!nonce) nonce=(Math.random()*0x100000000)>>>0;
    d.setUint16(0,0x584D,true); v[2]=service; v[3]=op; d.setUint32(4,0x3145584D,true); d.setUint32(8,nonce,true); d.setUint16(12,1,true); d.setUint32(16,x.r||0,true); d.setUint32(20,x.a||0,true); d.setUint32(24,x.b||0,true); d.setUint32(28,pl.length,true); v.set(pl,32);
    const w=this.expect((t,y,dv)=>t===T_MX&&y.length>=32&&dv.getUint16(0,true)===0x584D&&dv.getUint32(4,true)===0x3145584D&&y[2]===service&&y[3]===op&&dv.getUint32(8,true)===nonce&&dv.getUint16(12,true)===1&&dv.getUint32(28,true)===y.length-32?{status:dv.getUint16(14,true),r:dv.getUint32(16,true),a:dv.getUint32(20,true),b:dv.getUint32(24,true),p:Uint8Array.from(y.subarray(32))}:undefined,this.o.mxMs||ms);
    await this._sendAll(U.encodeRecords(0x11,[{type:T_MX,value:v}])); return w; }
  async _mxOk(service,op,x,ms){ const r=await this._mx(service,op,x,ms); if(!r) throw new PedalError('timeout','a pedaleira não respondeu ('+service+'/'+op+')'); if(r.status) throw Object.assign(new PedalError('mx','a pedaleira recusou o pedido ('+service+'/'+op+', código '+r.status+')'),{status:r.status}); return r; }
  async _sendAll(fr){ for(let i=0;i<fr.length;i++){ if(i) await this.sleep(this.o.fragMs===undefined?25:this.o.fragMs); this._send(fr[i]); } }
  async _hello(){ for(let n=0;n<2;n++){ const x=await this._mx(0,0,{},n?1000:500); if(!x) continue; if(x.status||x.p.length!==32) return null; const d=new DataView(x.p.buffer), w=[...Array(8)].map((_,i)=>d.getUint32(4*i,true));
      return w[0]===1&&w[2]===32&&w[3]===8&&w[4]===4144&&(w[5]===128||w[5]===1024)&&w[6]===12&&w[7]===0x3149584D?{flags:w[1],chunk:w[5]}:null; } return null; }
  async _setup(){ const s=await this._sys(); this.fmt=s.fmt; this.mx=await this._hello(); this.abOk=this.has('chain'); this.cat.peq=false; this.sc8=false; this.knobs2=!!this.mx&&!!(this.mx.flags>>>24&1); this.leve=this.knobs2&&!!(this.mx.flags>>>25&1); this.cat.setNam(this.knobs2); this.fx=false; this.fxs=[]; this.cat.setOwn([]); if(!this.mx) return;
    if(this.has('snap')){ const x=await this._mx(7,7,{},600); this.sc8=!!x&&!x.status&&x.p.length===20&&(d=>d.getUint32(0,true)===MBS2&&d.getUint32(4,true)===6800&&d.getUint32(16,true)===8)(new DataView(x.p.buffer)); }
    if(this.has('cabmap')&&this.mx.chunk>=1024){ const x=await this._mxOk(3,1), d=new DataView(x.p.buffer); if(x.a*4!==x.p.length||!this.cat.setCab([...Array(x.a)].map((_,i)=>d.getUint32(4*i,true)))) throw new PedalError('cat','a lista de CAB desta pedaleira é diferente da que este programa conhece'); }
    // o EQ parametrico existe? pergunta de encaixe (so leitura) com todos os outros blocos vazios
    if(this.has('admit')){ const ids=[...Array(NB).keys()].map(k=>this.cat.enc(k,k,this.cat.count(k))), t=async i=>{ const y=ids.slice(); y[EQF]=this.cat.enc(EQF,EQF,i); return await this._admit(y)===0; }; this.cat.peq=await t(0)&&await t(PEQ); }
    if(this.mx.chunk>=1024&&await IN.tem((...a)=>this._mx(...a))){ this.fx=true; await this._own().catch(e=>{ if(e.code==='gone') throw e; this.log('não consegui ler a lista de efeitos próprios: '+e.message); }); } }
  async _own(prog){ this.fxs=await IN.lista((...a)=>this._mx(...a),prog); this.cat.setOwn(this.fxs); return this.fxs; }
  /** Grava um efeito proprio (.fxlab) no lugar k. O efeito de fabrica desse lugar sai da pedaleira inteira. */
  fxInstall(k,bytes,prog=()=>{}){ return this.job(null,async()=>{ if(!this.fx) throw new PedalError('nofx','esta pedaleira não aceita efeitos próprios. Instale o nosso firmware'); const v=IN.VAGAS[k-1], u=v&&this.live&&this.p?this.p.blocks.findIndex((b,m)=>{ const d=this.cat.dec(m,b.id); return d&&!d.none&&d.f===v.f&&d.i===v.i; }):-1;
      if(u>=0) throw Object.assign(new PedalError('inuse','o efeito desse lugar está no preset aberto'),{at:u}); this.busy='gravando efeito'; this.emit('state');
      try{ const r=await IN.grava((...a)=>this._mx(...a),k,bytes,crc32,(a,b)=>this.guard.permitEfeito(a,b),prog); await this._own(); return r; } finally{ this.busy=''; this.emit('state'); } }); }
  /** 0 = cabe. */
  async _admit(ids){ const pl=new Uint8Array(44), d=new DataView(pl.buffer); ids.forEach((x,i)=>d.setUint32(4*i,x>>>0,true)); const r=await this._mx(4,0,{payload:pl}); if(!r) throw new PedalError('timeout','a pedaleira não respondeu à pergunta de memória'); return r.status; }

  // ----- leitura
  /** Estado geral: slot, formato, ajustes. */
  async _sys(ms=2500){ const L=[], all=()=>L.some(r=>r.type===0x1007)&&L.some(r=>r.type===0x1004)&&L.filter(r=>r.type===0x100E).length>=3; let got=null;
    for(let n=0;n<2&&!got;n++){ L.length=0; const w=this._msg(rs=>{ if(!rs.some(r=>r.type===0x1007||r.type===0x1004||r.type===0x100E||r.type===0x0A)) return undefined; L.push(...rs); return all()?true:undefined; },n?ms:Math.min(ms,1200)); this._recs([{type:0x1006,value:new Uint8Array(0)}],0x11); got=await w; }
    const h=L.find(r=>r.type===0x1007); if(!h||h.value.length!==72) throw new PedalError('timeout','a pedaleira não respondeu à leitura do estado. Feche o programa da Valeton e tente de novo');
    const D=r=>new DataView(r.value.buffer,r.value.byteOffset,r.value.length), hv=D(h), o={fmt:hv.getUint16(0,true),pc:hv.getUint16(4,true),g:{},eq:{},fs:[],styles:[],full:!!got};
    for(const id in G.SET){ const t=G.SET[id]; o.g[id]=t[3]===1?h.value[t[2]]:hv.getInt16(t[2],true); }
    for(const r of L){ const x=r.value; if(r.type===0x1004&&x.length===124){ const d=D(r); for(const id in G.EQ) o.eq[id]=fin(d.getFloat32(4*id,true),0); } else if(r.type===0x100E&&x.length===40){ o.fs.push(Array.from(x.subarray(20))); } else if(r.type===0x0A&&x.length===20&&x[0]<20) o.styles[x[0]]=txt(x,4,16);
      else if(r.type===0x1002&&x.length>=6){ const d=D(r); o.drum=Object.assign(o.drum||{play:0},{pat:d.getUint16(0,true),bpm:d.getUint16(2,true),vol:d.getUint16(4,true)}); } else if(r.type===0x1000&&x.length>=2) o.drum=Object.assign(o.drum||{},{play:x[0]===1?1:0}); }
    if(o.drum&&!(o.drum.pat<=99&&o.drum.vol<=100)) o.drum=null; return o; }
  async _body(req,first,ms){ for(let n=0;n<2;n++){ const w=this._msg(rs=>{ if(!rs.length||rs[0].type!==0||rs[0].value.length!==4||rs[0].value[0]!==first||!rs.some(r=>r.type===2)) return undefined; const z=rs.reduce((s,r)=>s+4+r.value.length,0); if(z!==RD) return undefined; const d=new Uint8Array(RD); let at=0; for(const r of rs){ d.set([r.type&255,r.type>>8,r.value.length&255,r.value.length>>8],at); d.set(r.value,at+4); at+=4+r.value.length; } return d; },ms||1500);
      this._recs(req,0x11); const d=await w; if(d) return d; } throw new PedalError('timeout','a pedaleira não respondeu à leitura do preset'); }
  /** Som que esta tocando agora. */
  async _active(){ const ask=()=>this._body([H0,{type:1,value:Uint8Array.from([255,255,0,0])}],0); if(this.has('active')) return parseData(await ask());
    for(let n=0;n<3;n++){ const a=(await this._sys()).pc, d=await ask(), b=(await this._sys()).pc; if(a!==b) continue; const v=new DataView(d.buffer); v.setUint16(0x0C,a,true); v.setUint16(0x68,a,true); return parseData(d); } throw new PedalError('sel','o preset mudou durante a leitura'); }
  async _stored(pc){ const h=[pc&255,pc>>8], d=await this._body([{type:0,value:Uint8Array.from([1,0,...h])},{type:1,value:Uint8Array.from([...h,...h])}],1), v=new DataView(d.buffer); if(v.getUint16(0x0C,true)!==pc&&v.getUint16(6,true)!==pc) throw new PedalError('badread','a pedaleira devolveu outro preset'); v.setUint16(0x0C,pc,true); return d; }
  async _load(){ this._need(); const g=this.gen; this.busy='lendo'; this.emit('state');
    try{ const p=await this._active(); if(g!==this.gen) return null; const same=this.p&&this.live&&this.p.pc===p.pc; if(!same||!this.orig||this.orig.pc!==p.pc){ const d=await this._stored(p.pc); if(g!==this.gen) return null; this.orig={pc:p.pc,data:d}; } this.p=p; this.live=true; if(!same) this.dirty=false; this.emit('change'); return p; }
    finally{ this.busy=''; this.emit('state'); } }
  load(){ return this.job('load',()=>this._load()); }
  /* A leitura de um preset gravado traduz os numeros de parametro de EXP/Quick pelos modelos do preset ABERTO: so e fiel com o proprio preset aberto. */
  /** O slot pc vai ser substituido: guarda como estava (desfazer) e avisa a tela, que guarda uma copia no computador. */
  _antes(pc,data){ this.undo[pc]=data; this.emit('antes',{pc,data}); }
  async _origOf(pc){ if(!(this.orig&&this.orig.pc===pc)){ await this._go(pc); this.orig={pc,data:await this._stored(pc)}; } return this.orig.data; }
  /** Abre o slot e espera a pedaleira confirmar, lendo o que esta tocando. */
  async _go(pc){ const s=this.sel; this.sel=true; try{ this._recs([{type:T_CMD,value:Uint8Array.from([0,0,pc&255,pc>>8])}]); for(let n=0;;n++){ await this.sleep(this.o.selMs===undefined?120:this.o.selMs); const a=await this._active(); if(a.pc===pc){ this.live=false; return a; } if(n>=12) throw new PedalError('sel','a pedaleira não abriu o slot '+U.pcToSlotName(pc)); } }finally{ this.sel=s; } }
  nameOf(pc){ return this.job(null,async()=>{ this._need(); return txt(await this._stored(pc),0x1C,16); }); }
  select(pc){ return this.job('load',async()=>{ this._need(); await this._go(pc); const p=await this._load(); if(p&&p.pc!==pc) throw new PedalError('sel','a pedaleira ficou em '+U.pcToSlotName(p.pc)); this.dirty=false; return {ok:true}; }); }
  /** Confere, parado, se algo mudou na propria pedaleira. */
  poll(){ if(!this.isLive||(this.run&&!this.med)||this.q.length||this.busy) return Promise.resolve(); return this.job('poll',async()=>{ const p=this.p, now=await this._active(); if(this.q.length||p!==this.p||!this.live) return; if(now.pc!==p.pc) return this._load(); if(sig(now,false,true)===sig(p,false,true)) return; const d=sig(now,true,true)!==sig(p,true,true); this._adopt(now); if(d){ this.dirty=true; this.emit('change'); } }).catch(()=>null); }
  /** Scenes do preset aberto: {pc, mode, bank} ou null se nao der para saber. */
  async _scenes(){ if(!this.has('snap')) return null; const h=await this._snap(1); return h&&{pc:h.pc,mode:h.mode,bank:h.pres!==0}; }
  scenes(){ return this.job(null,()=>this._scenes()); }

  // ----- controles simples
  get isLive(){ return !!(this.link&&this.p&&this.live); }
  info(k){ const b=this.p.blocks[k], d=this.cat.dec(k,b.id); return {b,d,m:d&&this.cat.at(k,d.f,d.i,b.fl),none:!!(d&&d.none),unknown:!d}; }
  /** cru: valor que ja estava na pedaleira, volta sem arredondar ao passo do knob. */
  setParam(k,slot,val,cru){
    const {b,d,m}=this.info(k); if(!m||this.pend[k]) return false; const q=m.p.find(z=>z.s===slot); if(!q) return false; let v=legal(eff(q,b.fl),val); if(v===null) return false; if(cru&&Math.abs(val-v)<=(q.st||1)) v=val;
    if(b.fl[slot]===v) return true; b.fl[slot]=v; this.dirty=true; const id=b.id;
    for(const z of m.p) if(z.sy===slot) b.fl[z.s]=v>=0.5?4:z.d;                                              // o firmware faz o mesmo ao mudar o Sync
    if(this.isLive) this._soft(this.job('p'+k+'.'+slot,async()=>{ const c=this.info(k); if(c.b.id!==id||!c.m) return; await this._param(k,slot,c.b.fl[slot]); }));
    this.emit('param',{k,s:slot}); return true; }
  async _param(k,slot,v){ this._recs([H0,{type:T_PAR,value:Uint8Array.from([k,slot,0,0,...u32b(this.p.blocks[k].id),...f32(v)])}]); await this.sleep(this.gap); }
  setBypass(k,on){ const b=this.p.blocks[k]; b.on=!!on; this.dirty=true; if(this.isLive) this._soft(this.job('b'+k,async()=>{ this._recs([H0,{type:T_BYP,value:Uint8Array.from([k,this.p.blocks[k].on?1:0,0,0])}]); await this.sleep(this.gap); })); this.emit('change'); }
  /** Ordem dos blocos e posicoes do FX loop. Com A/B ligado, os trechos mandam: usa setAB. */
  setChain(c,p1,p2){ if(!isPerm(c)) return false; const p=this.p, st=abGet(p); if(st) return this.setAB(st,c); p.chain=c.slice(); if(p1!==undefined){ p.fx.p1=clamp(p1|0,0,11); p.fx.p2=clamp(p2|0,0,11); } this.dirty=true;
    if(this.isLive) this._soft(this.job('chain',async()=>{ const q=this.p; this._sendChain(q.pc,q.fx.p1,q.fx.p2,q.chain); await this.sleep(this.gap); })); this.emit('change'); return true; }
  _sendChain(pc,p1,p2,c){ this._recs([H0,{type:T_CHAIN,value:Uint8Array.from([pc,0,p1,p2,...c,0])}]); }
  /** key: pvol tempo style send ret mode pan */
  setNum(key,val){ const T={pvol:[0,0,100],tempo:[1,40,250],style:[2,0,19],send:[3,0,100],ret:[4,0,100],mode:[5,0,1],pan:[6,-100,100]}[key]; val=Math.round(Number(val)); if(!T||!Number.isFinite(val)||(key==='mode'&&abGet(this.p))) return false; val=clamp(val,T[1],T[2]);
    const o=T[0]>=3&&T[0]<=5?this.p.fx:this.p; if(o[key]===val) return true; o[key]=val; this.dirty=true;
    if(this.isLive) this._soft(this.job('s'+T[0],async()=>{ const x=(T[0]>=3&&T[0]<=5?this.p.fx:this.p)[key]&0xFFFF; this._recs([H0,{type:T_SET,value:Uint8Array.from([T[0],0,x&255,x>>8])}]); await this.sleep(this.gap); })); this.emit('set',key); return true; }
  /** Bateria (global, nao faz parte do preset): pat 0..99, vol 0..100, bpm 40..250, play 0/1 */
  setDrum(key,val){ const T={pat:[0,0,99],vol:[1,0,100],bpm:[2,40,250],play:[-1,0,1]}[key]; val=Math.round(Number(val)); if(!T||!Number.isFinite(val)||!this.link) return false; val=clamp(val,T[1],T[2]); this.drum=this.drum||{}; this.drum[key]=val;
    this._soft(this.job('d'+key,async()=>{ this._recs([T[0]<0?{type:0x1011,value:Uint8Array.from([0,0,val,0])}:{type:0x1001,value:Uint8Array.from([T[0],0,val&255,val>>8])}]); await this.sleep(this.gap); })); return true; }
  readDrum(){ return this.job(null,async()=>{ this._need(); return this.drum=(await this._sys()).drum||null; }); }
  setText(key,s){ const T=TXT[key]; if(!T) return; this.p[key]=ascii(s,T[1]); this.dirty=true; if(this.isLive) this._soft(this.job('t'+T[0],async()=>{ const v=new Uint8Array(4+T[1]); v[0]=this.p.pc; putTxt(v,4,T[1],this.p[key]); this._recs([H0,{type:T[0],value:v}]); await this.sleep(this.gap); })); this.emit('set',key); }
  setExp(i,mod,par,min,max){ const e=this.p.exp[i]; if(!e) return false; if(mod>=NB) mod=0xFF;
    if(mod===0xFF){ Object.assign(e,{mod:0xFF,par:0,min:0,max:0}); } else { const {m}=this.info(mod), q=m&&m.p.find(z=>z.s===par); if(!q) return false; let a=legal(q,min===undefined?q.mn:min), b=legal(q,max===undefined?q.mx:max); if(a===null||b===null) return false; Object.assign(e,{mod,par,min:a,max:b}); }
    this.dirty=true; if(this.isLive) this._soft(this.job('e'+i,async()=>{ const x=Object.assign({},this.p.exp[i]), id=x.g<<4|x.n; this._recs([H0,{type:T_EXPT,value:Uint8Array.from([id,x.mod,x.par,0])}]); await this.sleep(this.gap); if(x.mod!==0xFF) for(const [n,v] of [[1,x.max],[0,x.min]]){ this._recs([H0,{type:T_EXPV,value:Uint8Array.from([n,id,0,0,...f32(v)])}]); await this.sleep(this.gap); } })); this.emit('set','exp'); return true; }
  setQuick(i,mod,par){ const q=this.p.quick[i]; if(!q||!(mod<=0x0C||mod===0xFF)) return false; if(mod>=NB) par=0; if(mod<NB){ const {m}=this.info(mod); if(!m||!m.p.find(z=>z.s===par)) return false; } q.mod=mod; q.par=par; this.dirty=true;
    if(this.isLive) this._soft(this.job('q'+i,async()=>{ this._recs([H0,{type:T_QUICK,value:Uint8Array.from([i,mod,par,0])}]); await this.sleep(this.gap); })); this.emit('set','quick'); return true; }
  setCtrl(i,b,mask){ const c=this.p.ctrl[i]; if(!c) return false; c.b=b&255; c.mask=mask>>>0; this.dirty=true;
    if(this.isLive) this._soft(this.job('c'+i,async()=>{ const c=this.p.ctrl[i]; this._recs([H0,{type:T_CTRL,value:Uint8Array.from([i,c.b,0,0,...u32b(c.mask)])}]); await this.sleep(this.gap); })); this.emit('set','ctrl'); return true; }
  /** Blocos que o CTRL i liga e desliga (bits 0-10). Os outros bits ficam como estavam. Le de volta. */
  setCtrlBlocks(i,m11){ const c=this.p&&this.p.ctrl[i]; if(!c) return false; this.setCtrl(i,c.b,((c.mask&~0x7FF)|(m11&0x7FF))>>>0); if(!this.isLive) return Promise.resolve(true);
    return this.job('cr'+i,async()=>{ const want=this.p.ctrl[i].mask>>>0, r=(await this._active()).ctrl[i].mask>>>0; if(r!==want) throw new PedalError('verify','a pedaleira não confirmou o CTRL '+(i+1)); return true; }); }

  // ----- cadeia A/B. O estado mora no preset; por isso salvar, copiar, .prst e backup o levam junto.
  ab(){ return this.p?abGet(this.p):null; }
  /** Muda o estado inteiro (null = desligado). chain: nova ordem, se ela tambem mudou. */
  setAB(st,chain){ const p=this.p; if(!p) return false; if(st&&!abOk(st)) return false; if(chain&&!isPerm(chain)) return false; if(this.isLive&&!this.abOk) return false; if(st&&!loopOk(p,st)) return false;
    if(chain) p.chain=chain.slice(); abPut(p,st); this.dirty=true; this.emit('change'); if(!this.isLive) return true;
    this._soft(this.job('ab',()=>this._abSend())); return true; }
  /** Copia de um preset lido o que e da cadeia. */
  _route(to,from){ to.chain=from.chain.slice(); to.fx=Object.assign({},from.fx); for(const [k,s] of [[10,13],[10,14],[0,13],[1,13]]) if(isRoute(k,s)||isMark(k,s,toU(fin(from.blocks[k].fl[s],0)))||isMark(k,s,toU(fin(to.blocks[k].fl[s],0)))){ to.blocks[k].fl[s]=from.blocks[k].fl[s]; to.blocks[k].w[s]=from.blocks[k].w[s]; } }
  async _abSend(){ const p=this.p, want=abGet(p), order=p.chain.slice(), late=()=>this.q.some(j=>j.key==='ab')||p!==this.p; this.own=true; let err=null;
    try{ const hw=await this._active(); if(hw.pc!==p.pc) throw new PedalError('sel','o preset mudou na pedaleira; nada foi enviado');
      if(hw.chain.join()!==order.join()){ this._sendChain(hw.pc,hw.fx.p1,hw.fx.p2,order); await this.sleep(this.gap); }
      const g=await this._mxOk(1,0); if(g.p.length!==32) throw new PedalError('mx','resposta do A/B fora do formato');
      const pl=Uint8Array.from(g.p), d=new DataView(pl.buffer); d.setUint32(0,want?1:0,true); if(want){ d.setUint32(4,want.start,true); d.setUint32(8,want.split,true); d.setUint32(12,want.end,true); d.setFloat32(16,want.blend,true); d.setInt32(20,want.align,true); d.setUint32(24,want.invert,true); } const crc=crc32(pl.subarray(0,28)); d.setUint32(28,crc,true);
      if(want||g.p[0]){ const s=await this._mxOk(1,1,{r:g.r,payload:pl}); if(s.p.length!==32||s.r!==crc||s.p.some((x,i)=>x!==pl[i])) throw new PedalError('ab','a pedaleira não confirmou a mudança do A/B'); }
      if(want&&this.has('pan')&&!late()){ let y=await this._mxOk(1,2); const i8=o=>y.p[o]<<24>>24; for(const [b,v] of [[0,want.panA],[1,want.panB]]) if(i8(1+b)!==v){ y=await this._mxOk(1,3,{payload:Uint8Array.from([p.pc,b,v&255,0])}); if(i8(1+b)!==v) throw new PedalError('ab','a pedaleira não confirmou o pan'); } }
    }catch(e){ if(e.code==='gone') throw e; err=e; } finally{ this.own=false; }
    if(late()) return; const now=await this._active(); if(late()||now.pc!==p.pc) return; const same=JSON.stringify([abGet(now),now.chain])===JSON.stringify([want,order]);
    this._route(p,now); this.emit('change');
    if(err) throw err; if(!same) throw new PedalError('ab','a pedaleira ficou com outra cadeia; a tela mostra a dela'); }

  // ----- ajustes da pedaleira. Tudo e conferido lendo o estado de volta.
  /** Le tudo: {g:{id:valor}, eq:{id:valor}, fs:[[20]x3], styles:[20]} */
  // ----- cor da luz de cada chave (mensagem 0x1003 versao 5). So pergunta a um firmware que diz ter isto.
  get temLuz(){ return !!this.mx&&!!(this.mx.flags>>>26&1); }
  /** op: 0 le, 1 troca as cores, 2 liga ou desliga a tela de palco. A resposta traz sempre tudo. */
  _painel(op,x){ return this.job(null,async()=>{ if(!this.temLuz) return null; for(let n=0;n<2;n++){ const tag=this._lzt=((this._lzt||0)%255)+1, w=this.expect((t,y)=>t===PN.TIPO?PN.resposta('gp',y,op,tag):undefined,this.o.abMs||1000); this._recs([{type:PN.TIPO,value:op===1?PN.trocar('gp',tag,x):op===2?PN.palco(tag,x):PN.ler(tag)}],0x11); const r=await w; if(!r) continue; if(r.st||!r.cor||(op===1&&r.cor.join()!==x.join())||(op===2&&r.palco!==!!x)) throw new PedalError('luz','a pedaleira recusou o ajuste'); this.palco=r.palco; return this.luz=r.cor; } throw new PedalError('timeout','a pedaleira não respondeu a este ajuste'); }); }
  get temMedidor(){ return !!this.mx&&!!(this.mx.flags>>>27&1); }
  /** Pergunta o volume de entrada e saida, se nada mais estiver na fila. med = as outras buscas esperam a vez dela em vez de desistir. */
  medPoll(){ if(!this.isLive||!this.temMedidor||this.busy||this.sel||this.own||this.run||this.q.length) return; this._soft(this.job('med',async()=>{ if(!this.isLive) return; this.med=true; try{ const tag=this._lzt=((this._lzt||0)%255)+1, w=this.expect((t,y)=>t===PN.TIPO?PN.pico(y,tag):undefined,this.o.abMs||400); this._recs([{type:PN.TIPO,value:PN.medir(tag)}],0x11); const m=await w; if(m) this.emit('pico',m); }finally{ this.med=false; } })); }
  // ----- protecao contra sobrecarga (firmware 2.18, mensagem 0x1003 versao 3): carga real do processador e pedais que a pedaleira pausou para nao travar
  get temProtecao(){ return !!this.mx&&!!(this.mx.flags>>>28&1); }
  async _dspAsk(){ const w=this.expect((t,y)=>t===0x1003&&y.length===64&&y[0]===3?Uint8Array.from(y):undefined,this.o.abMs||600); this._recs([{type:0x1003,value:Uint8Array.from([3,0,0,0])}],0x11); const x=await w; if(!x) return null;
    const v=new DataView(x.buffer), total=v.getUint32(16,true)||1, off=v.getUint32(4,true), on=k=>!!(this.p&&this.p.blocks[k]&&this.p.blocks[k].on);
    const d={last:v.getUint32(8,true)/total,peak:v.getUint32(12,true)/total,block:[...Array(NB)].map((_,k)=>v.getUint32(20+4*k,true)/total),off,paused:[...Array(NB).keys()].filter(k=>off>>>k&1&&on(k))}; this.dsp=d; this.emit('dsp',d); return d; }
  /** Pergunta a carga, se nada mais estiver na fila. */
  dspPoll(){ if(!this.isLive||!this.temProtecao||this.busy||this.sel||this.own||(this.run&&!this.med)||this.q.length||Date.now()<(this._dspPara||0)) return; this._soft(this.job('dsp',async()=>{ if(!this.isLive) return; this.med=true; try{ if(await this._dspAsk()) this._dspErr=0; else if((this._dspErr=(this._dspErr||0)+1)>=2){ this._dspErr=0; this._dspPara=Date.now()+15000; } }finally{ this.med=false; } })); }   // run&&!med: espera o medidor (100 ms) em vez de desistir sempre; med: a releitura espera em vez de desistir; sem resposta duas vezes, para 15 s (cada espera segura a fila 600 ms)
  lerLuz(){ return this._painel(0); }
  trocarLuz(cor){ return this._painel(1,cor); }
  async trocarPalco(liga){ return await this._painel(2,!!liga)?this.palco:null; }
  readGlobals(){ return this.job('glob',()=>this._globals()); }
  async _globals(){ this._need(); const o=await this._sys(); if(!o.full) throw new PedalError('timeout','a pedaleira não respondeu à leitura dos ajustes'); this.glob=o; this.emit('glob'); return o; }
  /** Envia e rele ate o valor valer. */
  async _verify(rec,get,ok){ this._recs([rec]); let v; for(let n=0;n<4;n++){ await this.sleep(n?200:Math.max(this.gap,this.o.selMs===undefined?60:this.o.selMs)); v=get(await this._globals()); if(ok(v)) return v; } throw new PedalError('verify','a pedaleira ficou com outro valor ('+v+')'); }
  _setGlobal(id,val){ if(!G.setOk(id,val)) return Promise.reject(new PedalError('arg','ajuste fora da faixa')); return this._verify({type:T_CMD,value:Uint8Array.from([id,0,val&255,val>>8&255])},o=>o.g[id],v=>v===val); }
  setGlobal(id,val){ id=+id; val=Math.round(+val); return this.job('g'+id,()=>this._setGlobal(id,val)); }
  _setEq(id,val){ if(!G.eqOk(id,val)) return Promise.reject(new PedalError('arg','EQ fora da faixa')); return this._verify({type:0x1005,value:Uint8Array.from([id,0,0,0,...f32(val)])},o=>o.eq[id],v=>Math.abs(v-val)<1e-3*Math.max(1,Math.abs(val))); }
  setEq(id,val){ id=+id; val=+val; return this.job('eq'+id,()=>this._setEq(id,val)); }
  _setFs(t,slot,fn){ if(!(t>=0&&t<=2)||!G.SLOTS.includes(slot)||!G.fnOk(fn)) return Promise.reject(new PedalError('arg','função não permitida nesta chave')); return this._verify({type:0x100F,value:Uint8Array.from([t,0,slot,fn])},o=>o.fs[t][slot],v=>v===fn); }
  setFs(t,slot,fn){ return this.job('fs'+t+'.'+slot,()=>this._setFs(t,slot,fn)); }
  /** Volta ajustes de uma copia. So valores da lista. Devolve o que falhou. As portas MIDI vao por ultimo, para nao perder a conversa. */
  restoreGlobals(o,prog){ return this.job(null,async()=>{ const L=[], bad=[], cur=await this._globals(), late=[]; for(const id in G.SET) if(o.g&&id in o.g&&o.g[id]!==cur.g[id]) (+id>=14&&+id<=21?late:L).push(['Ajuste '+id,()=>this._setGlobal(+id,o.g[id])]); for(const id in G.EQ) if(o.eq&&id in o.eq&&Math.abs(o.eq[id]-cur.eq[id])>1e-3) L.push(['EQ '+id,()=>this._setEq(+id,o.eq[id])]);
      for(let t=0;t<3;t++) for(const s of G.SLOTS) if(o.fs&&o.fs[t]&&o.fs[t][s]!==undefined&&o.fs[t][s]!==cur.fs[t][s]) L.push(['Chave '+t+'/'+s,()=>this._setFs(t,s,o.fs[t][s])]); L.push(...late);
      let n=0; for(const [nm,fn] of L){ this._need(); try{ await fn(); }catch(e){ if(e.code==='gone') throw e; bad.push(nm); } if(prog) prog(++n/L.length); } return {n:L.length,bad}; }); }

  // ----- troca de efeito / tipo
  /** Troca o bloco k pelo modelo i da familia f (i == count : Vazio). Resolve {ok} ou {ok:false,why,msg}. o.allowSave: autoriza gravar o preset ativo (so o bloco CAB precisa). */
  swap(k,f,i,o={}){
    let want; try{ want=this.cat.enc(k,f,i); }catch(e){ return Promise.reject(e); }
    if(!this.p) return Promise.reject(new PedalError('nopreset','abra um preset primeiro'));
    if(!this.isLive){ const n=this._namClash(k,f,i); if(n!=null) return Promise.resolve(this._clash(n)); this._local(k,f,i,want); return Promise.resolve({ok:true}); }
    for(let j=this.q.length;j--;) if(this.q[j].key&&this.q[j].key.startsWith('p'+k+'.')) this.q.splice(j,1)[0].res();
    this.pend[k]={f,i}; const tag=this.pend[k]; this.emit('change');
    return this.job('m'+k,()=>this._swap(k,f,i,want,o)).finally(()=>{ if(this.pend[k]===tag){ delete this.pend[k]; this.emit('change'); } });
  }
  _local(k,f,i,id){ const b=this.p.blocks[k], m=this.cat.at(k,f,i,null); b.id=id; for(let s=0;s<15;s++) if(!isRoute(k,s)&&!isMark(k,s,toU(fin(b.fl[s],0)))){ b.fl[s]=0; b.w[s]=0; } if(m) for(const q of m.p) if(!isMark(k,q.s,toU(b.fl[q.s]))) b.fl[q.s]=q.d; this.dirty=true; this.emit('change'); }
  _namClash(k,f,i){ if(f!==NAM||i>=this.cat.count(NAM)||(this.namEmpty&&this.namEmpty(i))) return null; for(let j=0;j<NB;j++){ if(j===k) continue; const d=this.cat.dec(j,this.p.blocks[j].id); if(d&&d.f===NAM&&!d.none&&!(this.namEmpty&&this.namEmpty(d.i))) return j; } return null; }
  _clash(n){ return {ok:false,why:'nam2',at:n,msg:'Já existe um NAM no bloco '+MODS[n]+'. A pedaleira aceita só 1 NAM por preset.'}; }
  /** O firmware aceita esta troca? null = sim. */
  cannot(k,f,i){ const none=i===this.cat.count(f); if(!this.isLive) return null; if(f===EQF&&i===PEQ&&!this.cat.peq) return 'O firmware desta pedaleira não tem o EQ paramétrico.'; if(f===k&&!none) return null; if(!this.mx) return 'O firmware original só aceita os efeitos do próprio bloco. Trocar o tipo, esvaziar e usar NAM precisa do firmware Custom.'; if(k===CAB&&!this.has('cab')) return 'Este firmware não troca o tipo do bloco CAB.'; return null; }
  async _model(k,id,ms){ const w=this.expect((t,x,dv)=>t===T_CONF&&x.length>=8&&x[0]===k&&dv.getUint32(4,true)===id?true:undefined,ms||Math.min(this.confirmMs,400)); this._recs([H0,{type:T_CONF,value:Uint8Array.from([k,0,0,0,...u32b(id)])}]); return !!(await w); }
  _is(k,id,f,i){ const d=this.cat.dec(k,id); return !!d&&d.f===f&&d.i===i; }
  async _swap(k,f,i,want){
    const p=this.p, g=this.gen, b=p.blocks[k], old=b.id>>>0; if(this._is(k,old,f,i)) return {ok:true,same:true};
    const no=this.cannot(k,f,i); if(no) return {ok:false,why:'fw',msg:no}; const n=this._namClash(k,f,i); if(n!=null) return this._clash(n);
    this.busy='trocando'; this.own=true; this.emit('state'); let res; const gone=()=>{ if(g!==this.gen) throw new PedalError('gone','a pedaleira foi desconectada no meio da troca'); };
    try{
      const cur=this.cat.dec(k,old), cnt=this.cat.count(f), keep=b.fl.slice(), back=async()=>{ let now; for(let n=0;n<4;n++){ now=await this._active(); if(this._is(k,now.blocks[k].id,f,i)) break; await this.sleep(this.gap*2); } return now; };
      if(this.mx&&cur&&cur.f!==f&&cur.i===i){ await this._model(k,this.cat.enc(k,f,i===cnt?0:cnt)); }        // mesmo indice em outro tipo: passa antes por Vazio
      await this._model(k,want); gone(); let now=await back(); gone();
      if(this._is(k,now.blocks[k].id,f,i)) res={ok:true};
      else{ await this._model(k,old,this.o.recMs||400); now=await this._active();                               // recusa: o ID antigo de volta conserta o bloco
        const m=cur&&this.cat.at(k,cur.f,cur.i,keep);
        if(m&&now.blocks[k].id===old) for(const q of m.p.slice().sort((x,y)=>(x.sy!==undefined)-(y.sy!==undefined))) if(Number.isFinite(keep[q.s])&&Math.abs(now.blocks[k].fl[q.s]-keep[q.s])>1e-4){ await this._param(k,q.s,keep[q.s]); now.blocks[k].fl[q.s]=keep[q.s]; }
        res=now.blocks[k].id===old?{ok:false,why:'mem',msg:'A pedaleira não confirmou o efeito. O bloco anterior foi restaurado. A causa não foi informada.'}
          :{ok:false,why:'lost',msg:'A pedaleira não confirmou a troca. A tela mostra o que ela tem agora.'}; }
      gone(); if(this.q.some(j=>j.key==='ab')) this._route(now,p); this._adopt(now); if(res.ok) this.dirty=true; return res;
    }finally{ this.own=false; this.busy=''; this.emit('state'); }
  }
  /** A tela passa a mostrar os blocos como a pedaleira os tem ; textos ainda nao salvos ficam. Mudancas feitas durante a leitura e ainda na fila tambem. */
  _adopt(n){ const p=this.p, q=new Set(this.q.map(j=>j.key)); n.name=p.name; n.author=p.author; n.note=p.note;
    n.blocks.forEach((b,k)=>{ if(q.has('b'+k)) b.on=p.blocks[k].on; if(b.id===p.blocks[k].id) for(let s=0;s<15;s++) if(q.has('p'+k+'.'+s)) b.fl[s]=p.blocks[k].fl[s]; });
    if(q.has('chain')) n.chain=p.chain; ['pvol','tempo','style'].forEach((x,s)=>{ if(q.has('s'+s)) n[x]=p[x]; }); if(q.has('s6')) n.pan=p.pan; ['send','ret','mode'].forEach((x,s)=>{ if(q.has('s'+(s+3))) n.fx[x]=p.fx[x]; });
    n.exp.forEach((_,i)=>{ if(q.has('e'+i)) n.exp[i]=p.exp[i]; }); n.quick.forEach((_,i)=>{ if(q.has('q'+i)) n.quick[i]=p.quick[i]; }); n.ctrl.forEach((_,i)=>{ if(q.has('c'+i)) n.ctrl[i]=p.ctrl[i]; });
    this.p=n; this.emit('change'); }
  _adoptAll(n){ this.p=n; this.live=true; this.emit('change'); }

  // ----- gravar
  /** Grava o som que esta tocando no slot aberto (com as Scenes dele) e confere. */
  async _store(){ const p=this.p, pc=p.pc; this.busy='gravando'; this.own=true; this.emit('state');
    try{ const now=await this._active(); if(now.pc!==pc) throw new PedalError('sel','a pedaleira mudou de preset; nada foi gravado'); this._antes(pc,await this._stored(pc)); const want=now.raw, v=new Uint8Array(20); v[0]=pc; putTxt(v,4,16,p.name||now.name||'Preset');
      this._recs([{type:0x2003,value:v}]); let df=null, st; for(let n=0;n<8;n++){ await this.sleep(this.o.selMs===undefined?150:this.o.selMs); st=await this._stored(pc); df=differ(want,st,now); if(!df.length) break; }
      if(df.length&&(df.some(x=>x!=='valor')||!((await this._scenes())||{}).bank)) throw new PedalError('verify','a pedaleira gravou algo diferente do que está tocando ('+[...new Set(df)].join(', ')+'). Confira o preset');
      this.orig={pc,data:st}; this._adopt(now); this.dirty=false; this.emit('change'); return {ok:true,bad:[],now}; }
    finally{ this.own=false; this.busy=''; this.emit('state'); } }
  /** Troca o conteudo inteiro do slot pc (que fica aberto) e confere. As Scenes do slot nao fazem parte: quem chama avisa o usuario. */
  async _write(pc,data){
    this._need(); const g=this.gen, gone=()=>{ if(g!==this.gen) throw new PedalError('gone','a pedaleira foi desconectada durante a gravação'); }, d=Uint8Array.from(data), v=new DataView(d.buffer); for(const x of [6,0x0C,0x68]) v.setUint16(x,pc,true); d[4]=1; const want=parseData(d);
    const u=unknowns(want,this.cat); if(u.length) throw new PedalError('unknown','o bloco '+u.map(k=>MODS[k]).join(', ')+' tem um efeito que este programa não conhece. Nada foi gravado');
    if(!this.mx&&want.blocks.some((b,k)=>{ const x=this.cat.dec(k,b.id); return x.f!==k||x.none; })) throw new PedalError('fw','este preset usa recursos do firmware Custom, que não está nesta pedaleira. Nada foi gravado');
    if(!this.cat.peq&&want.blocks.some((b,k)=>{ const x=this.cat.dec(k,b.id); return x.f===EQF&&x.i===PEQ; })) throw new PedalError('fw','este preset usa o EQ paramétrico, que não existe neste firmware. Nada foi gravado');
    if(want.fx.mode&0x80&&!this.abOk) throw new PedalError('fw','este preset usa a cadeia A/B, que não existe neste firmware. Nada foi gravado');
    if(this.has('admit')){ const s=await this._admit(want.blocks.map(b=>b.id)); if(s) throw new PedalError('adm','a pedaleira avisou que este preset não cabe na memória dela (código '+s+'). Nada foi gravado'); }
    this.busy='gravando'; this.own=true; this.sel=true; this.emit('state');
    try{ this._antes(pc,await this._origOf(pc));
      gone(); this.live=false; await this._go(pc===0?1:0); const RS=U.parseRecords(d); RS.splice(1,0,{type:1,value:Uint8Array.from([pc,0,pc,0])}); const fr=U.encodeRecords(0x12,RS); for(let i=0;i<fr.length;i++){ gone(); if(i) await this.sleep(this.o.fragMs===undefined?25:this.o.fragMs); this._send(fr[i]); this.emit('prog',(i+1)/fr.length); }
      await this.sleep(this.o.selMs===undefined?300:this.o.selMs); gone(); await this._go(pc); let df, st; for(let n=0;n<5;n++){ if(n) await this.sleep(150); st=await this._stored(pc); df=differ(d,st,null); if(!df.length) break; }
      if(df.length) throw new PedalError('verify','a pedaleira gravou algo diferente do enviado ('+[...new Set(df)].join(', ')+')');
      const now=await this._active(), bad=[]; want.blocks.forEach((b,k)=>{ const x=this.cat.dec(k,b.id); if(!this._is(k,now.blocks[k].id,x.f,x.i)) bad.push(k); });
      this.orig={pc,data:st}; return {ok:!bad.length,bad,now};
    }finally{ this.own=false; this.sel=false; this.busy=''; this.emit('state'); }
  }
  /** Salva no slot pc. Slot aberto: grava o som atual. Outro slot, ou o.data: troca o slot inteiro. */
  save(pc,o={}){ return this.job(null,async()=>{ this._need(); if(!(Number.isInteger(pc)&&pc>=0&&pc<256)) throw new PedalError('arg','slot inválido'); if(!o.data&&this.isLive&&pc===this.p.pc) return this._store();
      const src=o.data?Uint8Array.from(o.data):buildData(this.p,this.cat); parseData(src); const g=this.gen; let r;
      try{ r=await this._write(pc,src); }catch(e){ if(e.code==='gone'||this.live||!this.link||g!==this.gen) throw e;
        this.orig=null;
        try{ if(!await this._load()||!this.isLive) throw Error('conexão perdida'); }
        catch(read){ throw new PedalError('verify',e.message+'. Não foi possível reler: '+read.message+'. Reconecte antes de editar.'); }
        throw new PedalError(e.code||'verify',e.message+'. Gravação não confirmada. A tela mostra a releitura da pedaleira.'); } this._adoptAll(r.now); this.dirty=false; return r; }); }

  // ----- NAM (servicos 3 e 5)
  namCatalog(prog){ return this.job(null,async()=>{ if(!this.has('names')) throw new PedalError('nonam','este firmware não tem NAM'); const L=[]; for(let i=0;i<32;i++){ L.push(await this._namName(i)); if(prog) prog(i+1,32); } return L; }); }
  async _namName(i){ const r=await this._mxOk(3,0,{a:i}), d=new DataView(r.p.buffer); if(r.p.length!==48||d.getUint32(0,true)!==i) throw new PedalError('mx','lista de NAM fora do formato'); return {name:d.getUint32(4,true)===1?txt(r.p,16,32):'',crc:d.getUint32(8,true)}; }
  async _namInfo(i){ const r=await this._mxOk(5,0,{a:i}); if(r.a!==G.NAMREC||r.p.length!==64) throw new PedalError('mx','registro de NAM fora do formato'); return r; }
  async _namRead(i,prog){ const f=await this._namInfo(i), o=new Uint8Array(G.NAMREC), c=this.mx.chunk; for(let at=0;at<o.length;at+=c){ const r=await this._mxOk(5,5,{r:f.r,a:i,b:at}); if(r.r!==f.r||r.a!==i||r.b!==at||r.p.length!==Math.min(c,o.length-at)) throw new PedalError('mx','leitura de NAM fora de ordem'); o.set(r.p,at); if(prog) prog(Math.min(1,(at+c)/o.length)); } if(crc32(o)!==f.r) throw new PedalError('badread','a leitura do NAM veio com erro'); return {rec:o,r:f.r,flags:f.b}; }
  /** Registro completo do slot (7552 bytes). */
  namRead(i,prog){ return this.job(null,()=>{ if(!this.has('namr')) throw new PedalError('nonam','este firmware não deixa ler NAM'); return this._namRead(i,prog); }); }
  /** Grava um registro NAM1 no slot i. Le o antigo antes, confere byte a byte depois. O COMMIT sai uma vez so. Devolve {ok,old}. */
  namWrite(i,rec,prog=()=>{}){ return this.job(null,async()=>{ if(!this.has('namw')||!this.has('namr')) throw new PedalError('nonam','este firmware não deixa gravar NAM'); this.busy='gravando NAM'; this.emit('state'); let open=false;
    try{ const same=(a,b)=>a.length===b.length&&a.every((x,k)=>x===b[k]); let f=await this._namInfo(i); for(let n=0;f.b&&n<8;n++){ await this.sleep(this.o.selMs===undefined?300:this.o.selMs); f=await this._namInfo(i); } if(f.b) throw new PedalError('inuse','este NAM está em uso no preset aberto. Coloque outro efeito no bloco (ou abra outro preset) e tente de novo');
      const old=await this._namRead(i,x=>prog(.2*x,'Guardando o NAM antigo…')); if(same(old.rec,rec)) return {ok:true,old:old.rec,same:true};
      this.guard.permitNam(i,rec); const b=await this._mxOk(5,1,{r:old.r,a:i,b:rec.length}); if(!b.b||b.a!==rec.length) throw new PedalError('mx','a pedaleira não abriu a gravação de NAM'); open=true; const c=Math.min(this.mx.chunk,128);   /* um pedido por quadro, ver instala.js */
      for(let at=0;at<rec.length;at+=c){ const x=rec.subarray(at,at+c), r=await this._mxOk(5,2,{r:old.r,a:at,b:b.b,payload:x}); if(r.a!==at+x.length||r.b!==b.b) throw new PedalError('mx','envio de NAM fora de ordem'); prog(.2+.55*(at+x.length)/rec.length,'Enviando…'); }
      open=false; prog(.78,'Gravando…'); let ce=null; try{ await this._mxOk(5,3,{r:old.r,a:i,b:b.b},15000); }catch(e){ if(e.code==='gone') throw e; ce=e; }
      let now=null; for(let n=0;n<4&&!now;n++){ try{ now=await this._namRead(i,x=>prog(.8+.2*x,'Conferindo…')); }catch(e){ if(e.code==='gone') throw e; await this.sleep(300); } }
      if(now&&same(now.rec,rec)) return {ok:true,old:old.rec}; throw new PedalError('verify',now&&same(now.rec,old.rec)?'a pedaleira não gravou; o NAM antigo continua lá'+(ce?' ('+ce.message+')':''):'não consegui confirmar o que ficou gravado neste slot. Leia os slots de novo'); }
    finally{ if(open&&this.link) await this._mx(5,4).catch(()=>null); this.busy=''; this.emit('state'); } }); }
}
// ------------------------------------------------------------- cenas (Scenes): banco MBS1 (4) ou MBS2 (8). Capitulos 4, 5 e 10 da especificacao.
SC.mixin(Pedal,PedalError); LP.mixin(Pedal,PedalError);
// reorganizar presets (engine/ordem.js): o que so a GP-200 sabe. O aviso de substituicao sai do _write.
Object.assign(Pedal.prototype,{
  _ordPreflight(p,pc){ const u=unknowns(p,this.cat), onde=U.pcToSlotName(pc);
    if(p.badChain) throw new PedalError('file','o preset em '+onde+' tem uma ordem de cadeia inválida; nada foi reorganizado');
    if(u.length) throw new PedalError('unknown','o preset em '+onde+' tem efeito que este programa não conhece no bloco '+u.map(k=>MODS[k]).join(', ')+'; nada foi reorganizado');
    if(!this.mx&&p.blocks.some((b,k)=>{ const x=this.cat.dec(k,b.id); return x.f!==k||x.none; })) throw new PedalError('fw','o preset em '+onde+' usa recursos do firmware Custom, que não está nesta pedaleira; nada foi reorganizado');
    if(!this.cat.peq&&p.blocks.some((b,k)=>{ const x=this.cat.dec(k,b.id); return x.f===EQF&&x.i===PEQ; })) throw new PedalError('fw','o preset em '+onde+' usa o EQ paramétrico, que não existe neste firmware; nada foi reorganizado');
    if(p.fx.mode&0x80&&!this.abOk) throw new PedalError('fw','o preset em '+onde+' usa a cadeia A/B, que não existe neste firmware; nada foi reorganizado'); },
  _ordCenasOk(){ return !this.has('snap')||!!(this.scn&&!this.scn.no); },
  _ordAntes(){}
});
OR.mixin(Pedal,PedalError,{parseData,slot:pc=>U.pcToSlotName(pc),SC});
const SS=SC.SZ, X=(u)=>new DataView(u.buffer,u.byteOffset,u.byteLength), same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const CROSS=k=>[[10,13],[10,14],[0,13],[1,13]].filter(x=>x[0]===k).map(x=>x[1]);                    // palavras da cadeia A/B, pan e afins
{ const store=Pedal.prototype._store0=Pedal.prototype._store; Pedal.prototype._store=function(){ return this.scn&&this.scn.have?this._scStore(()=>store.call(this)):store.call(this); }; }
Object.assign(Pedal.prototype,{
  /** Le o banco. head = so o cabecalho. wide = pede o banco de 8. */
  async _snap(head,wide){ const t0=Date.now(); for(;;){ let sv=wide?7:2, b=await this._mx(sv,0); if(b&&b.status===8&&sv===2&&this.sc8){ sv=7; b=await this._mx(7,0); } if(!b) throw new PedalError('timeout','a pedaleira não respondeu à leitura das cenas');
      if((b.status===1||b.status===3)&&Date.now()-t0<3000){ await this.sleep(20); continue; } const len=sv===7?6800:4144; if(b.status||b.a!==len) throw new PedalError('mx','a pedaleira recusou a leitura das cenas (código '+b.status+')');
      const c=Math.min(this.mx.chunk,1024), d=new Uint8Array(len); let bad=false; for(let at=0;at<(head?Math.min(c,len):len);at+=c){ const r=await this._mx(sv,1,{r:b.r,a:at,b:b.b}); if(!r) throw new PedalError('timeout','a pedaleira parou de responder na leitura das cenas'); if(r.status||r.r!==b.r||r.a!==at||r.p.length!==Math.min(c,len-at)){ bad=true; break; } d.set(r.p,at); }
      if(!bad&&!head){ const z=d.slice(); z.fill(0,36,40); bad=crc32(z)!==b.r||X(d).getUint32(36,true)!==b.r; } if(bad){ if(Date.now()-t0<3000){ await this.sleep(20); continue; } throw new PedalError('badread','a leitura das cenas veio com erro'); }
      const v=X(d); if(v.getUint32(0,true)!==(sv===7?MBS2:MBS1)) throw new PedalError('mx','banco de cenas fora do formato'); const act=v.getUint32(28,true);
      return {sv,r:b.r,d,pc:v.getUint32(16,true),mode:v.getUint32(20,true),pres:v.getUint32(32,true)===1?v.getUint32(24,true):0,act:act===255?-1:act,B:sv===7?5472:2816,L:sv===7?6136:3480}; } },
  /** Envia um banco inteiro para a memoria da pedaleira e confere. set(copia) altera a copia. */
  async _snapPut(s,set){ const d=s.d.slice(), v=X(d); set(d,v); d.fill(0,36,40); v.setUint32(36,crc32(d),true); if(same(d,s.d)) return s; const c=Math.min(this.mx.chunk,1024), sv=s.sv, no=(r,w)=>{ if(!r) throw new PedalError('timeout','a pedaleira não respondeu ao envio das cenas'); if(r.status===7) throw new PedalError('cheio','as cenas têm diferenças demais para caber no preset. Deixe mais knobs iguais à Base'); if(r.status) throw new PedalError('mx','a pedaleira recusou as cenas ('+w+', código '+r.status+')'); return r; };
    let tk=0; try{ tk=no(await this._mx(sv,2,{r:s.r,a:d.length}),'início').b; if(!tk) throw new PedalError('mx','a pedaleira não abriu o envio das cenas'); for(let at=0;at<d.length;at+=c){ const p=d.slice(at,at+c), r=no(await this._mx(sv,3,{r:s.r,a:at,b:tk,payload:p}),'envio'); if(r.a!==at+p.length) throw new PedalError('mx','envio das cenas fora de ordem'); } const t=tk; tk=0; no(await this._mx(sv,4,{r:s.r,b:t}),'troca'); }
    finally{ if(tk&&this.link) await this._mx(sv,6).catch(()=>null); }
    const n=await this._snap(0,sv===7), pick=(u,m)=>{ const v=X(u), o=[v.getUint32(20,true),v.getUint32(24,true),v.getUint32(28,true)]; for(let q=160;q<s.L;q+=SS){ m.forEach((w,k)=>{ for(let j=0;j<15;j++) if(w>>>j&1) o.push(v.getUint32(q+4*(15*k+j),true)); }); o.push(v.getUint32(q+660,true)); } return o; }, M=this._masks(d);
    if(n.sv!==sv||!same(pick(n.d,M),pick(d,M))) throw new PedalError('verify','a pedaleira ficou com cenas diferentes das enviadas'); return n; },
  _masks(d){ const v=X(d); return [...Array(11)].map((_,k)=>v.getUint16(138+2*k,true)); },
  _keys(d){ const v=X(d); return [...Array(11)].map((_,k)=>v.getUint32(94+4*k,true)); },
  async _scRead(){ if(!this.mx) return {no:'O firmware original não tem cenas. Elas precisam do firmware Custom.'}; if(!this.has('snap')||!this.has('snapw')) return {no:'O firmware desta pedaleira não tem cenas.'}; const s=await this._snap(), n=s.pres===255?8:4;
    if(this.live&&this.p&&s.pc!==this.p.pc) throw new PedalError('sel','o preset mudou durante a leitura'); return {max:this.sc8?8:4,have:s.pres!==0,act:s.pres?s.act:-1,mode:s.mode,masks:this._masks(s.d),keys:this._keys(s.d),base:s.d.slice(s.B,s.B+SS),st:s.pres?[...Array(n)].map((_,i)=>s.d.slice(160+SS*i,160+SS*(i+1))):[]}; },
  async _scNow(){ const h=await this._snap(1); return {act:h.pres?h.act:-1,have:h.pres!==0}; },
  _scLive(){ return this._active(); },
  _scDiff(n){ return sig(n,false,true)!==sig(this.p,false,true); },
  /** Comando curto: 0 pergunta, 1 sai e 2 entra no modo de cenas, 3..6 chama A..D. */
  async _quick(cmd){ const pc=this.p.pc, w=this.expect((t,x)=>t===T_PAR&&x.length===12&&x[0]===10&&x[1]===15&&x[9]===pc&&(x[10]===0x43||x[10]===0x52)&&x[11]===0x53?x[8]+1:undefined,800); this._recs([H0,{type:T_PAR,value:Uint8Array.from([10,15,0,0,...u32b(this.p.blocks[10].id),cmd,pc,0x43,0x53])}]); const r=await w; return r?r-1:null; },
  async _until(ok,w){ const t0=Date.now(); for(;;){ const h=await this._snap(1); if(ok(h)) return h; if(Date.now()-t0>3000) throw new PedalError('cena',w); await this.sleep(30); } },
  /** Deixa o som igual ao estado, pelos controles normais (bancos de 8: a pedaleira nao tem comando para E..H). */
  async _scPlay(st){ const now=await this._active(), M=this.scn.masks; for(let k=0;k<NB;k++){ const m=this.cat.dec(k,now.blocks[k].id), q=m&&!m.none?this.cat.at(k,m.f,m.i,now.blocks[k].fl).p:[]; for(const z of q.slice().sort((a,b)=>(a.sy!==undefined)-(b.sy!==undefined))){ if(!(M[k]>>>z.s&1)||CROSS(k).includes(z.s)&&isRoute(k,z.s)) continue; const v=SC.val(st,k,z.s); if(now.blocks[k].fl[z.s]!==v||z.sy!==undefined) await this._param(k,z.s,v); }
      if(now.blocks[k].on!==SC.isOn(st,k)){ this._recs([H0,{type:T_BYP,value:Uint8Array.from([k,SC.isOn(st,k)?1:0,0,0])}]); await this.sleep(this.gap); } } },
  async _scRecall(i){ if(i<4){ await this._quick(3+i); await this._until(h=>h.act===i,'a pedaleira não abriu a cena '+SC.NM[i]); return; } await this._scPlay(this.scn.st[i]); await this._snapPut(await this._snap(),(d,v)=>v.setUint32(28,i,true)); },
  async _scBase(){ const s=await this._snap(1); if(s.act<0) return; if(s.sv===2){ await this._mxOk(2,5,{r:s.r}); await this._until(h=>h.act<0,'a pedaleira não voltou para a Base'); return; } await this._scPlay(this.scn.base); await this._snapPut(await this._snap(),(d,v)=>v.setUint32(28,255,true)); },
  async _scCapture(i){ await this._snapPut(await this._snap(),(d,v)=>{ const L=d.length-SS; d.copyWithin(160+SS*i,L,L+SS); v.setUint32(28,i,true); }); },
  /** Monta o banco: st = estados (4 ou 8) ou null = todos iguais ao que esta tocando. A Base passa a ser o que esta tocando. */
  async _scBuild(n,st){ let s=await this._snap(); if(s.mode!==3){ await this._quick(2); await this._until(h=>h.mode===3,'a pedaleira não entrou no modo de cenas'); s=await this._snap(); }
    const put=(d,i,live)=>d.set(st&&st[i]||live,160+SS*i);
    if(s.sv===2) s=await this._snapPut(s,(d,v)=>{ const live=d.slice(3480,3480+SS); v.setUint32(24,15,true); v.setUint32(28,255,true); v.setUint32(32,1,true); d.set(live,2816); for(let i=0;i<4;i++) put(d,i,live); });
    if(n===8||s.sv===7){ if(s.sv===2) s=await this._snap(0,true); await this._snapPut(s,(d,v)=>{ v.setUint32(24,255,true); v.setUint32(28,255,true); const b=d.slice(5472,5472+SS); for(let i=0;i<8;i++) if(st||i>=4) put(d,i,b); }); } },
  async _scCreate(n){ if(n===8&&!this.sc8) throw new PedalError('cena','esta pedaleira só tem 4 cenas'); await this._scBuild(n,this.scn.have?this.scn.st:null); },
  /** Antes de gravar: a Base do banco vira o que esta tocando; onde o modelo mudou, as cenas recebem os valores novos. */
  async _scPre(){ const o=this.scn, s=await this._snap(), key=this._keys(s.d), live=s.d.slice(s.L,s.L+SS), st=o.st.map(x=>{ const y=x.slice(); for(let k=0;k<NB;k++){ if(key[k]!==o.keys[k]) y.set(live.subarray(60*k,60*k+60),60*k); else for(const j of CROSS(k)) y.set(live.subarray(60*k+4*j,60*k+4*j+4),60*k+4*j); } return y; }); await this._scBuild(st.length,st); },
  _scCarry(o){ return this._scBuild(o.st.length,o.st); },
  async _scPost(){ if(this.scn.st.length===8){ const s=await this._snap(), M=this._masks(s.d), a=s.d.slice(s.B,s.B+SS), b=s.d.slice(s.L,s.L+SS); if(M.some((m,k)=>[...Array(15).keys()].some(j=>m>>>j&1&&X(a).getUint32(60*k+4*j,true)!==X(b).getUint32(60*k+4*j,true)))) this.emit('warn','A pedaleira gravou o preset, mas a Base das cenas ficou com o som antigo.'); } return false; },

  // ----- chaves do pe
  async _sfu(op,pos,act,rev){ const two=this.sc8, n=two?22:16, len=two?48:40, v=new Uint8Array(32), d=X(v); let id=0; while(!id) id=(Math.random()*0x100000000)>>>0; d.setUint16(0,0x5346,true); d.setUint16(2,op,true); d.setUint32(4,two?0x32554653:0x31554653,true); d.setUint32(8,id,true); v[12]=two?2:1; if(op){ v[13]=pos; v[14]=act; d.setUint32(16,rev,true); }
    const w=this.expect((t,x)=>t===T_MX&&x.length===len&&x[0]===0x46&&x[1]===0x53&&X(x).getUint32(8,true)===id?Uint8Array.from(x):undefined,this.o.mxMs||1500); this._recs([{type:T_MX,value:v}],0x11); const r=await w; if(!r) return null;
    if(r[13]===1) return null; let sum=9+0x10+len; for(const x of r) sum+=x; if(r[13]||r[14]!==n||r[15]!==(two?63:31)||sum&255||X(r).getUint32(16,true)!==crc32(r.subarray(20,20+n))) throw new PedalError('fs','a tabela das chaves veio com erro (código '+r[13]+')'); return {rev:X(r).getUint32(16,true),act:Array.from(r.subarray(20,20+n))}; },
  scFoot(){ return this.job(null,async()=>{ const t=await this._sfu(0); if(!t) return null; const h=await this._snap(1), S=[...Array(this.sc8?8:4).keys()]; return {map:[...Array(8).keys()].map(i=>t.act[2*i]),names:[...Array(8).keys()].map(i=>'Chave '+(i+1)),opts:[[0,'Nada'],...(this.sc8?[[35,'Base']]:[]),...S.map(i=>[i<4?27+i:43+i,'Cena '+SC.NM[i]]),[11,'Preset +'],[12,'Preset −'],[9,'Banco +'],[10,'Banco −'],[8,'TAP (tempo)'],[7,'Afinador']],mode:h.mode===3,note:'Pisar de novo na chave da cena aberta volta para a Base. O tempo de “segurar” se ajusta na própria pedaleira.'}; }); },
  scSetFoot(o){ return this.job(null,async()=>{ let t=await this._sfu(0); if(!t) throw new PedalError('fs','a pedaleira não respondeu à leitura das chaves'); for(let i=0;i<8;i++){ if(!Number.isInteger(o.map[i])||o.map[i]===t.act[2*i]) continue; const want=t.act.slice(); want[2*i]=o.map[i]; await this._sfu(1,2*i,o.map[i],t.rev); t=await this._sfu(0); if(!t||t.act.join()!==want.join()) throw new PedalError('verify','a pedaleira não confirmou a chave '+(i+1)); }
      const h=await this._snap(1); if((h.mode===3)!==!!o.mode){ await this._quick(o.mode?2:1); await this._until(h=>(h.mode===3)===!!o.mode,'a pedaleira não trocou o modo das chaves'); } if(this.scn&&!this.scn.no) await this._scRefresh(); return true; }); }
});
// ------------------------------------------------------------- A/B: palavras gravadas no preset e contas da cadeia
const abOk=s=>[s.start,s.split,s.end,s.align,s.panA,s.panB].every(Number.isInteger)&&Number.isFinite(s.blend)&&s.start>=0&&s.start<=s.split&&s.split<=s.end&&s.end<=NB&&(s.invert===0||s.invert===1)&&Math.abs(s.align)<=32&&s.blend>=0&&s.blend<=100&&Math.abs(s.panA)<=100&&Math.abs(s.panB)<=100;
/** null = serie. Modo do loop com o bit 7 = cadeia A/B; os limites ficam no lugar das posicoes do loop. */
function abGet(p){ if(!(p.fx.mode&0x80)) return null; const w=toU(fin(p.blocks[10].fl[13],0)), pn=toU(fin(p.blocks[0].fl[13],0)); if(w>>>20!==0x434) return null; const ok=pn>>>16===0x504E&&(pn&255)<=200&&(pn>>>8&255)<=200;
  const s={start:p.fx.p1,split:p.fx.mode&0x7F,end:p.fx.p2,invert:w>>>7&1,align:(w&127)-32,blend:p.blocks[10].fl[14],panA:ok?(pn&255)-100:0,panB:ok?(pn>>>8&255)-100:0}; if((w>>>8&15)!==s.start||(w>>>12&15)!==s.split||(w>>>16&15)!==s.end) return null; return abOk(s)?s:null; }
function abPut(p,s){ const f=p.fx, put=(k,i,u)=>{ p.blocks[k].fl[i]=toF(u); p.blocks[k].w[i]=u>>>0; }; if(!s){ if(f.mode&0x80){ const o=f.nat||{mode:0,p1:NB,p2:NB}; f.mode=o.mode; f.p1=o.p1; f.p2=o.p2; } return; }
  if(!(f.mode&0x80)) f.nat={mode:f.mode,p1:f.p1,p2:f.p2}; f.mode=0x80|s.split; f.p1=s.start; f.p2=s.end; put(10,13,0x43400000|s.end<<16|s.split<<12|s.start<<8|s.invert<<7|(s.align+32)); p.blocks[10].fl[14]=s.blend; p.blocks[10].w[14]=toU(s.blend);
  const u=toU(fin(p.blocks[0].fl[13],0)); if(u===0||u>>>16===0x504E) put(0,13,s.panA||s.panB||u?0x504E0000|(s.panB+100)<<8|(s.panA+100):0); }
/** FX loop dentro do A/B (palavra do bloco WAH): {send,ret,series} ou null. */
function loopOf(p){ const u=toU(fin(p.blocks[1].fl[13],0)); return isMark(1,13,u)?{send:u&255,ret:u>>>8&255,series:u>>>16===0x5847}:null; }
function loopOk(p,s){ const l=loopOf(p); if(!l) return true; const n=[s.start,s.split-s.start,s.end-s.split,NB-s.end], g=l.send>>4, a=l.send&15, h=l.ret>>4, b=l.ret&15; if(g>3||h>3||a>n[g]||b>n[h]) return false; return g===h?a<=b:g!==3&&h!==0; }
/** Quatro trechos: antes, A, B, depois. */
const abLanes=(p,s)=>s?[p.chain.slice(0,s.start),p.chain.slice(s.start,s.split),p.chain.slice(s.split,s.end),p.chain.slice(s.end)]:[p.chain.slice()];
/** Poe o bloco k no trecho g (0 antes, 1 A, 2 B, 3 depois), na posicao at do trecho. Devolve {chain,st}. */
function abMove(p,s,k,g,at){ const L=abLanes(p,s).map(l=>l.filter(x=>x!==k)); L[g].splice(at===undefined?L[g].length:clamp(at,0,L[g].length),0,k); const a=L[0].length, b=a+L[1].length, c=b+L[2].length; return {chain:L.flat(),st:Object.assign({},s,{start:a,split:b,end:c})}; }
/** Primeiro uso: A vai do AMP ate o CAB, B vazio e mistura so no A, para o som nao mudar ao ligar. */
function abStart(p){ const a=p.chain.indexOf(3), c=p.chain.indexOf(CAB), e=(c>a?c:a)+1; return {start:a,split:e,end:e,invert:0,align:0,blend:0,panA:0,panB:0}; }
/** Avisos. g: ajustes globais lidos, ou null. */
function abWarn(p,s,cat,g){ const W=[]; if(!s) return W; const L=abLanes(p,s), sg=l=>JSON.stringify(l.filter(k=>{ const d=cat.dec(k,p.blocks[k].id); return p.blocks[k].on&&d&&!d.none; }).map(k=>{ const d=cat.dec(k,p.blocks[k].id), m=cat.at(k,d.f,d.i,p.blocks[k].fl); return [d.f,d.i,m?m.p.map(q=>+fin(p.blocks[k].fl[q.s],0).toFixed(3)):0]; }));
  if(sg(L[1])===sg(L[2])&&s.invert&&s.blend===50&&!s.align&&s.panA===s.panB) W.push('A e B estão iguais e B está invertido: os dois se cancelam e o som some.');
  { const d=cat.dec(0,p.blocks[0].id); if(d&&d.f===EQF&&d.i===PEQ&&!isMark(0,13,toU(fin(p.blocks[0].fl[13],0)))) W.push('Com o EQ paramétrico no bloco PRE, os controles Pan A e Pan B não funcionam.'); }
  if(p.chain.indexOf(10)<s.end) W.push('O bloco VOL está antes da junção. Coloque-o depois dela para controlar o som todo.');
  if(loopOf(p)) W.push('Este preset usa o FX loop dentro da cadeia A/B. Este programa preserva o ajuste, mas só a pedaleira pode mudá-lo.');
  if(g&&!!g.g[3]!==!!g.g[4]) W.push('“Sem CAB” está ligado em uma saída só: confira o som das duas saídas.');
  return W; }
/** Resumo de um preset para comparar. noExp: ignora valores que o pedal de expressao move. */
function sig(x,noExp,noTxt){ return JSON.stringify([noTxt?0:[x.name,x.author,x.note],x.pvol,x.pan,x.tempo,x.style,x.chain,[x.fx.send,x.fx.ret,x.fx.mode,x.fx.p1,x.fx.p2],x.exp.map(e=>[e.mod,e.par,Math.fround(e.min),Math.fround(e.max)]),x.quick.map(q=>[q.mod,q.par]),x.ctrl.map(c=>[c.b,c.mask>>>0]),x.blocks.map((b,k)=>[b.id>>>0,b.on,b.fl.map((f,s)=>noExp&&x.exp.some(e=>e.mod===k&&e.par===s)?0:Number.isFinite(f)?Math.fround(f):b.w[s])])]); }
const skip=i=>i>=0x438&&((i-0x438)%12===6||(i-0x438)%12===7)||(i>=0x390&&i<0x420&&(i-0x390)%16===7)||(i>=0x420&&i<0x438&&(i-0x420)%8===7)||(i>=0x390&&i<0x420&&(i-0x390)%16===6)||(i>=0x420&&i<0x438&&(i-0x420)%8===6)||i===0x11||i===0x15||i===0x17||i===0x19||i===0x1B||i===0x77||i===0x12;
/** O que difere entre o enviado/tocando (a) e o gravado (b). live: preset de onde veio a, para ignorar o que o pedal de expressao move. */
function differ(a,b,live){ const r=[]; for(let i=8;i<RD;i++){ if(a[i]===b[i]||skip(i)) continue; if(i>=B0&&i<0x390){ const k=Math.floor((i-B0)/BS), o=(i-B0)%BS; if(o<4||o===6||o===7) continue; if(o>=12){ const s=(o-12)>>2; if(live&&live.exp.some(e=>e.mod===k&&e.par===s)) continue; r.push(isRoute(k,s)?'cadeia':'valor'); } else r.push(o===5?'valor':'efeito'); } else r.push(i<0x64?'dados do preset':i<B0?'ordem':'controles'); } return r; }
return {G,U,BIT,abGet,abPut,abOk,abLanes,abMove,abStart,abWarn,loopOf,loopOk,unknowns,DIVS,eff,MODS,NB,CAB,EQF,PEQ,NAM,RD,PR,Catalog,Pedal,PedalError,parseData,buildData,fromPrst,toPrst,prstSum,ascii,legal,isPerm,isRoute,isMark,toU,toF,clamp,findPorts,sig,differ,txt};
});
