/* core.js - logica do Estudio GP-200LT, sem DOM: catalogo, IDs, preset, sessao com a pedaleira.
   Fonte: PROTOCOL.md (firmware ANLX v0.4.7 + NAM). Usa MidiLink (engine/gp200usb.js) para portas e leituras. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(require('./engine/gp200usb.js'),require('./guard.js'),require('../common/engine/cenas.js'),require('../common/engine/instala.js').LT,require('./engine/painel.js'),require('../common/engine/looper.js'),require('../common/engine/ordem.js')); else root.GPCORE=f(root.GP200USB,root.GPGUARD,root.GPCENAS,root.INSTALA.LT,root.PAINEL,root.LOOPER,root.GPORDEM); })(typeof self!=='undefined'?self:this,function(U,G,SC,IN,PN,LP,OR){
'use strict';
const MODS=['PRE','WAH','DST','AMP','NR','CAB','EQ','MOD','DLY','RVB','VOL','NAM'], NB=11, CAB=5, NAM=11;
const RD=1176, PR=1224, B0=0x78, BS=72;
const fin=(v,d)=>Number.isFinite(v)?v:d, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class PedalError extends Error{ constructor(code,msg){ super(msg); this.code=code; } }

// ------------------------------------------------------------- catalogo e IDs
class Catalog{
  constructor(fams){ this.f=fams.map(f=>Object.assign({},f)); this.nat=fams.map((f,k)=>k===NAM?null:new Map(f.models.map(m=>[m.id>>>0,m.i]))); }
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
    return (0xE9000000|f<<16|i)>>>0;
  }
  /** {f,i,none} ou null se o codigo nao e conhecido (nunca lanca). */
  dec(pos,id){
    id>>>=0; const hi=id>>>24;
    if(hi===0xEA||(hi>=0xE5&&hi<=0xE9)){ const f=(id>>>16)&255,i=id&0xFFFF;
      if(f>NAM||(hi===0xEA&&f!==NAM)||i>this.f[f].count) return null; return {f,i,none:i===this.f[f].count}; }
    const i=this.nat[pos]&&this.nat[pos].get(id); return i===undefined?null:{f:pos,i,none:false};
  }
  model(f,i){ return (this.f[f]&&this.f[f].models[i])||null; }
  defaults(f,i){ const a=new Array(15).fill(0), m=this.model(f,i); if(m) for(const p of m.p) a[p.s]=p.d; return a; }
  param(f,i,slot){ const m=this.model(f,i); return (m&&m.p.find(p=>p.s===slot))||null; }
}
const crc32=u=>{ let c=~0; for(const x of u){ c^=x; for(let k=0;k<8;k++) c=c>>>1^(0xEDB88320&-(c&1)); } return ~c>>>0; };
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
  const p={raw:Uint8Array.from(d), pc:u16(6), tempo:u16(0x0E), pvol:d[0x10], pan:v.getInt8(0x13), style:u16(0x14), fx:{send:d[0x16],ret:d[0x18],mode:d[0x1A],p1:d[0x6A],p2:d[0x6B]},
    name:txt(d,0x1C,16), author:txt(d,0x2C,16), note:txt(d,0x3C,40), chain:Array.from(d.subarray(0x6C,0x6C+NB)), blocks:[], exp:[], quick:[], ctrl:[]};
  if(!isPerm(p.chain)){ p.chain=[...Array(NB).keys()]; p.badChain=true; }
  for(let k=0;k<NB;k++){ const o=B0+BS*k; if(u16(o)!==0x14||u16(o+2)!==0x44||d[o+4]!==k) throw new PedalError('file','preset com blocos fora do formato');
    p.blocks.push({id:v.getUint32(o+8,true), on:!!d[o+5], fl:[...Array(15)].map((_,i)=>v.getFloat32(o+12+4*i,true))}); }
  for(let i=0;i<9;i++){ const o=0x390+16*i; p.exp.push({g:d[o+4]>>4,n:d[o+4]&15,mod:d[o+5],par:d[o+6],max:v.getFloat32(o+8,true),min:v.getFloat32(o+12,true)}); }
  for(let i=0;i<3;i++){ const o=0x420+8*i; p.quick.push({mod:d[o+5],par:d[o+6]}); }
  for(let i=0;i<8;i++){ const o=0x438+12*i; p.ctrl.push({b:d[o+5],mask:v.getUint32(o+8,true)}); }
  return p;
}
/** Monta os 1176 bytes. Valores fora da faixa ou NaN nunca saem daqui. */
function buildData(p,cat){
  const d=Uint8Array.from(p.raw), v=new DataView(d.buffer), pc=clamp(p.pc|0,0,255);
  for(const o of [6,0x0C,0x68]) v.setUint16(o,pc,true);
  v.setUint16(0x0E,clamp(Math.round(fin(p.tempo,120)),40,250),true); d[0x10]=clamp(Math.round(fin(p.pvol,50)),0,100); v.setInt8(0x13,clamp(Math.round(fin(p.pan,0)),-100,100));
  v.setUint16(0x14,p.style>=0&&p.style<=19?p.style:0,true); d[0x16]=clamp(p.fx.send|0,0,100); d[0x18]=clamp(p.fx.ret|0,0,100); d[0x1A]=p.fx.mode?1:0; d[0x6A]=clamp(p.fx.p1|0,0,11); d[0x6B]=clamp(p.fx.p2|0,0,11);
  putTxt(d,0x1C,16,p.name); putTxt(d,0x2C,16,p.author); putTxt(d,0x3C,40,p.note);
  if(!isPerm(p.chain)) throw new PedalError('file','ordem da cadeia inválida'); p.chain.forEach((k,i)=>{ d[0x6C+i]=k; });
  p.blocks.forEach((b,k)=>{ const o=B0+BS*k; v.setUint16(o,0x14,true); v.setUint16(o+2,0x44,true); d[o+4]=k; d[o+5]=b.on?1:0; const m=cat.dec(k,b.id); v.setUint32(o+8,(m?b.id:cat.enc(k,k,cat.count(k)))>>>0,true);   // codigo desconhecido faria a pedaleira esvaziar todos os blocos seguintes : grava Vazio
    const md=m&&cat.model(m.f,m.i);
    for(let i=0;i<15;i++){ let x=b.fl[i]; const q=md&&md.p.find(z=>z.s===i); if(q){ const e=eff(q,b.fl); x=clamp(fin(x,e.d),e.mn,e.mx); } v.setFloat32(o+12+4*i,fin(x,0),true); } });
  const has=(k,s)=>{ if(k>=NB) return true; const m=cat.dec(k,p.blocks[k].id), md=m&&cat.model(m.f,m.i); return !!(md&&md.p.find(z=>z.s===s)); };   // controle ligado a um parametro que nao existe mais vira OFF, como na pedaleira
  p.exp.forEach((e,i)=>{ const o=0x390+16*i; if(!has(e.mod,e.par)) e={mod:0xFF,par:0,min:0,max:0}; d[o+5]=e.mod; d[o+6]=e.par; v.setFloat32(o+8,fin(e.max,100),true); v.setFloat32(o+12,fin(e.min,0),true); });
  p.quick.forEach((q,i)=>{ const o=0x420+8*i; if(!has(q.mod,q.par)) q={mod:0xFF,par:0}; d[o+5]=q.mod; d[o+6]=q.par; });
  p.ctrl.forEach((c,i)=>{ const o=0x438+12*i; d[o+5]=c.b; v.setUint32(o+8,c.mask>>>0,true); });
  return d;
}
/** Blocos com codigo que este programa nao conhece (viram Vazio ao gravar). */
const unknowns=(p,cat)=>p.blocks.map((b,k)=>cat.dec(k,b.id)?-1:k).filter(k=>k>=0);
function prstSum(d){ let s=0; for(let i=0;i<0x4C4;i++) s+=d[i]; return s&0xFFFF; }
/** .prst -> 1176 bytes. O checksum errado so gera aviso (o app oficial aceita). */
function fromPrst(u8){
  if(!u8||u8.length!==PR) throw new PedalError('file','o arquivo .prst deve ter 1224 bytes (tem '+(u8?u8.length:0)+')');
  if(String.fromCharCode(...u8.subarray(0,4))!=='TSRP') throw new PedalError('file','não e um preset .prst da GP-200');
  const d=Uint8Array.from(u8.subarray(40,40+RD)); parseData(d); return {data:d, sumOk:((u8[0x4C6]<<8)|u8[0x4C7])===prstSum(u8)};
}
/** 1176 bytes -> .prst. Os 8 primeiros bytes sao o cabecalho da mensagem USB; no arquivo esse lugar e de 'MRAP' + tamanho, que vem do modelo. */
function toPrst(d,tpl){ const o=Uint8Array.from(tpl); o.set(d.subarray(8),48); const c=prstSum(o); o[0x4C6]=c>>8; o[0x4C7]=c&255; return o; }

// ------------------------------------------------------------- sessao
const H0={type:0,value:new Uint8Array(4)};
const f32=x=>[...new Uint8Array(new Float32Array([x]).buffer)];
const T_CONF=0x16,T_PAR=5,T_SET=6,T_CHAIN=8,T_EXP=0x0C,T_CTRL=0x0F,T_QUICK=0x10,T_BYP=0x15,T_CMD=0x1008,T_WACK=0x2010;
/** Saida MIDI da GP-200LT. A GP-200 comum e a JR falam outro dialeto: nunca escolher a porta delas. */
function pairInput(out,inputs,valid){
  const key=n=>n.toLowerCase().replace(/^midi\s*(?:in|out)\d*\s*\((.*)\)$/,'$1').replace(/\b(?:midi\s*)?(?:input|output|in|out)\b/g,'').replace(/[^a-z0-9]/g,'');
  const list=[];
  inputs.forEach(p=>{ if(p.state!=='disconnected'&&valid(p.name||'')) list.push(p); });
  for(const group of [list.filter(p=>p.name===out.name),list.filter(p=>key(p.name)===key(out.name)),list]){
    if(group.length===1) return group[0];
    if(group.length>1) throw new PedalError('noport','Mais de uma entrada MIDI compatível. Deixe só uma pedaleira conectada e tente novamente.');
  }
}
function inputLT(out,inputs){ return pairInput(out,inputs,n=>/gp[ _-]?200[\s_-]*lt(?![a-z])/i.test(n)); }
function findLT(acc){ const O=[]; acc.outputs.forEach(p=>{ if(p.state!=='disconnected') O.push(p); }); const L=O.filter(p=>/gp[ _-]?200[\s_-]*lt/i.test(p.name||'')), o=L.find(p=>!/subdevice/i.test(p.name))||L[0];
  if(!o){ if(O.some(p=>/gp-?200/i.test(p.name||''))) throw new PedalError('model','esta pedaleira é uma GP-200 comum ou JR. Este programa é só para a GP-200LT'); throw new PedalError('noport','não encontrei a GP-200LT. Confira o cabo USB e se ela está ligada'); } return o.id; }

/** Eventos: on('change'), on('state'), on('log',txt), on('note',{kind,...}) */
class Pedal{
  constructor(cat,o={}){ this.cat=cat; this.o=o; this.sleep=o.sleep||sleep; this.gap=o.gap===undefined?30:o.gap; this.confirmMs=o.confirmMs||1500; this.L={};
    this.link=null; this.p=null; this.live=false; this.dirty=false; this.busy=''; this.pend={}; this.undo={}; this.q=[]; this.run=false; this.wait=[]; this.asm=null; this.gen=0; }
  on(k,f){ (this.L[k]=this.L[k]||[]).push(f); return this; }
  emit(k,a){ for(const f of this.L[k]||[]) f(a); }
  log(t){ this.emit('log',t); }

  async attach(link){ this.link=link; this.guard=link.guard=new G.Guard(this.cat); this.abOk=null; this.ldOk=null; this.dsp=null; this.scFw=null; this.fx=null; this.fxs=[]; this.cat.setOwn([]); this.abRun=false; this.glob=null; this.orig=null; this.gen++; this.asm=U.recAssembler(); link.onrx=m=>this._rx(m); link.onnotify=null; this.emit('state'); }
  detach(){ this.gen++; this.link=null; this.abOk=null; this.ldOk=null; this.dsp=null; this.glob=null; this.live=false; this.pend={}; for(const j of this.q.splice(0)) j.rej(new PedalError('gone','a pedaleira foi desconectada')); for(const w of this.wait.splice(0)) w.res(null); this.busy=''; this.emit('state'); }
  _need(){ if(!this.link) throw new PedalError('gone','conecte a pedaleira primeiro'); }
  _send(bytes){ this._need(); this.link._send(bytes); }
  _recs(recs,cmd=0x12){ for(const f of U.encodeRecords(cmd,recs)) this._send(f); }
  /** Varios quadros: com pausa, porque a pedaleira so guarda um por vez. */
  async _sendAll(fr){ for(let i=0;i<fr.length;i++){ if(i) await this.sleep(this.o.fragMs===undefined?25:this.o.fragMs); this._send(fr[i]); } }

  // fila unica: uma operacao por vez ; mesma chave = a mais nova substitui a que ainda nao comecou
  job(key,fn){ return new Promise((res,rej)=>{ const g=this.gen;
      if(key){ const i=this.q.findIndex(j=>j.key===key); if(i>=0){ this.q[i].res({ok:false,why:'trocado'}); this.q[i]={key,fn,res,rej,g}; return; } }
      this.q.push({key,fn,res,rej,g}); if(!this.run) this._pump(); }); }
  async _pump(){ this.run=true; try{ while(this.q.length){ const j=this.q.shift(); if(j.g!==this.gen){ j.rej(new PedalError('gone','a pedaleira foi desconectada')); continue; } try{ j.res(await j.fn()); }catch(e){ j.rej(e); } } } finally{ this.run=false; } this.emit('idle'); }
  async idle(){ while(this.run||this.q.length) await this.sleep(5); }
  _soft(pr){ pr.catch(e=>{ if(e.code!=='gone') this.log('Erro no envio: '+e.message); }); }

  // ----- recepcao
  _rx(m){ if(m[8]!==0x12) return; const recs=this.asm(m); if(recs) for(const r of recs) this._rec(r.type,r.value); }
  _rec(t,x){
    const dv=new DataView(x.buffer,x.byteOffset,x.byteLength), p=this.p;
    for(const w of this.wait.slice()){ const r=w.test(t,x,dv); if(r!==undefined){ this.wait.splice(this.wait.indexOf(w),1); w.res(r); } }
    if(t===T_CMD&&x.length>=4&&dv.getUint16(0,true)===0){ const pc=dv.getUint16(2,true); if(pc<256&&(!p||pc!==p.pc||!this.live)&&!this.sel) this._ext(pc); return; }
    if(t===T_CMD&&this.glob&&x.length>=4&&G.SET[dv.getUint16(0,true)]){ this.glob.g[dv.getUint16(0,true)]=dv.getInt16(2,true); this.emit('glob'); return; }
    if(!p||!this.live||this.sel) return;
    if(t===T_CONF&&x.length>=8){ const k=x[0], id=dv.getUint32(4,true); if(k<NB&&!this.own&&p.blocks[k].id!==id) this._ext(p.pc); }
    else if(t===T_PAR&&x.length>=12&&!this.own){ const b=p.blocks[x[0]], s=x[1], val=dv.getFloat32(8,true); if(b&&s<15&&Number.isFinite(val)&&!this.q.some(j=>j.key==='p'+x[0]+'.'+s)&&b.fl[s]!==val){ b.fl[s]=val; this.dirty=true; this.emit('param',{k:x[0],s}); } }
    else if(t===T_BYP&&x.length>=4){ const b=p.blocks[x[0]], on=x[1]===1; if(b&&!this.q.some(j=>j.key==='b'+x[0])&&b.on!==on){ b.on=on; this.dirty=true; this.emit('change'); } }
    else if(t===T_CHAIN&&x.length>=15){ const c=Array.from(x.subarray(4,15)); if(isPerm(c)&&!this.q.some(j=>j.key==='chain')&&(c.join()!==p.chain.join()||p.fx.p1!==x[2]||p.fx.p2!==x[3])){ p.chain=c; p.fx.p1=x[2]; p.fx.p2=x[3]; this.dirty=true; this.emit('change'); } }
    else if(t===T_SET&&x.length>=4){ const s=x[0], key='s'+s; if(!this.q.some(j=>j.key===key)) this._applySet(s,dv.getUint16(2,true)); }
    else if(t===T_CTRL&&x.length>=8&&x[0]<8){ p.ctrl[x[0]]={b:x[1],mask:dv.getUint32(4,true)}; this.emit('change'); }
  }
  _applySet(s,u){ const p=this.p, n=[()=>['pvol',u&255],()=>['tempo',u],()=>['style',u],()=>['send',u&255],()=>['ret',u&255],()=>['mode',u&255],()=>['pan',(u&255)<<24>>24]][s]; if(!n) return; const [k,v]=n(), o=s>=3&&s<=5?p.fx:p; if(o[k]!==v){ o[k]=v; this.dirty=true; this.emit('set',k); } }
  _ext(pc){ clearTimeout(this.extT); this.extT=setTimeout(()=>{ if(this.link) this._soft(this.job('load',()=>this._load(pc))); },this.o.extMs===undefined?250:this.o.extMs); }
  /** Espera uma mensagem. Registrar ANTES de enviar. */
  expect(test,ms){ let w; const pr=new Promise(res=>{ w={test,res}; this.wait.push(w); }); this.sleep(ms).then(()=>{ const i=this.wait.indexOf(w); if(i>=0){ this.wait.splice(i,1); w.res(null); } }); return pr; }

  // ----- leitura
  async _read(pc){ const r=await this.link.readCurrentPatch(pc==null?{}:{pc}); return parseData(r.data); }
  async _load(pc){ this._need(); const g=this.gen; this.busy='lendo'; this.emit('state');
    try{ const p=await this._read(pc); if(g!==this.gen) return null; const same=this.p&&this.live&&this.p.pc===p.pc; if(!same||!this.orig||this.orig.pc!==p.pc){ const d=await this.link.readStoredPatch(p.pc,{}); if(g!==this.gen) return null; this.orig={pc:p.pc,data:d}; } if(this.abOk!==false) await this._abGet(p); if(this.abOk&&this.ldOk===null) await this._dspAsk(); if(this.ldOk&&this.fx===null) await this._fxStart(); if(g!==this.gen) return null; this.p=p; this.live=true; if(!same) this.dirty=false; this.emit('change'); return p; }
    finally{ this.busy=''; this.emit('state'); } }
  load(pc){ return this.job('load',()=>this._load(pc)); }
  /* A leitura de um preset gravado traduz os numeros de parametro de EXP/Quick pelos modelos do preset ABERTO : so e fiel com o proprio preset aberto e sem mudancas. Por isso a copia vem de `orig`, lida logo ao abrir. */
  /** O slot pc vai ser substituido: guarda como estava (desfazer) e avisa a tela, que guarda uma copia no computador. */
  _antes(pc,data){ this.undo[pc]=data; this.emit('antes',{pc,data}); }
  async _origOf(pc){ if(!(this.orig&&this.orig.pc===pc)){ await this._go(pc); this.orig={pc,data:await this.link.readStoredPatch(pc,{})}; } return this.orig.data; }
  async _go(pc){ const w=this.expect((t,x)=>t===T_CMD&&x[0]===0&&(x[2]|x[3]<<8)===pc?true:undefined,2000), s=this.sel; this.sel=true; try{ this._recs([{type:T_CMD,value:Uint8Array.from([0,0,pc&255,pc>>8])}]); if(!await w) throw new PedalError('sel','a pedaleira não abriu o slot de destino; nada foi gravado'); await this.sleep(this.o.selMs===undefined?150:this.o.selMs); this.live=false; }finally{ this.sel=s; } }
  readStored(pc){ return this.job(null,async()=>{ this._need(); return this.link.readStoredPatch(pc,{}); }); }
  /** Nome gravado (consulta curta, tipo 7). */
  nameOf(pc){ return this.job(null,()=>this._name(pc)); }
  async _name(pc){ this._need(); const w=this.expect((t,x)=>t===7&&x.length>=20&&(x[0]|x[1]<<8)===pc?txt(x,4,16):undefined,800); this._recs([{type:7,value:Uint8Array.from([pc&255,pc>>8,0,0])}],0x11); const r=await w; if(r===null) throw new PedalError('timeout','sem resposta'); return r; }
  select(pc){ return this.job('load',async()=>{ this._need(); this.sel=true; let ok; try{ const w=this.expect((t,x)=>t===T_CMD&&x[0]===0&&(x[2]|x[3]<<8)===pc?true:undefined,1500); this._recs([{type:T_CMD,value:Uint8Array.from([0,0,pc&255,pc>>8])}]); ok=await w; await this.sleep(this.o.selMs===undefined?150:this.o.selMs); }finally{ this.sel=false; }
      this.live=false; const p=await this._load(null); if(p&&p.pc!==pc) throw new PedalError('sel','a pedaleira ficou em '+U.pcToSlotName(p.pc)); this.dirty=false; return {ok:!!ok}; }); }

  // ----- controles simples
  get isLive(){ return !!(this.link&&this.p&&this.live); }
  info(k){ const b=this.p.blocks[k], d=this.cat.dec(k,b.id); return {b,d,m:d&&this.cat.model(d.f,d.i),none:!!(d&&d.none),unknown:!d}; }
  /** cru: valor que ja estava na pedaleira, volta sem arredondar ao passo do knob. */
  setParam(k,slot,val,cru){
    const {b,d,m}=this.info(k); if(!m||this.pend[k]) return false; const q=m.p.find(z=>z.s===slot); if(!q) return false; let v=legal(eff(q,b.fl),val); if(v===null) return false; if(cru&&Math.abs(val-v)<=(q.st||1)) v=val;
    if(b.fl[slot]===v) return true; b.fl[slot]=v; this.dirty=true; const id=b.id;
    for(const z of m.p) if(z.sy===slot) b.fl[z.s]=v>=0.5?4:z.d;                                              // o firmware faz o mesmo ao mudar o Sync
    if(this.isLive) this._soft(this.job('p'+k+'.'+slot,async()=>{ const c=this.info(k); if(c.b.id!==id||!c.m) return; await this._param(k,slot,c.b.fl[slot]); }));
    this.emit('param',{k,s:slot}); return true; }
  async _param(k,slot,v){ this._send(U.buildParamUpdateMsg(k,slot,v,new Uint8Array(16),0)); await this.sleep(this.gap); }
  setBypass(k,on){ const b=this.p.blocks[k]; b.on=!!on; this.dirty=true; if(this.isLive) this._soft(this.job('b'+k,async()=>{ this._send(U.buildBypassMsg(k,this.p.blocks[k].on)); await this.sleep(this.gap); })); this.emit('change'); }
  setChain(c,p1,p2){ if(!isPerm(c)) return false; const p=this.p; p.chain=c.slice(); if(p1!==undefined){ p.fx.p1=clamp(p1|0,0,11); p.fx.p2=clamp(p2|0,0,11); } this.dirty=true;
    if(this.isLive) this._soft(this.job('chain',async()=>{ const q=this.p; this._recs([H0,{type:T_CHAIN,value:Uint8Array.from([q.pc,0,q.fx.p1,q.fx.p2,...q.chain,0])}]); await this.sleep(this.gap); })); this.emit('change'); return true; }
  /** key: pvol tempo style send ret mode pan */
  setNum(key,val){ const T={pvol:[0,0,100],tempo:[1,40,250],style:[2,0,19],send:[3,0,100],ret:[4,0,100],mode:[5,0,1],pan:[6,-100,100]}[key]; val=Math.round(Number(val)); if(!T||!Number.isFinite(val)) return false; val=clamp(val,T[1],T[2]);
    const o=T[0]>=3&&T[0]<=5?this.p.fx:this.p; if(o[key]===val) return true; o[key]=val; this.dirty=true;
    if(this.isLive) this._soft(this.job('s'+T[0],async()=>{ const x=(T[0]>=3&&T[0]<=5?this.p.fx:this.p)[key]&0xFFFF; this._recs([H0,{type:T_SET,value:Uint8Array.from([T[0],0,x&255,x>>8])}]); await this.sleep(this.gap); })); this.emit('set',key); return true; }
  /** Bateria (global, nao faz parte do preset): pat 0..99, vol 0..100, bpm 40..250, play 0/1 */
  setDrum(key,val){ const T={pat:[0,0,99],vol:[1,0,100],bpm:[2,40,250],play:[-1,0,1]}[key]; val=Math.round(Number(val)); if(!T||!Number.isFinite(val)||!this.link) return false; val=clamp(val,T[1],T[2]); this.drum=this.drum||{}; this.drum[key]=val;
    this._soft(this.job('d'+key,async()=>{ this._recs([H0,T[0]<0?{type:0x1011,value:Uint8Array.from([0,0,val,0])}:{type:0x1001,value:Uint8Array.from([T[0],0,val&255,val>>8])}]); await this.sleep(this.gap); })); return true; }
  readDrum(){ return this.job(null,async()=>{ this._need(); let play=0; const y=this.expect((t,x)=>t===0x1000&&x.length>=6?(play=x[0]===1?1:0,true):undefined,1200), w=this.expect((t,x,dv)=>t===0x1002&&x.length>=6?[dv.getUint16(0,true),dv.getUint16(2,true),dv.getUint16(4,true)]:undefined,1200); this._send(U.buildSystemRead()); const r=await w; await y; if(!r) return null; const [pat,bpm,vol]=r; if(pat>99||vol>100) return null; return this.drum={pat,bpm,vol,play}; }); }
  setText(key,s){ this.p[key]=ascii(s,key==='note'?40:16); this.dirty=true; this.emit('set',key); }
  setExp(i,mod,par,min,max){ const e=this.p.exp[i]; if(!e) return false; if(mod>=NB){ mod=mod===10||mod===0xFF?mod:0xFF; }
    if(mod===0xFF){ Object.assign(e,{mod:0xFF,par:0,min:0,max:0}); } else { const {m}=this.info(mod), q=m&&m.p.find(z=>z.s===par); if(!q) return false; let a=legal(q,min===undefined?q.mn:min), b=legal(q,max===undefined?q.mx:max); if(a===null||b===null) return false; Object.assign(e,{mod,par,min:a,max:b}); }
    this.dirty=true; const x=Object.assign({},e); if(this.isLive) this._soft(this.job('e'+i,async()=>{ this._recs([H0,{type:T_EXP,value:Uint8Array.from([x.g<<4|x.n,x.mod,x.par,0,...f32(x.max),...f32(x.min)])}]); await this.sleep(this.gap); })); this.emit('set','exp'); return true; }
  setQuick(i,mod,par){ const q=this.p.quick[i]; if(!q||!(mod<=0x0C||mod===0xFF)) return false; if(mod>=NB) par=0; if(mod<NB){ const {m}=this.info(mod); if(!m||!m.p.find(z=>z.s===par)) return false; } q.mod=mod; q.par=par; this.dirty=true;
    if(this.isLive) this._soft(this.job('q'+i,async()=>{ this._recs([H0,{type:T_QUICK,value:Uint8Array.from([i,mod,par,0])}]); await this.sleep(this.gap); })); this.emit('set','quick'); return true; }
  setCtrl(i,b,mask){ const c=this.p.ctrl[i]; if(!c) return false; c.b=b&255; c.mask=mask>>>0; this.dirty=true; const x=[i,0,0,0,c.mask&255,c.mask>>>8&255,c.mask>>>16&255,c.mask>>>24];
    if(this.isLive) this._soft(this.job('c'+i,async()=>{ this._recs([H0,{type:T_CTRL,value:Uint8Array.from(x)}]); await this.sleep(this.gap); })); this.emit('set','ctrl'); return true; }

  // ----- cadeia A/B (DUALCHAIN_PROTOCOL.md). O estado mora nas duas palavras do preset; por isso salvar, copiar, .prst e backup o levam junto.
  ab(){ return this.p?abGet(this.p):null; }
  /** Le o estado da pedaleira; sem resposta em 1 s = firmware sem A/B. */
  // ----- efeitos proprios (firmware 2.5): mensagem 0x1003 versao 4
  async _fxm(op,x={},ms=4000){ const tag=this._fxt=((this._fxt||0)%255)+1, pl=x.payload||[], v=new Uint8Array(16+pl.length), d=new DataView(v.buffer); v.set([4,op,tag,0]); [x.r,x.a,x.b].forEach((w,i)=>d.setUint32(4+4*i,(w||0)>>>0,true)); v.set(pl,16);
    const w=this.expect((t,y)=>t!==0x1003?undefined:y.length>=16&&y[0]===4&&y[1]===op&&y[2]===tag?Uint8Array.from(y):y.length===20&&y[0]===1?false:undefined,ms); await this._sendAll(U.encodeRecords(0x11,[{type:0x1003,value:v}])); const y=await w; if(!y) return null; const e=new DataView(y.buffer); return {status:y[3],r:e.getUint32(4,true),a:e.getUint32(8,true),b:e.getUint32(12,true),p:y.slice(16)}; }
  async _fxStart(){ const m=(...a)=>this._fxm(...a); this.fx=await IN.tem(m); if(this.fx) await this._own().catch(e=>{ if(e.code==='gone') throw e; this.log('não consegui ler a lista de efeitos próprios: '+e.message); }); }
  async _own(prog){ this.fxs=await IN.lista((...a)=>this._fxm(...a),prog); this.cat.setOwn(this.fxs); return this.fxs; }
  _fxUse(k){ const v=IN.vaga(k), u=v&&this.live&&this.p?this.p.blocks.findIndex((b,m)=>{ const d=this.cat.dec(m,b.id); return d&&!d.none&&d.f===v.f&&d.i===v.i; }):-1; if(u>=0) throw Object.assign(new PedalError('inuse','o efeito desse lugar está no preset aberto'),{at:u}); }
  _fxRun(txt,f){ return this.job(null,async()=>{ if(!this.fx) throw new PedalError('nofx','esta pedaleira não aceita efeitos próprios. Instale o nosso firmware'); f.antes(); this.busy=txt; this.emit('state'); try{ return await f.faz((...a)=>this._fxm(...a)); } finally{ this.busy=''; this.emit('state'); } }); }
  /** Grava um efeito proprio (.fxlab) no lugar k. */
  fxInstall(k,bytes,prog=()=>{}){ return this._fxRun('gravando efeito',{antes:()=>this._fxUse(k),faz:async m=>{ const r=await IN.grava(m,k,bytes,crc32,(a,b)=>this.guard.permitEfeito(a,b),prog); await this._own(); return r; }}); }
  /** Tira o efeito proprio do lugar k: o de fabrica volta. */
  fxRemove(k){ return this._fxRun('tirando efeito',{antes:()=>this._fxUse(k),faz:async m=>{ this.guard.permitTirar(k); this.fxs=await IN.tira(m,k); this.cat.setOwn(this.fxs); return true; }}); }
  async _abAsk(cmd,value,ms=1000){ const w=this.expect((t,x)=>t===0x1003&&x.length===20?Uint8Array.from(x):undefined,this.o.abMs||ms); this._recs([{type:0x1003,value:Uint8Array.from(value)}],cmd); return w; }
  async _abGet(p){ const x=await this._abAsk(0x11,[1,0,0,0]); if(!x){ if(this.abOk===null) this.abOk=false; return null; } this.abOk=x[0]===1; if(!this.abOk) return null; this.abRun=!!x[11]; this._abWords(p,x); return x; }
  // Carga do processador (firmware 2.3): versao 3 da nossa mensagem. Um firmware mais velho responde com o estado do A/B, de 20 bytes.
  get abMax(){ return this.isLive&&!this.ldOk?32:95; }
  async _dspAsk(){ const w=this.expect((t,x)=>t!==0x1003?undefined:x.length===64&&x[0]===3?Uint8Array.from(x):x.length===20&&x[0]===1?false:undefined,this.o.abMs||600); this._recs([{type:0x1003,value:Uint8Array.from([3,0,0,0])}],0x11); const x=await w;
    if(!x){ if(this.ldOk===null&&x===false) this.ldOk=false; return null; } this.ldOk=true; const v=new DataView(x.buffer), total=v.getUint32(16,true)||1, on=k=>!!(this.p&&this.p.blocks[k].on);
    const off=v.getUint32(4,true), d={last:v.getUint32(8,true)/total,peak:v.getUint32(12,true)/total,block:[...Array(NB)].map((_,k)=>v.getUint32(20+4*k,true)/total),off,paused:[...Array(NB).keys()].filter(k=>off>>>k&1&&on(k))}; this.dsp=d; this.emit('dsp',d); return d; }
  /** Pergunta a carga, se nada mais importante estiver na fila. */
  dspPoll(){ if(!this.isLive||!this.ldOk||this.busy||this.sel||this.own||(this.run&&!this.med)||this.q.length) return; this._soft(this.job('dsp',async()=>{ if(this.isLive) await this._dspAsk(); })); }
  _abWords(p,x){ const v=new DataView(x.buffer); p.blocks[9].fl[13]=fin(v.getFloat32(12,true),0); p.blocks[8].fl[13]=fin(v.getFloat32(16,true),0); }
  /** Muda o estado inteiro (null = desligado). chain: nova ordem, se ela tambem mudou. */
  setAB(st,chain){ if(!this.p) return false; if(st&&(!abOk(st)||Math.abs(st.align)>this.abMax)) return false; if(chain&&!isPerm(chain)) return false; if(this.isLive&&!this.abOk) return false;
    if(chain&&chain.join()!==this.p.chain.join()) this.setChain(chain);
    abPut(this.p,st); this.dirty=true; this.emit('change'); if(!this.isLive) return true;
    this._soft(this.job('ab',async()=>{ const p=this.p, s=abGet(p); const x=await this._abAsk(0x12,s?[1,1,s.start,s.split,s.end,s.invert,s.align&255,s.blend,s.panA&255,s.panB&255,0,0]:[1,0,0,0,0,0,0,0,0,0,0,0]);
      if(this.q.some(j=>j.key==='ab')||p!==this.p) return; if(!x||x[10]){ const y=await this._abGet(p); this.emit('change'); throw new PedalError('ab',y?'a pedaleira recusou a mudança do A/B':'a pedaleira não respondeu ao A/B'); } this.abRun=!!x[11]; const a=JSON.stringify(abGet(p)); this._abWords(p,x); if(JSON.stringify(abGet(p))!==a) this.emit('change'); }));
    return true; }

  // ----- ajustes da pedaleira (APP_MIDI.md). Tudo volta com o valor que ficou valendo.
  /** Le tudo: {g:{id:valor}, eq:{id:valor}, fs:[[20]x3], styles:[20]} */
  // ----- cor da luz de cada chave (mensagem 0x1003 versao 5). So pergunta a um firmware que diz ter isto.
  get temLuz(){ return (this.fx||0)>=211; }
  /** op: 0 le, 1 troca as cores, 2 liga ou desliga a tela de palco, 4 liga ou desliga o tempo global (2.18). A resposta traz sempre tudo. */
  _painel(op,x){ return this.job(null,async()=>{ if(!this.temLuz) return null; for(let n=0;n<2;n++){ const tag=this._lzt=((this._lzt||0)%255)+1, w=this.expect((t,y)=>t===PN.TIPO?PN.resposta('lt',y,op,tag):undefined,this.o.abMs||1000); this._recs([{type:PN.TIPO,value:op===1?PN.trocar('lt',tag,x):op===2?PN.palco(tag,x):op===4?PN.tempo(tag,x):PN.ler(tag)}],0x11); const r=await w; if(!r) continue; if(r.st||!r.cor||(op===1&&r.cor.join()!==x.join())||(op===2&&r.palco!==!!x)||(op===4&&r.tempo!==!!x)) throw new PedalError('luz','a pedaleira recusou o ajuste'); this.palco=r.palco; this.tempoGlobal=this.temTempo?r.tempo:null; return this.luz=r.cor; } throw new PedalError('timeout','a pedaleira não respondeu a este ajuste'); }); }
  get temMedidor(){ return (this.fx||0)>=212; }
  /** Pergunta o volume de entrada e saida, se nada mais estiver na fila. med = as outras buscas esperam a vez dela em vez de desistir. */
  medPoll(){ if(!this.isLive||!this.temMedidor||this.busy||this.sel||this.own||this.run||this.q.length) return; this._soft(this.job('med',async()=>{ if(!this.isLive) return; this.med=true; try{ const tag=this._lzt=((this._lzt||0)%255)+1, w=this.expect((t,y)=>t===PN.TIPO?PN.pico(y,tag):undefined,this.o.abMs||400); this._recs([{type:PN.TIPO,value:PN.medir(tag)}],0x11); const m=await w; if(m) this.emit('pico',m); }finally{ this.med=false; } })); }
  lerLuz(){ return this._painel(0); }
  trocarLuz(cor){ return this._painel(1,cor); }
  async trocarPalco(liga){ return await this._painel(2,!!liga)?this.palco:null; }
  /** Firmware 2.18 da LT: tempo global (o BPM do tap vale em todos os presets). */
  get temTempo(){ return (this.fx||0)>=218; }
  async trocarTempo(liga){ if(!this.temTempo) return null; return await this._painel(4,!!liga)?this.tempoGlobal:null; }
  readGlobals(){ return this.job('glob',()=>this._globRead()); }
  async _globRead(){ this._need(); const o={g:{},eq:{},fs:[],styles:[]}, w=this.expect((t,x,dv)=>{ if(t===0x1007&&x.length===72){ for(const id in G.SET) o.g[id]=x[G.SET[id][2]]<<24>>24; }
        else if(t===0x1004&&x.length===124){ for(const id in G.EQ) o.eq[id]=fin(dv.getFloat32(4*id,true),0); } else if(t===0x0A&&x.length===20&&x[0]<20) o.styles[x[0]]=txt(x,4,16);
        else if(t===0x100E&&x.length===40&&x[0]<3){ o.fs[x[0]]=Array.from(x.subarray(20)); if(x[0]===2) return true; } },2500);
      this._send(U.buildSystemRead()); if(!await w||!o.fs[0]||!o.fs[1]||!('1' in o.g)||!('1' in o.eq)) throw new PedalError('timeout','a pedaleira não respondeu à leitura dos ajustes'); this.glob=o; this.emit('glob'); return o; }
  async _setGlobal(id,val){ if(!G.setOk(id,val)) throw new PedalError('arg','ajuste fora da faixa'); const ask=(cmd,v,ms)=>{ const w=this.expect((t,x,dv)=>t===T_CMD&&x.length>=4&&dv.getUint16(0,true)===id?dv.getInt16(2,true):undefined,ms); this._recs([{type:T_CMD,value:Uint8Array.from([id,0,v&255,v>>8&255])}],cmd); return w; };
    let r=await ask(0x12,val,500); if(r===null) r=await ask(0x11,0,1000);       // o liga/desliga do EQ nao responde quando o valor ja era esse: pergunta
    if(r===null) throw new PedalError('timeout','a pedaleira não confirmou o ajuste'); if(this.glob) this.glob.g[id]=r; await this.sleep(this.gap); this.emit('glob'); return r; }
  setGlobal(id,val){ id=+id; val=Math.round(+val); return this.job('g'+id,()=>this._setGlobal(id,val)); }
  async _setEq(id,val){ if(!G.eqOk(id,val)) throw new PedalError('arg','EQ fora da faixa'); const w=this.expect((t,x,dv)=>t===0x1005&&x.length>=8&&dv.getUint16(0,true)===id?dv.getFloat32(4,true):undefined,1200); this._recs([{type:0x1005,value:Uint8Array.from([id,0,0,0,...f32(val)])}]);
    const r=await w; if(r===null) throw new PedalError('timeout','a pedaleira não confirmou o EQ'); if(this.glob) this.glob.eq[id]=r; await this.sleep(this.gap); this.emit('glob'); return r; }
  setEq(id,val){ id=+id; val=+val; return this.job('eq'+id,()=>this._setEq(id,val)); }
  async _setFs(t,slot,fn){ if(!(t>=0&&t<=2)||!G.SLOTS.includes(slot)||!G.fnOk(G.slotKind(slot),fn,t)) throw new PedalError('arg','função não permitida nesta chave');
    const ask=(cmd,f)=>{ const w=this.expect((ty,x)=>ty===0x100F&&x.length>=4&&x[0]===t&&x[2]===slot?x[3]:undefined,1200); this._recs([{type:0x100F,value:Uint8Array.from([t,0,slot,f])}],cmd); return w; };
    await ask(0x12,fn); const r=await ask(0x11,0); if(r===null) throw new PedalError('timeout','a pedaleira não respondeu à releitura da chave'); if(this.glob) this.glob.fs[t][slot]=r; await this.sleep(this.gap); this.emit('glob'); if(r!==fn) throw new PedalError('verify','a pedaleira ficou com outra função nesta chave'); return r; }
  setFs(t,slot,fn){ return this.job('fs'+t+'.'+slot,()=>this._setFs(t,slot,fn)); }
  /** Blocos que o CTRL i liga e desliga (bits 0-10). Os bits 11-31 ficam como estavam. Le de volta. */
  setCtrlBlocks(i,m11){ const c=this.p&&this.p.ctrl[i]; if(!c) return false; this.setCtrl(i,c.b,((c.mask&~0x7FF)|(m11&0x7FF))>>>0); if(!this.isLive) return Promise.resolve(true);
    return this.job('cr'+i,async()=>{ const want=this.p.ctrl[i].mask>>>0, w=this.expect((t,x,dv)=>t===T_CTRL&&x.length>=8&&x[0]===i?dv.getUint32(4,true):undefined,1200); this._recs([H0,{type:T_CTRL,value:Uint8Array.from([i,0,0,0,0,0,0,0])}],0x11); const r=await w; if(r!==want) throw new PedalError('verify','a pedaleira não confirmou o CTRL '+(i+1)); return true; }); }
  /** Volta ajustes de uma copia. So valores da lista; chaves so as da LT. Devolve o que falhou. */
  restoreGlobals(o,prog){ return this.job(null,async()=>{ const L=[], bad=[]; for(const id in G.SET) if(o.g&&id in o.g) L.push(['Ajuste '+id,()=>this._setGlobal(+id,o.g[id]),o.g[id]]); for(const id in G.EQ) if(o.eq&&id in o.eq) L.push(['EQ '+id,()=>this._setEq(+id,o.eq[id]),o.eq[id]]);
      for(let t=0;t<3;t++) for(const s of G.SLOTS) if(o.fs&&o.fs[t]&&o.fs[t][s]!==undefined) L.push(['Chave '+t+'/'+s,()=>this._setFs(t,s,o.fs[t][s])]);
      let n=0; for(const [nm,fn,want] of L){ this._need(); try{ const r=await fn(); if(want!==undefined&&Math.abs(r-want)>1e-3) bad.push(nm); }catch(e){ if(e.code==='gone') throw e; bad.push(nm); } if(prog) prog(++n/L.length); } return {n:L.length,bad}; }); }

  // ----- troca de efeito / tipo (PROTOCOL.md secoes 3, 4 e 5)
  /** Troca o bloco k pelo modelo i da familia f (i == count : Vazio). Resolve {ok} ou {ok:false,why,msg}. o.allowSave: autoriza gravar o preset ativo (so o bloco CAB precisa). */
  swap(k,f,i,o={}){
    let want; try{ want=this.cat.enc(k,f,i); }catch(e){ return Promise.reject(e); }
    if(!this.p) return Promise.reject(new PedalError('nopreset','abra um preset primeiro'));
    if(!this.isLive){ const n=this._namClash(k,f,i); if(n!=null) return Promise.resolve(this._clash(n)); this._local(k,f,i,want); return Promise.resolve({ok:true}); }
    for(let j=this.q.length;j--;) if(this.q[j].key&&this.q[j].key.startsWith('p'+k+'.')) this.q.splice(j,1)[0].res();
    this.pend[k]={f,i}; const tag=this.pend[k]; this.emit('change');
    return this.job('m'+k,()=>this._swap(k,f,i,want,o)).finally(()=>{ if(this.pend[k]===tag){ delete this.pend[k]; this.emit('change'); } });
  }
  _local(k,f,i,id){ const b=this.p.blocks[k]; b.id=id; const d=this.cat.defaults(f,i), m=this.cat.model(f,i); if(m) for(const q of m.p) b.fl[q.s]=d[q.s]; this.dirty=true; this.emit('change'); }
  _namClash(k,f,i){ if(f!==NAM||i>=this.cat.count(NAM)||(this.namEmpty&&this.namEmpty(i))) return null; for(let j=0;j<NB;j++){ if(j===k) continue; const d=this.cat.dec(j,this.p.blocks[j].id); if(d&&d.f===NAM&&!d.none&&!(this.namEmpty&&this.namEmpty(d.i))) return j; } return null; }
  _clash(n){ return {ok:false,why:'nam2',at:n,msg:'Já existe um NAM no bloco '+MODS[n]+'. A pedaleira aceita só 1 NAM por preset.'}; }
  needsSave(k,f,i){ if(k!==CAB||!this.isLive) return false; const c=this.info(k).d; return !(c&&c.f===CAB&&f===CAB&&i<this.cat.count(CAB)); }
  async _model(k,id,ms){ const w=this.expect((t,x,dv)=>t===T_CONF&&x.length>=8&&x[0]===k&&dv.getUint32(4,true)===id?true:undefined,ms||this.confirmMs); this._send(effMsg(k,id)); return !!(await w); }
  async _swap(k,f,i,want,o){
    const p=this.p, g=this.gen, b=p.blocks[k], old=b.id>>>0; if(want===old) return {ok:true,same:true};
    const n=this._namClash(k,f,i); if(n!=null) return this._clash(n);
    if(this.needsSave(k,f,i)){ if(!o.allowSave) return {ok:false,why:'save',msg:'Esta troca grava o preset na pedaleira.'}; return this._swapSave(k,f,i,want); }
    this.busy='trocando'; this.own=true; this.emit('state'); let res;
    try{
      const cur=this.cat.dec(k,old), cnt=this.cat.count(f), keep=b.fl.slice(); let ok=true;
      if(!cur||(cur.f!==f&&cur.i===i)){ ok=await this._model(k,this.cat.enc(k,f,i===cnt?0:cnt)); }        // mesmo indice em outro tipo: passa antes por Vazio
      if(ok) ok=await this._model(k,want);
      if(g!==this.gen) throw new PedalError('gone','a pedaleira foi desconectada no meio da troca');
      let now=await this._read(p.pc);
      if(!ok&&now.blocks[k].id===want&&!(cur&&cur.f!==f&&cur.i===i)) ok=true;                               // aplicada, a confirmacao e que se perdeu
      if(ok&&now.blocks[k].id===want) res={ok:true};
      else{ await this._model(k,old,this.o.recMs||400); now=await this._read(p.pc);                        // recusa: o ID antigo de volta conserta o bloco
        const m=cur&&this.cat.model(cur.f,cur.i);
        if(m&&now.blocks[k].id===old) for(const q of m.p.slice().sort((x,y)=>(x.sy!==undefined)-(y.sy!==undefined))) if(Number.isFinite(keep[q.s])&&Math.abs(now.blocks[k].fl[q.s]-keep[q.s])>1e-4){ await this._param(k,q.s,keep[q.s]); now.blocks[k].fl[q.s]=keep[q.s]; }
        res=now.blocks[k].id===old?{ok:false,why:'mem',msg:'A pedaleira não confirmou o efeito. O bloco anterior foi restaurado. A causa não foi informada.'}
          :{ok:false,why:'lost',msg:'A pedaleira não confirmou a troca. A tela mostra o que ela tem agora.'}; }
      if(g!==this.gen) throw new PedalError('gone','a pedaleira foi desconectada no meio da troca');
      this._adopt(now); if(res.ok) this.dirty=true; return res;
    }finally{ this.own=false; this.busy=''; this.emit('state'); }
  }
  /** A tela passa a mostrar os blocos como a pedaleira os tem ; textos ainda nao salvos ficam. Mudancas feitas durante a leitura e ainda na fila tambem. */
  _adopt(n){ const p=this.p, q=new Set(this.q.map(j=>j.key)); n.name=p.name; n.author=p.author; n.note=p.note;
    n.blocks.forEach((b,k)=>{ if(q.has('b'+k)) b.on=p.blocks[k].on; if(b.id===p.blocks[k].id) for(let s=0;s<15;s++) if(q.has('p'+k+'.'+s)) b.fl[s]=p.blocks[k].fl[s]; });
    if(q.has('chain')) n.chain=p.chain; ['pvol','tempo','style'].forEach((x,s)=>{ if(q.has('s'+s)) n[x]=p[x]; }); if(q.has('s6')) n.pan=p.pan; ['send','ret','mode'].forEach((x,s)=>{ if(q.has('s'+(s+3))) n.fx[x]=p.fx[x]; });
    n.exp.forEach((_,i)=>{ if(q.has('e'+i)) n.exp[i]=p.exp[i]; }); n.quick.forEach((_,i)=>{ if(q.has('q'+i)) n.quick[i]=p.quick[i]; }); n.ctrl.forEach((_,i)=>{ if(q.has('c'+i)) n.ctrl[i]=p.ctrl[i]; });
    this.p=n; this.emit('change'); }
  async _swapSave(k,f,i,want){
    const p=this.p, before=buildData(p,this.cat), stored=await this._origOf(p.pc), keep=this.scn&&this.scn.have?this.scn:null, cenas=async()=>{ if(keep){ await this._scCarry(keep); await this._scRefresh(); await this._scStore(()=>this._store()); } this.undo[p.pc]=stored; }; this._antes(p.pc,stored);
    const t=parseData(before); t.blocks[k].id=want; const d=this.cat.defaults(f,i), m=this.cat.model(f,i); if(m) for(const q of m.p) t.blocks[k].fl[q.s]=d[q.s];
    const r=await this._write(p.pc,buildData(t,this.cat)); if(r.ok){ this._adoptAll(r.now); this.dirty=false; await cenas(); return {ok:true,saved:true}; }
    const back=await this._write(p.pc,before); this._adoptAll(back.now); this.dirty=false; await cenas();
    return {ok:false,why:'mem',saved:true,msg:'Não coube na memória da pedaleira. O preset voltou ao que era antes da troca.'};
  }
  _adoptAll(n){ this.p=n; this.live=true; this.emit('change'); }
  /** Grava 1176 bytes no slot pc (que fica ativo) e confere: gravado == enviado, e os 11 blocos carregados. */
  async _write(pc,data){
    this._need(); const L=this.link, g=this.gen; this.busy='gravando'; this.own=true; this.sel=true; this.emit('state');
    try{
      const d=Uint8Array.from(data), v=new DataView(d.buffer); for(const o of [6,0x0C,0x68]) v.setUint16(o,pc,true);
      if(!this.live||this.p.pc!==pc) await this._go(pc);
      this.live=false;
      const out=new Uint8Array(1184); out.set([0,0,4,0,1,0,pc,0,1,0,4,0,pc,0,pc,0]); out.set(d.subarray(8),16);
      const w=this.expect((t,x)=>t===T_WACK?true:undefined,4000), fr=frames(0x12,out);
      for(let i=0;i<fr.length;i++){ if(g!==this.gen) throw new PedalError('gone','a pedaleira foi desconectada durante a gravação'); this._send(fr[i]); this.emit('prog',(i+1)/fr.length); if(i<fr.length-1) await this.sleep(L.chunkDelay); }
      const ack=await w; if(g!==this.gen) throw new PedalError('gone','a pedaleira foi desconectada durante a gravação'); await this.sleep(this.o.selMs===undefined?250:this.o.selMs);
      const st=await L.readStoredPatch(pc,{}); let diff=0; for(let i=8;i<RD;i++) if(st[i]!==d[i]&&!skip(i)) diff++;
      if(diff) throw new PedalError('verify','a pedaleira gravou algo diferente do enviado ('+diff+' bytes)'+(ack?'':', sem confirmar')); 
      const now=await this._read(pc), want=parseData(d), bad=[]; want.blocks.forEach((b,k)=>{ if(this.cat.dec(k,b.id)?this._cid(k,b.id)!==now.blocks[k].id:false) bad.push(k); });
      this.orig={pc,data:st}; return {ok:!bad.length,bad,now,ack:!!ack};
    }finally{ this.own=false; this.sel=false; this.busy=''; this.emit('state'); }
  }
  _cid(k,id){ const d=this.cat.dec(k,id); return this.cat.enc(k,d.f,d.i); }
  /** Salva o preset da tela no slot pc. Resolve {ok, bad:[blocos que nao couberam]}. */
  async _saveError(e,g,keep){
    if(g!==this.gen||!this.link||e.code==='gone') throw e;
    if(this.live){ if(keep){ this.p=keep; this.dirty=true; } throw e; }
    this.orig=null;
    try{
      const p=await this._load(null);
      if(!p||!this.isLive) throw Error('conexão perdida');
    }catch(read){
      throw new PedalError('verify',e.message+'. Não foi possível reler: '+read.message+'. Reconecte antes de editar.');
    }
    throw new PedalError(e.code||'verify',e.message+'. Gravação não confirmada. A tela mostra a releitura da pedaleira.');
  }
  save(pc,o={}){ return this.job(null,async()=>{ this._need(); if(!(Number.isInteger(pc)&&pc>=0&&pc<256)) throw new PedalError('arg','slot inválido'); if(!o.data&&this.isLive&&pc===this.p.pc&&this.scn&&this.scn.have) return this._scStore(()=>this._store()); const src=o.data?clean(o.data):buildData(this.p,this.cat); parseData(src); const keep=this.p, g=this.gen;
      let r; try{ this._antes(pc,await this._origOf(pc)); r=await this._write(pc,src); }catch(e){ return this._saveError(e,g,!o.data&&keep); } if(!o.quiet||this.p){ this._adoptAll(r.now); this.dirty=false; } return r; }); }
}
// ------------------------------------------------------------- cenas (docs/CENAS_LT.md): mensagem 0x1003 versao 2
SC.mixin(Pedal,PedalError); LP.mixin(Pedal,PedalError);
// reorganizar presets (engine/ordem.js): o que so a LT sabe
Object.assign(Pedal.prototype,{
  _ordPreflight(p,pc){ const u=unknowns(p,this.cat);
    if(p.badChain) throw new PedalError('file','o preset em '+U.pcToSlotName(pc)+' tem uma ordem de cadeia inválida; nada foi reorganizado');
    if(u.length) throw new PedalError('unknown','o preset em '+U.pcToSlotName(pc)+' tem efeito que este programa não conhece no bloco '+u.map(k=>MODS[k]).join(', ')+'; nada foi reorganizado'); },
  _ordCenasOk(){ return !!(this.scn&&!this.scn.no); },
  _ordAntes(pc,data){ this._antes(pc,data); }
});
OR.mixin(Pedal,PedalError,{parseData,slot:pc=>U.pcToSlotName(pc),SC});
const stOf=p=>{ const u=new Uint8Array(SC.SZ), v=new DataView(u.buffer); let on=0; p.blocks.forEach((b,k)=>{ for(let j=0;j<15;j++) v.setFloat32(60*k+4*j,fin(b.fl[j],0),true); if(b.on) on|=1<<k; }); v.setUint32(660,on,true); return u; };
const ehCena=f=>f>=27&&f<=30||f>=47&&f<=50, FSL=[0,2,4,6,1,3,5,7];
const FIRM='Para usar as cenas por aqui, instale na GP-200LT o nosso firmware (botão “Firmware”).';
Object.assign(Pedal.prototype,{
  /** Resposta: [2,op,resultado,pagina das chaves,ha banco,modo,presenca,ativa(255=Base),pendente,na fila,base valida,quantas cenas o firmware aceita (0 = 4), 664 bytes no op 5]. false = firmware sem cenas. */
  async _sc(cmd,op,arg=0){ /* o firmware 2.1 responde na versao 1: so vale como 'sem cenas' se repetir */ let x; for(let n=0;n<3;n++){ x=await this._scMsg(cmd,op,arg); if(x!==false) break; await this.sleep(60); } return x; },
  async _scMsg(cmd,op,arg){ const w=this.expect((t,x)=>t!==0x1003?undefined:x.length===20&&x[0]===1?false:(x.length===12||x.length===676)&&x[0]===2&&x[1]===op?Uint8Array.from(x):undefined,this.o.abMs||1200); this._recs([{type:0x1003,value:Uint8Array.from([2,op,arg,0])}],cmd); return w; },
  async _scSt(){ const x=await this._sc(0x11,0); if(!x) throw new PedalError('timeout','a pedaleira não respondeu à leitura das cenas'); return x; },
  async _scWait(ok,w){ const t0=Date.now(); for(;;){ const x=await this._scSt(); if(!x[8]&&!x[9]&&ok(x)) return x; if(Date.now()-t0>4000) throw new PedalError('cena',w); await this.sleep(25); } },
  async _scDo(op,arg,ok,w){ for(let n=0;;n++){ const x=await this._sc(0x12,op,arg); if(!x) throw new PedalError('timeout',w); if(!x[2]) break; if(x[2]!==2||n>40) throw new PedalError('cena',w); await this.sleep(50); } return this._scWait(ok,w); },
  async _scRead(){ if(this.abOk===false||this.scFw===false) return {no:FIRM}; const x=await this._sc(0x11,0); if(x===false){ this.scFw=false; return {no:FIRM}; } if(!x) throw new PedalError('timeout','a pedaleira não respondeu'); this.scFw=true;
    const max=x[11]===8?8:4, n=x[6]===255?8:4, o={max,lim:true,have:!!x[4]&&x[6]!==0,act:x[4]&&x[6]&&x[7]<n?x[7]:-1,tpl:x[3],st:[],masks:null,keys:this.p?this.p.blocks.map(b=>b.id>>>0):[]}; if(!o.have) return o;
    const get=async a=>{ const y=await this._sc(0x11,5,a); if(!y||y.length!==676||y[2]) throw new PedalError('timeout','a pedaleira não entregou a cena'); return y.slice(12); }; const h=await get(5); o.masks=[...Array(NB)].map((_,k)=>h[8+2*k]|h[9+2*k]<<8); for(let i=0;i<n;i++) o.st.push(await get(i<4?i:i+2));
    o.base=o.act<0&&this.p?stOf(this.p):x[10]?await get(4):this.orig?stOf(parseData(this.orig.data)):o.st[0]; return o; },
  async _scNow(){ if(!this.scFw) return null; const x=await this._scSt(); return x[8]||x[9]?null:{have:!!x[4]&&x[6]!==0,act:x[4]&&x[6]&&x[7]<8?x[7]:-1,n:x[6]===255?8:4}; },
  async _scLive(){ const p=await this._read(null); if(this.abOk) await this._abGet(p); return p; },
  _scRecall(i){ return this._scDo(2,i,x=>x[7]===i,'a pedaleira não abriu a cena '+SC.NM[i]); },
  _scBase(){ return this._scDo(4,0,x=>x[7]===255,'a pedaleira não voltou para a Base'); },
  _scCapture(i){ return this._scDo(3,i,x=>x[7]===i&&!!(x[6]>>i&1),'a pedaleira não guardou a cena '+SC.NM[i]); },
  async _scCreate(n=4){ const x=await this._scSt(); if(n>4&&x[11]!==8) throw new PedalError('cena','para ter 8 cenas, instale na GP-200LT o firmware 2.11 ou mais novo (botão “Firmware”)'); let foot=x[3]===3; if(!foot&&x[4]&&x[3]===2){ const g=this.glob||await this._globRead(); foot=[...Array(8).keys()].some(s=>g.fs[2]&&ehCena(g.fs[2][s])); } if(!foot) await this._scDo(1,0,x=>x[4]&&x[3]===3,'a pedaleira não entrou no modo de cenas'); for(let i=x[4]&&x[6]===15?4:0;i<n;i++) await this._scCapture(i); await this._scBase(); },
  /** Refaz as cenas guardadas em o sobre o preset gravado que esta aberto. Bloco com outro modelo recebe os valores da Base. */
  async _scCarry(o){ if(!(await this._scSt())[4]) await this._scDo(1,0,x=>x[4],'a pedaleira não entrou no modo de cenas'); const base=await this._read(null); let now=base; const own=this.own; this.own=true;
    try{ for(let i=0;i<o.st.length;i++){ for(let k=0;k<NB;k++){ const b=now.blocks[k], m=this.info(k).m, eq=b.id>>>0===o.keys[k], val=s=>eq?SC.val(o.st[i],k,s):base.blocks[k].fl[s]; if(m) for(const q of m.p.slice().sort((x,y)=>(x.sy!==undefined)-(y.sy!==undefined))) if(q.s<13&&Math.abs(b.fl[q.s]-val(q.s))>1e-6) await this._param(k,q.s,val(q.s)); if(!this._scFollow(k)&&b.on!==SC.isOn(o.st[i],k)){ this._send(U.buildBypassMsg(k,SC.isOn(o.st[i],k))); await this.sleep(this.gap); } } await this._scCapture(i); now=await this._read(null); } await this._scBase(); this._adopt(await this._scLive()); }finally{ this.own=own; } },
  _scFollow(k){ const d=this.info(k).d; return !!d&&d.f===10&&this.p.exp.some(e=>e.mod===k); },
  async _scPre(){ const s=this.scn; this._scOld=s.mexeu||this.p.blocks.some((b,k)=>b.id>>>0!==s.keys[k])?{st:s.st,keys:s.keys}:null; },
  async _scPost(){ const o=this._scOld; this._scOld=null; if(!o) return false; await this._scCarry(o); return true; },
  /** Gravacao que mantem as cenas: a pedaleira grava o que esta tocando. So a partir da Base. */
  async _store(){ const p=this.p, pc=p.pc; this.busy='gravando'; const own=this.own; this.own=true; this.emit('state'); try{ const x=await this._scSt(); if(x[7]<8) throw new PedalError('cena','uma cena está aberta; nada foi gravado'); const now=await this._read(null); if(now.pc!==pc) throw new PedalError('sel','a pedaleira mudou de preset; nada foi gravado'); for(const s of [13,14]) p.blocks[10].fl[s]=now.blocks[10].fl[s]; /* palavras do firmware: ele as preenche um instante depois de abrir o preset */ this._antes(pc,await this._origOf(pc));
      const T=(t,n,s)=>{ const v=new Uint8Array(4+n); v[0]=pc; for(let i=0;i<n&&i<s.length;i++) v[4+i]=s.charCodeAt(i); this._recs([H0,{type:t,value:v}]); }; for(const [t,n,s] of [[7,16,p.name||'Preset'],[9,16,p.author||''],[11,40,p.note||'']]){ T(t,n,s); await this.sleep(this.gap); }
      const v=new Uint8Array(20); v[0]=pc; for(let i=0;i<16;i++) v[4+i]=(p.name||'Preset').charCodeAt(i)||0; this._recs([{type:0x2003,value:v}]); const want=buildData(p,this.cat); let st, df;
      for(let n=0;n<8;n++){ await this.sleep(this.o.selMs===undefined?250:this.o.selMs); st=await this.link.readStoredPatch(pc,{}); df=0; for(let i=8;i<RD;i++) if(st[i]!==want[i]&&!skip(i)) df++; if(!df) break; } if(df) throw new PedalError('verify','a pedaleira gravou algo diferente do que está tocando ('+df+' bytes). Confira o preset');
      this.orig={pc,data:st}; this.dirty=false; this.emit('change'); return {ok:true,bad:[],now:p}; }finally{ this.own=own; this.busy=''; this.emit('state'); } },

  _store0(){ return this._store(); },

  // ----- chaves do pe: A, B, C, D ao pisar nas chaves 1 a 4 = modo Cenas da propria pedaleira; outro arranjo usa a pagina Usuario. Com 8 cenas da para escolher tambem o que faz segurar a chave
  async scFoot(){ const g=await this.readGlobals(); return this.job(null,async()=>{ if(!this.scFw) return null; const x=await this._scSt(), oito=x[11]===8, F=g.fs[2], S=oito?FSL:FSL.slice(0,4), any=FSL.some(s=>ehCena(F[s])), C=n=>[...Array(n).keys()].map(i=>[i<4?27+i:43+i,'Cena '+SC.NM[i]]), R=[[11,'Preset +'],[12,'Preset −'],[9,'Banco +'],[10,'Banco −'],[8,'TAP (tempo)'],[7,'Afinador']], op=[[0,'Nada'],...C(oito?8:4),...R], os=op.filter(o=>o[0]!==8);
    return {map:x[3]===3?S.map((s,i)=>i<4?27+i:0):S.map((s,i)=>x[3]===2||any?F[s]:i<4?27+i:0),names:S.map((s,i)=>i<4?'Chave '+(i+1)+(oito?': pisar':''):'Chave '+(i-3)+': segurar'),opts:op,optsAt:i=>i<4?op:os,mode:x[3]===3||(x[3]===2&&any),note:'Pisar de novo na chave da cena aberta volta para a Base.'+(oito?' Para ter as 8 no pé: A a D ao pisar e E a H ao segurar.':'')+' Um arranjo diferente de A, B, C, D muda a página “Usuário” das chaves (Ajustes gerais → Chaves).'}; }); },
  scSetFoot(o){ return this.job(null,async()=>{ const pad=o.map.every((f,i)=>f===(i<4?27+i:0)); if(!o.mode) await this._setGlobal(0x18,0); else if(pad) await this._scDo(1,0,x=>x[3]===3,'a pedaleira não entrou no modo de cenas'); else{ for(let i=0;i<o.map.length;i++) if(!this.glob||this.glob.fs[2][FSL[i]]!==o.map[i]) await this._setFs(2,FSL[i],o.map[i]); await this._setGlobal(0x18,2); } if(this.glob&&o.mode&&pad) this.glob.g[0x18]=3; await this._scRefresh(); return true; }); }
});
// ------------------------------------------------------------- A/B: palavras gravadas no preset e contas da cadeia
const _f=new Float32Array(1), _u=new Uint32Array(_f.buffer), toU=x=>{ _f[0]=x; return _u[0]; }, toF=u=>{ _u[0]=u>>>0; return _f[0]; };
const abOk=s=>[s.start,s.split,s.end,s.invert,s.align,s.blend,s.panA,s.panB].every(Number.isInteger)&&s.start>=0&&s.start<=s.split&&s.split<=s.end&&s.end<=NB&&(s.invert===0||s.invert===1)&&Math.abs(s.align)<=95&&s.blend>=0&&s.blend<=200&&Math.abs(s.panA)<=100&&Math.abs(s.panB)<=100;
/** null = serie. */
function abGet(p){ const a=toU(fin(p.blocks[9].fl[13],0)), b=toU(fin(p.blocks[8].fl[13],0)); if((a>>>20!==0x4A5&&a>>>20!==0x4A6)||b>>>24!==0x46) return null;
  const s={start:a>>>8&15,split:a>>>12&15,end:a>>>16&15,invert:a>>>7&1,align:a>>>20===0x4A5?(a&127)-32:-(a&127),blend:b>>>16&255,panA:(b&255)-100,panB:(b>>>8&255)-100}; return abOk(s)&&(a>>>20===0x4A5||s.align< -32)?s:null; }
function abPut(p,s){ p.blocks[9].fl[13]=s?toF((s.align< -32?0x4A600000|-s.align:0x4A500000|(s.align+32))|s.end<<16|s.split<<12|s.start<<8|s.invert<<7):0; p.blocks[8].fl[13]=s?toF(0x46000000|s.blend<<16|(s.panB+100)<<8|(s.panA+100)):0; }
/** Quatro trechos: antes, A, B, depois. */
const abLanes=(p,s)=>s?[p.chain.slice(0,s.start),p.chain.slice(s.start,s.split),p.chain.slice(s.split,s.end),p.chain.slice(s.end)]:[p.chain.slice()];
/** Poe o bloco k no trecho g (0 antes, 1 A, 2 B, 3 depois), na posicao at do trecho. Devolve {chain,st}. */
function abMove(p,s,k,g,at){ const L=abLanes(p,s).map(l=>l.filter(x=>x!==k)); L[g].splice(at===undefined?L[g].length:clamp(at,0,L[g].length),0,k); const a=L[0].length, b=a+L[1].length, c=b+L[2].length; return {chain:L.flat(),st:Object.assign({},s,{start:a,split:b,end:c})}; }
/** Primeiro uso: A vai do AMP ate o CAB, B vazio e mistura so no A, para o som nao mudar ao ligar. */
function abStart(p){ const a=p.chain.indexOf(3), c=p.chain.indexOf(CAB), e=(c>a?c:a)+1; return {start:a,split:e,end:e,invert:0,align:0,blend:0,panA:0,panB:0}; }
const abNam=(p,l,cat)=>l.some(k=>{ const d=cat.dec(k,p.blocks[k].id); return p.blocks[k].on&&d&&!d.none&&d.f===NAM; });
/** Atraso que alinha A e B, em amostras, pelo atraso medio de cada tipo (medido no firmware: NAM 82, AMP 7, DST 8, CAB 5). */
function abAlign(p,s,cat,chain){ const LAG={2:8,3:7,[CAB]:5,[NAM]:82}, L=abLanes(chain?{chain}:p,s), t=l=>l.reduce((n,k)=>{ const d=cat.dec(k,p.blocks[k].id); return n+(p.blocks[k].on&&d&&!d.none?LAG[d.f]||0:0); },0); return clamp(t(L[2])-t(L[1]),-95,95); }
/** So um dos caminhos tem NAM: sem alinhar, a soma fica oca. */
const abUneven=(p,s,cat,chain)=>{ const L=abLanes(chain?{chain}:p,s); return abNam(p,L[1],cat)!==abNam(p,L[2],cat); };
/** Ganhos na juncao. */
const abGain=s=>{ const t=s.blend/200, q=t*t*(3-2*t); return [Math.sqrt(1-q),Math.sqrt(q)]; };
/** Avisos do protocolo. g: ajustes globais lidos, ou null. */
function abWarn(p,s,cat,g,max=95){ const W=[]; if(!s) return W; const L=abLanes(p,s), sig=l=>JSON.stringify(l.filter(k=>{ const d=cat.dec(k,p.blocks[k].id); return p.blocks[k].on&&d&&!d.none; }).map(k=>{ const d=cat.dec(k,p.blocks[k].id), m=cat.model(d.f,d.i); return [d.f,d.i,m?m.p.map(q=>+fin(p.blocks[k].fl[q.s],0).toFixed(3)):0]; }));
  if(sig(L[1])===sig(L[2])&&s.blend>0&&s.blend<200) W.push(s.invert?(s.blend===100&&!s.align&&s.panA===s.panB?'A e B estão iguais e B está invertido: os dois se cancelam e o som some.':'A e B estão iguais e B está invertido: um anula parte do outro e o som fica fraco.'):'A e B estão iguais: na metade da mistura o som fica 3 dB mais alto.');
  if(abUneven(p,s,cat)&&s.blend>0&&s.blend<200){ const w=abAlign(p,s,cat); if(max<95) W.push('Só um caminho tem NAM. Ele atrasa o som mais do que este firmware consegue compensar, e a soma fica oca. O firmware 2.3 resolve isso. Sem ele, abra o Pan A e o Pan B para lados opostos.'); else if(Math.abs(s.align-w)>12&&s.panA===s.panB) W.push('Só um caminho tem NAM, que atrasa o som. Clique em Alinhar para juntar os dois; sem isso a soma fica oca.');
    W.push('Um NAM costuma sair bem mais baixo que um AMP. Se um esconder o outro, suba o Volume do NAM, abaixe o do AMP ou mude a Mistura.'); }
  if(p.chain.indexOf(10)<s.end) W.push('O bloco VOL está antes da junção. Coloque-o depois dela para controlar o som todo.');
  if(g&&!!g.g[3]!==!!g.g[4]) W.push('“Sem CAB” está ligado em uma saída só: na outra, o CAB age depois da cadeia inteira, sobre a mistura.');
  return W; }
// bytes de preenchimento, e o numero do parametro de EXP/Quick (a pedaleira o troca por 14 quando o bloco vira Vazio por falta de memoria)
const skip=i=>i>=0x438&&((i-0x438)%12===6||(i-0x438)%12===7)||(i>=0x390&&i<0x420&&(i-0x390)%16===7)||(i>=0x420&&i<0x438&&(i-0x420)%8===7)||(i>=0x390&&i<0x420&&(i-0x390)%16===6)||(i>=0x420&&i<0x438&&(i-0x420)%8===6)||i===0x11||i===0x15||i===0x17||i===0x19||i===0x1B||i===0x77||i===0x12;
/** Copia sem NaN/infinito e sem estilo fora de 0..19 (ha presets de fabrica com lixo em posicoes que nenhum modelo usa). */
function clean(x){ const d=Uint8Array.from(x), v=new DataView(d.buffer); for(let k=0;k<NB;k++) for(let i=0;i<15;i++){ const o=B0+BS*k+12+4*i; if(!Number.isFinite(v.getFloat32(o,true))) v.setUint32(o,0,true); }
  for(let i=0;i<9;i++) for(const q of [8,12]) if(!Number.isFinite(v.getFloat32(0x390+16*i+q,true))) v.setUint32(0x390+16*i+q,0,true); if(v.getUint16(0x14,true)>19) v.setUint16(0x14,0,true); return d; }
function frames(cmd,p){ const fr=[]; for(let off=0;off<p.length;off+=183){ const c=Math.min(183,p.length-off), f=new Uint8Array(14+2*c); f[0]=0xF0; f.set(U.NUX_ID,1); f[8]=cmd; f[9]=p.length&127; f[10]=p.length>>7; f[11]=off&127; f[12]=off>>7; for(let i=0;i<c;i++){ f[13+2*i]=p[off+i]>>4; f[14+2*i]=p[off+i]&15; } f[f.length-1]=0xF7; fr.push(f); } return fr; }
function effMsg(k,id){ const n=[]; for(let i=0;i<4;i++){ const b=(id>>>(8*i))&255; n.push(b>>4,b&15); }
  return Uint8Array.from([0xF0,0x21,0x25,0x7E,0x47,0x50,0x2D,0x32,0x12,0x14,0,0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,0,0,0,1,6,0,0,0,8,0,0,0,k&15,0,0,7,6,0,2,...n,0xF7]); }
return {G,abAlign,abUneven,abGet,abPut,abOk,abLanes,abMove,abStart,abGain,abWarn,inputLT,clean,unknowns,DIVS,eff,MODS,NB,CAB,NAM,RD,PR,Catalog,Pedal,PedalError,parseData,buildData,fromPrst,toPrst,prstSum,ascii,legal,isPerm,frames,effMsg,clamp,findLT};
});
