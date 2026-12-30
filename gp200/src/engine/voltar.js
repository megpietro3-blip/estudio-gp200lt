/* voltar.js - desfazer e refazer qualquer mudanca do preset aberto, e voltar ao que esta gravado. Sem DOM. Igual nos dois programas.
   Guarda copias do estado da tela e, na volta, manda para a pedaleira so o que e diferente. Nada e gravado. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.VOLTAR=f(); })(typeof self!=='undefined'?self:this,function(){
'use strict';
const NUM=['pvol','tempo','style','pan'], FX=['send','ret','mode'], TX=['name','author','note'], MAX=60, NAM=11, cp=o=>o==null?null:JSON.parse(JSON.stringify(o)), J=JSON.stringify;
return function(ped,o={}){
  const ms=o.ms===undefined?450:o.ms, S={at:null,tras:[],frente:[],own:false,t:0,ini:null,base:null};
  const onde=()=>ped.scn&&ped.scn.have?ped.scn.act:-1, temAB=()=>!ped.isLive||!!ped.abOk;
  /** Copia do que esta na tela. */
  function foto(){ const p=ped.p; if(!p) return null; return {pc:p.pc,cena:onde(),b:p.blocks.map((b,k)=>{ const {d,m}=ped.info(k), v={}; if(m) for(const q of m.p) v[q.s]=b.fl[q.s]; return {id:b.id>>>0,f:d?d.f:-1,i:d?d.i:-1,on:!!b.on,v}; }),
    chain:p.chain.slice(),p1:p.fx.p1,p2:p.fx.p2,n:Object.fromEntries([...NUM.map(k=>[k,p[k]]),...FX.map(k=>[k,p.fx[k]])]),ab:cp(ped.ab()),exp:cp(p.exp),quick:cp(p.quick),ctrl:cp(p.ctrl),t:Object.fromEntries(TX.map(k=>[k,p[k]]))}; }
  const igual=(a,b)=>{ const c=x=>J({...x,b:x.b.map((y,k)=>({...y,v:Object.fromEntries(Object.entries(y.v).filter(([s])=>!x.exp.some(e=>e.mod===k&&e.par===+s)))}))}); return c(a)===c(b); };
  const avisa=()=>{ if(o.mudou) o.mudou(); };
  function zera(){ clearTimeout(S.t); S.t=0; S.at=foto(); S.tras=[]; S.frente=[]; S.ini=ped.link; S.base=S.at; avisa(); }
  /** Junta as mudancas seguidas (girar um knob) num passo so. */
  function olha(){ clearTimeout(S.t); S.t=0; if(S.own) return; const n=foto(); if(!n||!S.at||S.ini!==ped.link||n.pc!==S.at.pc||n.cena!==S.at.cena) return zera(); if(igual(n,S.at)){ S.at=n; return; } S.tras.push(S.at); if(S.tras.length>MAX) S.tras.shift(); S.frente=[]; S.at=n; avisa(); }
  function viu(){ if(S.own) return; if(!ped.p){ if(S.at) zera(); return; } if(!S.at||S.ini!==ped.link||ped.p.pc!==S.at.pc||onde()!==S.at.cena) return zera(); clearTimeout(S.t); S.t=setTimeout(function vai(){ if(ped.busy||ped.sel||ped.own||ped.run||ped.q.length||Object.keys(ped.pend||{}).length) S.t=setTimeout(vai,120); else olha(); },ms); }
  const fim=()=>ped.job(null,async()=>{});
  /** Leva a pedaleira e a tela ate a copia x. Devolve os blocos que nao voltaram. */
  async function leva(x){ const ruim=[], pc=x.pc, mesmo=()=>{ if(!ped.p||ped.p.pc!==pc||onde()!==x.cena) throw Error('o preset ou a cena mudou no meio'); };
    if(!x.ab&&ped.ab()&&temAB()){ ped.setAB(null); await fim(); }
    let L=x.b.map((_,k)=>k).filter(k=>x.b[k].id!==ped.p.blocks[k].id>>>0&&x.b[k].f>=0), leve=k=>{ const m=ped.cat.model(x.b[k].f,x.b[k].i), a=ped.info(k).d; return m?(a&&a.f===NAM&&x.b[k].f!==NAM?1:2):0; };
    L.sort((a,b)=>leve(a)-leve(b));                                              // primeiro o que libera memoria e o lugar do NAM
    for(let volta=0;volta<2&&L.length;volta++){ const R=[]; for(const k of L){ mesmo(); const c=x.b[k], op={}; if(ped.needsSave&&ped.needsSave(k,c.f,c.i)){ if(!o.podeGravar||!await o.podeGravar(k)){ ruim.push(k); continue; } mesmo(); op.allowSave=true; } const r=await ped.swap(k,c.f,c.i,op); if(!r||!r.ok) R.push(k); } L=R; }
    ruim.push(...L); mesmo();
    x.b.forEach((c,k)=>{ const b=ped.p.blocks[k]; if(b.id>>>0!==c.id) return; const m=ped.info(k).m; if(m) for(const q of m.p.slice().sort((a,z)=>(a.sy!==undefined)-(z.sy!==undefined))) if(c.v[q.s]!==undefined&&b.fl[q.s]!==c.v[q.s]) ped.setParam(k,q.s,c.v[q.s],true); if(!!b.on!==c.on) ped.setBypass(k,c.on); });
    const p=ped.p; for(const k of NUM) if(p[k]!==x.n[k]) ped.setNum(k,x.n[k]); for(const k of FX) if(p.fx[k]!==x.n[k]) ped.setNum(k,x.n[k]);
    if(p.chain.join()!==x.chain.join()||p.fx.p1!==x.p1||p.fx.p2!==x.p2) ped.setChain(x.chain,x.p1,x.p2);
    if(x.ab&&temAB()&&J(ped.ab())!==J(x.ab)) ped.setAB(cp(x.ab),x.chain);
    await fim(); mesmo(); const q=ped.p;
    x.exp.forEach((e,i)=>{ if(J(e)!==J(q.exp[i])) ped.setExp(i,e.mod,e.par,e.min,e.max); }); x.quick.forEach((e,i)=>{ if(J(e)!==J(q.quick[i])) ped.setQuick(i,e.mod,e.par); }); x.ctrl.forEach((e,i)=>{ if(J(e)!==J(q.ctrl[i])) ped.setCtrl(i,e.b,e.mask); });
    for(const k of TX) if(q[k]!==x.t[k]) ped.setText(k,x.t[k]); await fim(); return ruim; }
  /** A pedaleira pode devolver, atrasado, o valor antigo de um knob: espera a tela bater com a copia antes de voltar a contar mudancas. */
  async function assenta(x,ruim){ if(!ped.isLive||ruim.length) return; for(let i=0,seg=0;i<20&&seg<2;i++){ const n=foto(); if(!n||n.pc!==x.pc) return; seg=J(n)===J(x)?seg+1:0; await new Promise(r=>setTimeout(r,25)); } }
  async function passo(volta){ if(ped.isLive&&ped.scn&&ped.scn.have&&ped.scPoll&&!S.own){ await ped.idle(); await ped.scPoll(); } olha(); const de=volta?S.tras:S.frente, para=volta?S.frente:S.tras; if(S.own||!de.length||!ped.p) return null; const x=de[de.length-1]; S.own=true; avisa(); const antes=S.at; let ruim;
    try{ ruim=await leva(x); de.pop(); para.push(antes); await assenta(x,ruim); }finally{ S.own=false; const n=foto(); if(!n||n.pc!==x.pc||n.cena!==x.cena) zera(); else S.at=n; avisa(); } return {ok:!ruim.length,ruim}; }
  /** Reabre o preset como esta gravado na pedaleira. Tambem da para desfazer, menos quando ele tem cenas (elas voltam junto). */
  async function gravado(){ olha(); if(S.own) return null; if(!ped.p) return null; const antes=S.at, cenas=!!(ped.scn&&ped.scn.have); if(!ped.isLive){ if(!S.tras.length) return null; const x=S.base; S.own=true; avisa(); let ruim; try{ ruim=await leva(x); }finally{ S.own=false; } S.tras=[...S.tras,antes]; S.frente=[]; S.at=foto(); avisa(); return {ok:!ruim.length,ruim}; }
    S.own=true; avisa(); try{ await ped.select(antes.pc); if(ped.p.blocks.some((b,k)=>b.id>>>0!==antes.b[k].id)) await ped.select(antes.pc); /* a pedaleira liga EXP e knobs pelos modelos que estavam abertos: com os certos ja no lugar, a segunda vez sai exata */ }finally{ S.own=false; } const n=foto(); if(cenas||!n||n.pc!==antes.pc||n.cena!==antes.cena) zera(); else{ if(J(n)!==J(antes)) S.tras.push(antes); S.frente=[]; S.at=n; avisa(); } return {ok:true,ruim:[]}; }
  /** Varias mudancas feitas por fn (limpar o patch inteiro) viram um passo so de desfazer. */
  async function lote(fn){ olha(); if(S.own||!ped.p) return null; const antes=S.at; S.own=true; avisa();
    try{ return await fn(); }finally{ S.own=false; const n=foto(); if(!n||!antes||n.pc!==antes.pc||n.cena!==antes.cena) zera(); else{ if(!igual(n,antes)){ S.tras.push(antes); if(S.tras.length>MAX) S.tras.shift(); S.frente=[]; } S.at=n; } avisa(); } }
  for(const e of ['change','param','set','ab','cena']) ped.on(e,viu);
  return {desfaz:()=>passo(true),refaz:()=>passo(false),gravado,olha,zera,foto,lote,get pode(){ return S.tras.length>0; },get podeRefazer(){ return S.frente.length>0; },get ocupado(){ return S.own; },S}; };
});
