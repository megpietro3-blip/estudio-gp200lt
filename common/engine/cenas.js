/* cenas.js - cenas do preset, igual para a GP-200 e a GP-200LT.
   mixin(): regras (o que se edita dentro de uma cena fica nela; a Base e gravada antes de sair dela). Cada core.js diz como falar com a sua pedaleira:
     _scRead() -> {n,max,have,act,masks,ids,base,st:[estado]} ou {no:texto}   _scNow() -> {act,have,n:quantas (opcional)}   _scLive() -> preset que esta tocando
     _scRecall(i)  _scBase()  _scCapture(i)  _scCreate(n)  _scPre()/_scPost() em volta da gravacao
     _scCarry({st,keys}) refaz as cenas em um preset recem gravado   _store0() grava o que esta tocando, sem cuidar de cenas
     _scFollow(k) (opcional): o liga/desliga do bloco k segue o pedal de expressao
     _scDiff(p) (opcional): o som lido e diferente do da tela?
   Estado = 664 bytes: palavra j do bloco m em 4*(15m+j); em 660, um bit por bloco ligado.
   ui(): a faixa CENAS da tela e a janela com a tabela. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.GPCENAS=f(); })(typeof self!=='undefined'?self:this,function(){
'use strict';
const SZ=664, LIM=380, NM=['A','B','C','D','E','F','G','H'];
const dv=u=>new DataView(u.buffer,u.byteOffset,u.byteLength), val=(st,k,s)=>dv(st).getFloat32(4*(15*k+s),true), isOn=(st,k)=>!!(dv(st).getUint32(660,true)>>>k&1);
/** Bytes que as cenas ocupam no preset (a pedaleira so guarda ate LIM). */
function size(masks,base,st,x=18){ if(!masks||!st.length) return 0; const L=[]; masks.forEach((m,k)=>{ for(let j=0;j<15;j++) if(m>>>j&1) L.push(4*(15*k+j)); }); let n=74+(st.length>4?x*(st.length-4):0);
  st.forEach((x,i)=>{ const a=dv(x), b=dv(i?st[0]:base); for(let p=0;p<L.length;){ const from=p; while(p<L.length&&p-from<255&&a.getUint32(L[p],true)===b.getUint32(L[p],true)) p++; if(p>from){ n+=2; continue; } const v=a.getFloat32(L[p++],true); n+=Number.isInteger(v)&&!Object.is(v,-0)&&v>=0&&v<=200?1:5; } }); return n; }
const LOCK='Os modelos, a ordem e a cadeia A/B valem para todas as cenas: clique em Base para mudar. Para usar outro amp, caixa ou efeito só em uma cena, abra “Escolher pedais e knobs” e clique em “+ outro modelo”.';

function mixin(Pedal,PedalError){ const D=Pedal.prototype, wrap=(n,f)=>{ const o=D[n]; D[n]=function(...a){ return f.call(this,(...b)=>o.apply(this,b),...a); }; };
  // "nao salvo" separado: o que mudou na Base (_bd) e o que mudou nas cenas (_sd)
  Object.defineProperty(D,'dirty',{configurable:true,get(){ return !!(this._bd||this._sd); },set(v){ if(!v) this._bd=this._sd=this._sceneEdited=false; else if(this.inScene) this._sd=this._sceneEdited=true; else this._bd=true; }});
  Object.defineProperty(D,'inScene',{configurable:true,get(){ return !!(this.scn&&this.scn.have&&this.scn.act>=0); }});
  Object.defineProperty(D,'baseDirty',{configurable:true,get(){ return !!this._bd; }});
  // salvar em outro slot leva as cenas junto
  wrap('save',async function(f,pc,o={}){ const s=this.scn; if(!s||!s.have||o.data||!this.isLive||pc===this.p.pc) return f(pc,o); let keep; await this.job(null,async()=>{ clearTimeout(this._ct); await this._scFlush(); if(this.scSize()>LIM&&(s.lim||s.st.length<=4)) throw new PedalError('cheio','as cenas têm diferenças demais para caber no preset. Deixe mais knobs iguais à Base. Nada foi gravado'); if(this.inScene) await this._scTo(-1); keep=this.scn; });
    const r=await f(pc,o); if(!r||!r.ok) return r; const u=this.undo[pc]; await this.job(null,async()=>{ this._scBusy=true; this.busy='cena'; this.emit('state'); try{ await this._scCarry(keep); }finally{ this._scBusy=false; this.busy=''; this.emit('state'); } await this._scRefresh(); await this._scStore(()=>this._store0()); }); this.undo[pc]=u; return r; });
  for(const n of ['setParam','setBypass']) wrap(n,function(f,...a){ if(this._scBusy) return false; if(n==='setBypass'&&this.inScene&&this._scFollow&&this._scFollow(a[0])){ this.emit('warn','Este VOL segue o pedal de expressão e fica igual em todas as cenas. Ligue ou desligue na Base.'); this.emit('change'); return false; } const r=f(...a); if(r!==false) this._scTouch(); return r; });
  for(const n of ['setChain','setAB']) wrap(n,function(f,...a){ if(this._scBusy) return false; if(this.isLive&&this.inScene){ this.emit('warn',LOCK); return false; } return f(...a); });
  wrap('swap',function(f,...a){ return this.isLive&&(this.inScene||this._scBusy)?Promise.resolve({ok:false,why:'cena',msg:LOCK}):f(...a); });
  wrap('detach',function(f){ clearTimeout(this._ct); this.scn=null; f(); });
  wrap('_load',async function(f,...a){ const p=await f(...a); if(p) await this._scRefresh(); return p; });
  wrap('_write',async function(f,...a){ clearTimeout(this._ct); this.scn=null; const r=await f(...a); await this._scRefresh(); return r; });
  if(D.poll) wrap('poll',async function(f){ await this.scPoll(); if(!this.scn||!this.scn.have) return f(); });
  // mudancas vindas da pedaleira: pode ser uma cena chamada no pe. Quem decide e scPoll, comparando a cena ativa.
  wrap('_rec',function(f,t,x){ const s=this.scn; if(!s||!s.have||(t!==5&&t!==0x15)) return f(t,x); const b=this._bd, d=this._sd; f(t,x); if(this._bd!==b||this._sd!==d){ this._bd=b; this._sd=d; if(!this.own){ this._ev=true; clearTimeout(this._pt); this._pt=setTimeout(()=>this.scPoll(),this.o.extMs===undefined?250:this.o.extMs); } } });
  Object.assign(D,{
    async _scRefresh(){ let s=null; try{ s=await this._scRead(); }catch(e){ if(e.code==='gone') throw e; s={no:'Não consegui ler as cenas: '+e.message}; } this.scn=s; this._ev=false; this.emit('cena'); return s; },
    scRead(){ return this.job('scr',async()=>{ this._need(); await this._scFlush(); return this._scRefresh(); }); },
    _scTouch(){ if(!this.isLive||!this.inScene) return; this.scn.cap=true; clearTimeout(this._ct); this._ct=setTimeout(()=>{ if(!this.isLive||!this.inScene) return; if(this.q.some(j=>/^[pb]\d/.test(j.key||''))) return this._scTouch(); this.scn.cap=true; this._soft(this.job(null,()=>this._scFlush())); },this.o.capMs===undefined?350:this.o.capMs); this.emit('cena'); },
    /** Guarda na cena ativa o que esta tocando (na memoria da pedaleira; so Salvar grava). */
    async _scFlush(){ const s=this.scn; if(!s||!s.cap||!this.inScene) return; s.cap=false; const i=s.act, z=await this._scNow();
      // trocaram a cena no pe antes de guardar: o que toca agora e de outra cena. Guardar aqui apagaria a cena i.
      if(!z||!z.have||z.act!==i){ if(!z) throw new PedalError('cena','não consegui conferir a cena aberta. A última mudança não foi guardada na cena '+NM[i]); if(!z.have){ await this._scRefresh(); return; } const d=this._sd, b=this._bd; await this._scTo(z.act); this._sd=d; this._bd=b; this.emit('warn','A cena foi trocada no pé para '+(z.act<0?'a Base':'a '+NM[z.act])+' e a última mudança não entrou. Faça de novo na cena que você quer.'); this.emit('change'); return; }
      await this._scCapture(i); const n=await this._scRead(); if(n.no||!n.have) throw new PedalError('cena','a pedaleira não confirmou a mudança na cena '+NM[i]); this.scn=n; this._sd=true; this.emit('cena'); },
    async _scTo(i){ const s=this.scn; this._scBusy=true; this.own=true; this.busy='cena'; this.emit('state'); try{ await (i<0?this._scBase():this._scRecall(i)); const p=await this._scLive(); s.act=i; this._adopt(p); this._ev=false; }finally{ this._scBusy=false; this.own=false; this.busy=''; this.emit('state'); this.emit('cena'); } },
    /** Abre a cena i (-1 = Base). */
    scGo(i){ return this.job(null,async()=>{ this._need(); const s=this.scn; if(!s||!s.have) throw new PedalError('cena','este preset não tem cenas'); if(!(Number.isInteger(i)&&i>=-1&&i<s.st.length)) throw new PedalError('arg','cena inválida'); if(i===s.act) return;
      if(s.act<0&&this._bd) throw new PedalError('base','a Base tem mudanças que ainda não foram gravadas'); clearTimeout(this._ct); await this._scFlush(); await this._scTo(i); }); },
    /** Cria as cenas (4, ou 8 onde ha), todas iguais a Base. */
    scCreate(n=4){ return this.job(null,async()=>{ this._need(); const s=this.scn; if(!s||s.no) throw new PedalError('cena',(s&&s.no)||'cenas indisponíveis'); if(this._bd) throw new PedalError('base','a Base tem mudanças que ainda não foram gravadas'); if(s.have&&s.st.length>=n) return s; clearTimeout(this._ct); await this._scFlush(); if(s.act>=0) await this._scTo(-1);
      this.busy='cena'; this._scBusy=true; this.own=true; this.emit('state'); try{ await this._scCreate(n); }finally{ this.busy=''; this._scBusy=false; this.own=false; this.emit('state'); }
      const r=await this._scRefresh(); if(r.no||!r.have||r.st.length<n) throw new PedalError('cena','a pedaleira não criou as cenas'); if(r.act>=0) await this._scTo(-1); this._sd=true; this.emit('cena'); return this.scn; }); },
    /** Poe cenas vindas de um arquivo no preset aberto e grava. o = {st:[estado],keys:[codigo de cada bloco]}. */
    scPoe(o){ return this.job(null,async()=>{ this._need(); const s=this.scn; if(!s||s.no) throw new PedalError('cena',(s&&s.no)||'cenas indisponíveis'); if(!this.isLive||this._bd) throw new PedalError('base','o preset aberto tem mudanças que ainda não foram gravadas'); const n=s.max||4, u=this.undo[this.p.pc]; clearTimeout(this._ct); this._scBusy=true; this.busy='cena'; this.emit('state'); try{ await this._scCarry({st:o.st.slice(0,n>4&&o.st.length>4?8:4),keys:o.keys}); }finally{ this._scBusy=false; this.busy=''; this.emit('state'); } await this._scRefresh(); await this._scStore(()=>this._store0()); this.undo[this.p.pc]=u; }); },
    scSize(){ const s=this.scn; return s&&s.have?size(s.masks,s.base,s.st,s.lim?2:18):0; },
    /** Gravacao que mantem as cenas: volta para a Base, grava, confere e reabre a cena. st = gravacao simples do core. */
    async _scStore(st){ clearTimeout(this._ct); await this._scFlush(); const s0=this.scn, back=s0.act; if(back<0&&s0.have){ const z=await this._scNow(); if(z&&z.act>=0) throw new PedalError('cena','a cena foi trocada no pé. Volte para a Base e salve de novo. Nada foi gravado'); } const n=this.scSize(); if(n>LIM&&(s0.lim||s0.st.length<=4)) throw new PedalError('cheio','as cenas têm diferenças demais para caber no preset ('+n+' de '+LIM+'). Deixe mais knobs iguais à Base. Nada foi gravado');
      if(back>=0) await this._scTo(-1); const pc=this.p.pc; let r; try{ await this._scPre(); r=await st(); const u=this.undo[pc]; if(await this._scPost()) r=await st(); this.undo[pc]=u; const s=await this._scRefresh(); if(s.no||!s.have) throw new PedalError('verify','o preset foi gravado, mas a pedaleira não manteve as cenas'); if(s.act>=0) await this._scTo(-1); this.dirty=false; }
      finally{ if(back>=0&&this.link&&this.scn&&this.scn.have&&back<this.scn.st.length){ const b=this._bd, d=this._sd; await this._scTo(back); this._bd=b; this._sd=d; } } this.emit('change'); return r; },
    /** De tempos em tempos: a cena mudou no pe? */
    scPoll(){ if(!this.isLive||(this.run&&!this.med)||this.q.length||this.busy||!this.scn||this.scn.no||this.scn.cap) return Promise.resolve(); return this.job('scp',async()=>{ const s=this.scn, p=this.p; if(!s||s.no||s.cap||!this.isLive) return; const n=await this._scNow(); if(!n||s!==this.scn||p!==this.p||s.cap) return;
      if(s.have&&!n.have&&this._bd) return; /* trocar um modelo pode apagar o banco da memoria: ao salvar ele e refeito */
      if(n.have!==s.have||(s.have&&n.n&&n.n!==s.st.length)) return this._scRefresh(); if(!s.have) return;
      if(n.act!==s.act){ const b=this._bd, d=this._sd, q=await this._scLive(); if(q.pc!==p.pc) return this._load(); this.scn.act=n.act; this._adopt(q); this._bd=b; this._sd=d; this._ev=false; this.emit('cena'); this.emit('change'); }
      else if(this._scDiff&&!this._ev){ const q=await this._scLive(); if(this.q.length||s.cap||s!==this.scn||q.pc!==p.pc||!this._scDiff(q)) return; if((await this._scNow()).act!==s.act) return; this._adopt(q); this.dirty=true; this._scTouch(); this.emit('change'); }
      else if(this._ev){ this._ev=false; this.dirty=true; this._scTouch(); this.emit('change'); } }).then(()=>{ this._scAlert=false; return true; },e=>{
        if(this.isLive&&e.code!=='gone'&&!this._scAlert){
          this._scAlert=true;
          this.emit('warn','Não consegui atualizar a cena. Confira a conexão MIDI. '+e.message);
        }
        return false;
      }); }
  });
}

/** Marcas de segundo modelo ('slot#bloco:modelo|...') depois de reorganizar presets:
    mapa = {slot antigo: slot novo}; quem nao esta no mapa fica onde estava. */
function remapeiaMarcas(marcas,mapa){
  return (marcas||[]).map(m=>{ const i=typeof m==='string'?m.indexOf('#'):-1; if(i<0) return m;
    const pc=m.slice(0,i); return (mapa&&pc in mapa?mapa[pc]:pc)+m.slice(i); });
}

// ------------------------------------------------------------- tela
/** c = {ped,cat,C,MODS,TL,$,ls,esc,dlg,ask,toast,fail,free,label,vals,save,change,modelsOf,perto(j,k) poe o bloco j logo depois do k} */
function ui(c){ const {ped,cat,C,MODS,$,esc,dlg,ask,toast,fail,free,label,vals}=c, box=$('cenas'); let open=null, busy=false;
  const fol=k=>!!(ped._scFollow&&ped._scFollow(k)); // liga/desliga que a pedaleira nao guarda por cena
  const cur=i=>{ const s=ped.scn; if(!s||!s.have) return null; if(i===s.act) return {on:k=>!!ped.p.blocks[k].on,v:(k,x)=>ped.p.blocks[k].fl[x]}; const st=i<0?s.base:s.st[i]; return st&&{on:k=>isOn(fol(k)?s.base:st,k),v:(k,x)=>val(st,k,x)}; };
  const parms=k=>{ const m=ped.info(k).m; return m?m.p:[]; }, near=(a,b)=>Math.abs(a-b)<1e-3;
  /** Quantos pedais e knobs a cena i muda em relacao a Base. */
  const diff=i=>{ const a=cur(i), b=cur(-1); let on=0, kn=0; if(a&&b) for(let k=0;k<11;k++){ if(a.on(k)!==b.on(k)) on++; for(const q of parms(k)) if(!near(a.v(k,q.s),b.v(k,q.s))) kn++; } return [on,kn]; };
  const pl=(n,a,b)=>n+' '+(n===1?a:b), says=i=>{ const [a,b]=diff(i); return a||b?[a?pl(a,'pedal liga ou desliga','pedais ligam ou desligam'):'',b?pl(b,'knob muda','knobs mudam'):''].filter(Boolean).join(' e '):'igual à Base'; };
  /** Base com mudancas sem gravar antes de abrir uma cena: gravar e seguir, descartar (a pedaleira volta ao preset gravado) e seguir, ou cancelar e ficar como esta. */
  async function based(){ if(ped.inScene?!ped._sceneEdited:!ped.baseDirty) return true; const pc=ped.p.pc, act=ped.scn&&ped.scn.act, gen=ped.gen;
    const r=await dlg({small:true,title:'Mudanças sem gravar',html:(ped.inScene?'<p>A cena '+NM[act]+' tem alterações. Descartar recarrega o preset inteiro e perde todas as alterações não gravadas.</p>':'<p>A Base do preset '+esc(c.slot(pc))+' “'+esc(ped.p.name)+'” tem mudanças que ainda não foram gravadas. Para abrir as cenas, escolha o que fazer com elas.</p><p class="mut"><b>Cancelar</b> deixa tudo como está, sem perder nada.</p>'),buttons:[['Cancelar',false],['Descartar e continuar','fora'],['Gravar e continuar',true,'pri']]});
    if(!r||!ped.isLive||ped.p.pc!==pc||gen!==ped.gen||(ped.scn&&ped.scn.act)!==act) return false;
    if(r==='fora'){ clearTimeout(ped._ct); await ped.select(pc); }
    else if(!await c.save(pc)) return false;
    return ped.isLive&&ped.p.pc===pc&&gen===ped.gen&&!ped.dirty; }
  const guard=async f=>{ if(busy) return false; busy=true; try{ return await f(); }catch(e){ fail(e); return false; }finally{ busy=false; draw(); } };
  const go=async i=>{ if(!ped.scn||!ped.scn.have) return false; if(i===ped.scn.act) return true; if(!free()) return false; const w=open, k=w&&w.k; const ok=await based(); if(k!=null&&!open) reopen=k; if(!ok) return false; await ped.scGo(i); return true; }; let reopen=null;
  const create=n=>guard(async()=>{ if(!free()||!await based()) return; await ped.scCreate(n); toast('Cenas criadas, todas iguais à Base. Abra uma e mude o que quiser.'); });
  function draw(){ const s=ped.scn, on=ped.isLive; box.classList.toggle('hidden',!ped.p); if(!ped.p) return; let h='<b>CENAS</b><button data-a="help" title="Como funciona">?</button>';
    if(!on) h+='<span class="tip">Conecte a pedaleira para usar as cenas.</span>'; else if(!s) h+='<span class="tip">Lendo as cenas…</span>'; else if(s.no) h+='<span class="tip">'+esc(s.no)+'</span>';
    else if(!s.have) h+='<button data-a="new" class="pri">Criar cenas neste preset</button><span class="tip">Um preset com vários sons: cada cena liga, desliga e gira o que você escolher.</span>';
    else{ h+='<span class="sc">'+[-1,...s.st.keys()].map(i=>'<button data-i="'+i+'" class="'+(i===s.act?'on':'')+'" title="'+(i<0?'O som normal do preset':'Cena '+NM[i]+': '+says(i))+'">'+(i<0?'Base':NM[i])+'</button>').join('')+'</span>'+(s.st.length<s.max?'<button data-a="more" title="Cria mais quatro cenas">+4</button>':'')+
      '<span class="tip">'+(s.act<0?'Você está na Base. Clique em uma cena para montar o som dela.':'Cena '+NM[s.act]+': '+says(s.act)+'. O que você mudar aqui fica nesta cena.')+'</span><button data-a="tab" class="pri">Escolher pedais e knobs</button>'; }
    if(on&&s&&!s.no) h+='<button data-a="fs">Chaves do pé</button>'; if(box._h!==h){ box._h=h; HTMLUI.montar(box, h); } box.querySelectorAll('button').forEach(b=>{ b.disabled=b.dataset.a!=='help'&&(busy||!!ped.busy); }); if(open) open.draw(); }
  box.onclick=e=>{ const b=e.target.closest('button'); if(!b||b.disabled) return; const a=b.dataset.a; if(b.dataset.i!=null) return void guard(()=>go(+b.dataset.i)); if(a==='new') create(4); else if(a==='more') create(8); else if(a==='tab') table(); else if(a==='fs') foot(); else help(); };
  function help(){ return dlg({small:true,title:'Cenas',html:'<p>As cenas são vários sons dentro do mesmo preset. Na troca, a pedaleira só liga, desliga e gira o que você escolheu.</p><ol><li>Monte o som normal: ele é a <b>Base</b>.</li><li>Clique em <b>Criar cenas neste preset</b>.</li><li>Clique em <b>A</b> e ligue, desligue ou gire o que quiser na tela. Isso fica só na cena A. Repita nas outras.</li><li>Em <b>Chaves do pé</b>, escolha qual chave chama cada cena.</li><li>Clique em <b>Salvar</b>. Sem isso as cenas se perdem ao trocar de preset.</li></ol><p><b>Outro amp, caixa ou efeito em uma cena:</b> em “Escolher pedais e knobs”, selecione o bloco e clique em <b>+ outro modelo</b>. O segundo modelo usa um bloco livre do preset e cada cena escolhe qual dos dois toca. Só existe nos blocos em que você adicionar.</p><p>A ordem e a cadeia A/B são as mesmas em todas as cenas: mude-as na Base. Espere um instante entre uma cena e outra ao trocar com o pé.</p><p class="mut">Volume, tempo e nome do preset também valem para todas.</p>',buttons:[['Entendi',true,'pri']]}); }

  // ---- modelos que dividem uma posicao: blocos vizinhos, e em cada cena so um deles liga. A pedaleira nao sabe disso; o programa lembra pelo codigo dos modelos.
  // Marca = 'slot#bloco:modelo|bloco:modelo'. So vale naquele slot e so com aqueles modelos naqueles blocos.
  const LS='dupla', sig=G=>G.map(k=>k+':'+(ped.p.blocks[k].id>>>0)).join('|'), marcas=()=>{ const v=c.ls.get(LS,[]); return Array.isArray(v)?v.filter(x=>typeof x==='string'&&x.includes('#')):[]; }, poeM=v=>c.ls.set(LS,[...new Set(v)].slice(-400));
  const daqui=pc=>marcas().filter(m=>m.startsWith(pc+'#')).map(m=>m.slice(String(pc).length+1)), blocos=m=>m.split('|').map(x=>+x.split(':')[0]);
  /** Apaga deste slot as marcas que usam algum destes blocos. */
  const limpa=K=>{ const pc=ped.p.pc+'#'; poeM(marcas().filter(m=>!(m.startsWith(pc)&&blocos(m.slice(pc.length)).some(k=>K.includes(k))))); }, marca=K=>poeM(marcas().concat(ped.p.pc+'#'+sig(K)));
  const vazio=k=>ped.info(k).none, todas=()=>[-1,...ped.scn.st.keys()], nome=k=>{ const d=ped.info(k).d; return d&&!d.none?label(d.f,d.i):'Vazio'; }, tipo=k=>{ const d=ped.info(k).d; return d?d.f:k; };
  /** Grupos validos no preset aberto: [[bloco, bloco...]], na ordem da cadeia. */
  function grupos(){ const s=ped.scn, p=ped.p; if(!s||!s.have||!p||!ped.isLive) return []; const G=[], uso=new Set();
    for(const m of daqui(p.pc).sort((a,b)=>b.split('|').length-a.split('|').length)){ const K=blocos(m); if(K.length<2||new Set(K).size<K.length||K.some(k=>!(k>=0&&k<11)||uso.has(k))||sig(K)!==m||K.some(vazio)) continue; if(todas().some(i=>{ const e=cur(i); return !e||K.filter(k=>e.on(k)).length>1; })) continue; K.forEach(k=>uso.add(k)); G.push(K.sort((a,b)=>p.chain.indexOf(a)-p.chain.indexOf(b))); }
    return G; }
  const solta=G=>limpa(G);
  /** A pessoa trocou o modelo do bloco k: se ele dividia a posicao, continua dividindo. */
  function trocou(k,velho){ if(!ped.p||!ped.isLive) return; const de=k+':'+(velho>>>0), pa=k+':'+(ped.p.blocks[k].id>>>0); if(de===pa||vazio(k)) return; const N=daqui(ped.p.pc).filter(m=>m.split('|').includes(de)&&m.split('|').every(x=>x===de||+x.split(':')[1]===ped.p.blocks[+x.split(':')[0]].id>>>0)).map(m=>ped.p.pc+'#'+m.split('|').map(x=>x===de?pa:x).join('|')); if(N.length) poeM(marcas().concat(N)); }
  /** O preset do slot a foi gravado tambem no slot b. */
  const copiou=(a,b)=>{ if(a===b) return; const M=daqui(a); poeM(marcas().filter(m=>!m.startsWith(b+'#')).concat(M.map(m=>b+'#'+m))); };
  /** Os presets mudaram de slot (reorganizar a lista): as marcas acompanham, todas de uma vez. */
  const remapeia=mapa=>poeM(remapeiaMarcas(marcas(),mapa));
  /** Liga ou desliga o bloco no som aberto. Se ele divide a posicao, desliga antes os outros. */
  function liga(k,v){ if(v){ const G=grupos().find(g=>g.includes(k)); if(G) for(const y of G) if(y!==k&&ped.p.blocks[y].on) ped.setBypass(y,false); } return ped.setBypass(k,v); }
  /** Muda o liga/desliga de um bloco nas cenas guardadas; vai para a pedaleira ao gravar. */
  const bit=(st,k,v)=>{ const d=dv(st), m=1<<k, x=d.getUint32(660,true); d.setUint32(660,(v?x|m:x&~m)>>>0,true); };
  /** Blocos que podem receber o segundo modelo: os vazios primeiro, depois os que nao tocam em cena nenhuma. */
  const preso=j=>[...ped.p.exp,...ped.p.quick].some(e=>e.mod===j)||(ped.p.ctrl||[]).some(c=>c.mask>>>j&1); // expressao, acesso rapido ou CTRL ligado a este bloco
  const livres=K=>{ const L=[...Array(10).keys()].filter(j=>!K.includes(j)&&!grupos().some(g=>g.includes(j))), pos=j=>(ped.needsSave&&ped.needsSave(j,3,0)?1:0)+(preso(j)?2:0); return [...L.filter(vazio).sort((a,b)=>pos(a)-pos(b)),...L.filter(j=>!vazio(j)&&!fol(j)&&todas().every(i=>!cur(i).on(j))).sort((a,b)=>pos(a)-pos(b))]; };
  async function junta(k){ if(busy||!free()) return; const s=ped.scn, K=grupos().find(g=>g.includes(k))||[k], pc=ped.p.pc, L=livres(K); if(vazio(k)) return toast('Este bloco está vazio. Escolha um modelo para ele primeiro, na Base.',true); if(!L.length) return void dlg({small:true,title:'Falta um bloco livre',html:'<p>O segundo modelo precisa de um bloco que não esteja em uso. Na Base, deixe um bloco em “Vazio”, ou desligue um pedal em todas as cenas, e tente de novo.</p>',buttons:[['Entendi',true,'pri']]});
    const nam=x=>[...Array(11).keys()].some(j=>j!==x&&tipo(j)===11&&!vazio(j)); let f=tipo(k); if(f===11) f=3; const fams=j=>[...Array(12).keys()].filter(x=>x!==10&&!(x===11&&nam(j))).sort((a,b)=>(b===f)-(a===f)||a-b); const lab=j=>MODS[j]+(vazio(j)?' (vazio)':' ('+nome(j)+', desligado em tudo: ele sai'+(preso(j)?', com os controles ligados a ele':'')+')');
    const ops=(j,x)=>c.modelsOf(j,x).filter(o=>!o.nul).map(o=>'<option value="'+o.i+'">'+esc(o.t)+'</option>').join('');
    const v=await dlg({small:true,title:'Outro modelo no lugar de '+nome(k),html:'<p>Cada cena vai escolher qual dos dois toca. Os dois nunca tocam juntos, e o que fica desligado não gasta processador.</p><div class="row"><label>Tipo</label><select id="dp-f">'+'</select></div><div class="row"><label>Modelo</label><select id="dp-i"></select></div><div class="row"><label>Usar o bloco</label><select id="dp-j">'+L.map(j=>'<option value="'+j+'">'+esc(lab(j))+'</option>').join('')+'</select></div><p class="mut">O bloco vai para o lado do '+esc(nome(k))+', e o preset '+esc(c.slot(pc))+' é gravado com a mudança. Para voltar atrás, use “Tirar este modelo”.</p>',buttons:[['Cancelar',null],['Adicionar e gravar',1,'pri']],
      open:b=>{ const q=x=>b.querySelector(x), enche=()=>{ HTMLUI.montar(q('#dp-i'), ops(+q('#dp-j').value,+q('#dp-f').value)); }, tipos=()=>{ const v=q('#dp-f').value; HTMLUI.montar(q('#dp-f'), fams(+q('#dp-j').value).map(x=>'<option value="'+x+'">'+(c.TL[MODS[x]]||MODS[x])+'</option>').join('')); if(v) q('#dp-f').value=v; if(!q('#dp-f').value) q('#dp-f').selectedIndex=0; enche(); }; q('#dp-f').onchange=enche; q('#dp-j').onchange=tipos; tipos(); },collect:b=>({f:+b.querySelector('#dp-f').value,i:+b.querySelector('#dp-i').value,j:+b.querySelector('#dp-j').value})});
    if(!v||!ped.isLive||ped.p.pc!==pc||ped.scn!==s&&!(ped.scn&&ped.scn.have)) return void table(k);
    const ok=await guard(async()=>{ if(ped.scn.act>=0&&!await go(-1)) return false; if(c.perto(v.j,K[K.length-1])===false) return false; const r=await c.change(v.j,v.f,v.i); if(!r||!r.ok||!ped.scn||!ped.scn.have||vazio(v.j)) return false; const u=r.saved&&ped.undo[pc]; ped.setBypass(v.j,false); for(const st of ped.scn.st) bit(st,v.j,false); ped.scn.mexeu=true; limpa([...K,v.j]); marca([...K,v.j]); const g=await c.save(pc); if(u) ped.undo[pc]=u; return g&&!vazio(v.j); });
    if(ok) toast(nome(v.j)+' adicionado. Em cada cena, clique no número do modelo que deve tocar.'); if(ped.scn&&ped.scn.have) table(ok?v.j:k); }
  /** Tira o modelo k do grupo e esvazia o bloco. Onde ele tocava, passa a tocar o primeiro dos outros. */
  async function tira(k,G){ if(busy||!free()) return; const pc=ped.p.pc, o=G.find(x=>x!==k); if(!await ask('Tirar '+nome(k),'<p>O bloco '+MODS[k]+' fica vazio e o preset é gravado. Onde '+esc(nome(k))+' tocava, passa a tocar '+esc(nome(o))+'.</p>','Tirar e gravar')) return void table(k); if(!ped.isLive||ped.p.pc!==pc) return;
    await guard(async()=>{ if(ped.scn.act>=0&&!await go(-1)) return; const on=!!ped.p.blocks[k].on, R=G.filter(x=>x!==k), r=await c.change(k,k,cat.count(k)); if(!r||!r.ok||!ped.scn||!ped.scn.have) return; if(on){ ped.setBypass(o,true); ped.setBypass(k,false); } for(const st of ped.scn.st) if(isOn(st,k)){ bit(st,k,false); bit(st,o,true); } ped.scn.mexeu=true; const u=r.saved&&ped.undo[pc]; limpa(G); if(R.length>1) marca(R); await c.save(pc); if(u) ped.undo[pc]=u; }); if(ped.scn&&ped.scn.have) table(o); }

  // ---- janela: pedais x cenas, e os knobs do pedal escolhido
  function table(k0){ let k=k0!=null?k0:c.sel(); const heads=s=>[-1,...s.st.keys()], me={k}; const v=dlg({title:'Cenas: pedais e knobs',html:'<div id="sct"></div>',foco:'[data-go].on',buttons:[['Fechar',null],['Salvar no preset','save','pri']],collect:()=>{ guard(()=>c.save(ped.p.pc)); return false; },open:bd=>{ const el=bd.querySelector('#sct');
      const volta=()=>{ if(reopen!=null&&!open){ const r=reopen; reopen=null; table(r); } }, edit=(i,f)=>guard(async()=>{ if(await ped.scPoll()===false) return; if(!await go(i)) return; f(); }).then(volta);
      me.draw=()=>{ const s=ped.scn; if(!s||!s.have||!ped.p){ HTMLUI.montar(el, '<p>Este preset não tem cenas.</p>'); return; } if(me.ty) return; const H=heads(s), top=el.parentNode.scrollTop, nm=k=>{ const d=ped.info(k).d; return d?label(d.f,d.i):'?'; };
        const th=H.map(i=>'<th><button data-go="'+i+'" class="'+(i===s.act?'on':'')+'" title="Ouvir">'+(i<0?'Base':NM[i])+'</button></th>').join(''), B=cur(-1), n=ped.scSize();
        const P=parms(k).map(q=>C.eff(q,ped.p.blocks[k].fl)), GR=grupos(), MG=GR.find(g=>g.includes(k));
        const ae=document.activeElement, fo=el.contains(ae)&&['on','um','k','go','eq','p'].find(n=>ae.dataset[n]!=null), fs=fo&&'[data-'+fo+'="'+ae.dataset[fo]+'"]';
        HTMLUI.montar(el, '<div class="two"><div><h4>Quais pedais ficam ligados</h4><table class="sc1"><tr><th></th>'+th+'</tr>'+ped.p.chain.map(x=>{ const g=GR.find(g=>g.includes(x)); if(g) return g[0]!==x?'':'<tr class="dup '+(g.includes(k)?'me':'')+'"><td>'+g.map((y,n)=>'<button data-k="'+y+'" class="'+(y===k?'on':'')+'" title="Ver os knobs"><b>'+(n+1)+'</b> '+MODS[y]+' <i>'+esc(nm(y))+'</i></button>').join('')+'</td>'+H.map(i=>'<td><span class="dg">'+g.map((y,n)=>{ const o=cur(i).on(y); return '<button class="lg '+(o?'on':'')+(i>=0&&o!==B.on(y)?' df':'')+'" data-um="'+i+'.'+y+'" title="'+esc(nm(y))+(o?': tocando. Clique para desligar':': clique para tocar este')+'">'+(n+1)+'</button>'; }).join('')+'</span></td>').join('')+'</tr>'; return '<tr class="'+(x===k?'me':'')+'"><td><button data-k="'+x+'" title="Ver os knobs">'+MODS[x]+' <i>'+esc(nm(x))+'</i></button></td>'+H.map(i=>{ const o=cur(i).on(x); return '<td><button class="lg '+(o?'on':'')+(i>=0&&o!==B.on(x)?' df':'')+'" data-on="'+i+'.'+x+'" '+(i>=0&&fol(x)?'disabled ':'')+'title="'+(i>=0&&fol(x)?'Segue o pedal de expressão: igual em todas as cenas':o?'Ligado':'Desligado')+'">'+(o?'liga':'—')+'</button></td>'; }).join('')+'</tr>'; }).join('')+'</table></div>'+
          '<div><h4>Knobs de '+MODS[k]+' <i>'+esc(nm(k))+'</i></h4>'+(k===10||vazio(k)?'':'<div class="dpb"><button data-mais title="Coloca outro amp, caixa ou efeito nesta posição. Cada cena escolhe qual toca">+ outro modelo</button>'+(MG?'<button data-solta title="Os blocos continuam no preset, mas voltam a aparecer em linhas separadas">Separar</button><button data-tira title="Esvazia este bloco">Tirar este modelo</button>':'')+'</div>')+(P.length?'<table class="sc2"><tr><th></th>'+th+'</tr>'+P.map((q,x)=>'<tr><td>'+esc(q.n)+'</td>'+H.map(i=>{ const v=cur(i).v(k,q.s), df=i>=0&&!near(v,B.v(k,q.s)), at='data-p="'+i+'.'+q.s+'" class="'+(df?'df':'')+'" aria-label="'+esc(q.n)+', '+(i<0?'Base':'cena '+NM[i])+'"';
            return '<td>'+(q.o&&q.o.length||q.t==='Switch'&&!q.div?'<select '+at+'>'+(q.o&&q.o.length?q.o.map((o,j)=>[q.mn+j,o]):[[0,'—'],[1,'liga']]).map(([a,o])=>'<option value="'+a+'" '+(Math.round(v)===a?'selected':'')+'>'+esc(o)+'</option>').join('')+'</select>':'<input '+at+' value="'+esc(vals(q,v))+'">')+'</td>'; }).join('')+'</tr>').join('')+'<tr><td></td>'+H.map(i=>'<td>'+(i<0?'':'<button data-eq="'+i+'" title="Volta este pedal ao que é na Base, só nesta cena">= Base</button>')+'</td>').join('')+'</tr></table>':'<p class="mut">Este bloco não tem knobs.</p>')+
          '<p class="mut">Laranja: diferente da Base. Mudar uma coluna abre aquela cena, para você ouvir. O knob ligado ao pedal de expressão segue a posição do pedal.</p><div class="bar '+(n>LIM?'full':'')+'" title="Espaço das cenas no preset"><i style="width:'+Math.min(100,n/LIM*100)+'%"></i></div><p class="mut">'+(n>LIM?'<b>Não cabe:</b> deixe mais knobs iguais à Base para poder salvar.':'Espaço usado pelas cenas: '+Math.round(n/LIM*100)+'%.')+'</p></div></div>'); el.parentNode.scrollTop=top; if(fs){ const b=el.querySelector(fs); if(b) b.focus({preventScroll:true}); } el.classList.toggle('wait',busy||!!ped.busy); };
      el.onclick=e=>{ const b=e.target.closest('button'); if(!b||busy||ped.busy) return; const D=b.dataset; if(D.go!=null) guard(()=>go(+D.go)).then(volta); else if(D.k!=null){ me.k=k=+D.k; c.sel(k); me.draw(); el.querySelector('.two>div:last-child').scrollIntoView({block:'nearest'}); } else if(D.on){ const [i,x]=D.on.split('.').map(Number), o=!cur(i).on(x); edit(i,()=>ped.setBypass(x,o)); } else if(D.um){ const [i,x]=D.um.split('.').map(Number), o=cur(i).on(x); edit(i,()=>liga(x,!o)); } else if(D.mais!=null) junta(k); else if(D.solta!=null){ const G=grupos().find(g=>g.includes(k)); if(G) solta(G); me.draw(); } else if(D.tira!=null){ const G=grupos().find(g=>g.includes(k)); if(G) tira(k,G); } else if(D.eq!=null){ const i=+D.eq, b=cur(-1), k1=k; edit(i,()=>same(k1,b)); } };
      el.onchange=e=>{ const t=e.target, D=t.dataset; if(!D.p) return; const [i,s]=D.p.split('.').map(Number), x=t.value.trim().toUpperCase()==='OFF'?C.eff(parms(k).find(q=>q.s===s),ped.p.blocks[k].fl).mn:parseFloat(t.value.replace(',','.')), k1=k; me.ty=false; if(!Number.isFinite(x)) return me.draw(); edit(i,()=>ped.setParam(k1,s,x)); };
      el.oninput=e=>{ if(e.target.tagName==='INPUT') me.ty=true; }; el.addEventListener('focusout',()=>{ if(me.ty) setTimeout(()=>{ if(me.ty){ me.ty=false; me.draw(); } },0); });
      el.onkeydown=e=>{ if(e.key==='Enter'&&e.target.tagName==='INPUT') e.target.blur(); }; open=me; me.draw(); }}); v.then(()=>{ if(open===me) open=null; if(reopen!=null){ const r=reopen; reopen=null; table(r); } }); return v; }
  /** Deixa o pedal k igual a Base na cena aberta. */
  function same(k,b){ const P=parms(k), s=P.filter(q=>q.sy===undefined), r=P.filter(q=>q.sy!==undefined); for(const q of [...s,...r]) ped.setParam(k,q.s,b.v(k,q.s)); const G=grupos().find(g=>g.includes(k))||[k]; for(const v of [false,true]) for(const y of G) if(!fol(y)&&b.on(y)===v&&!!ped.p.blocks[y].on!==v) ped.setBypass(y,v); }

  // ---- qual chave do pe chama qual cena
  function foot(){ return guard(async()=>{ if(!free()) return; const f=await ped.scFoot(); if(!f) return toast('Esta pedaleira não deixa ler as chaves de cena.',true); const at=i=>f.optsAt?f.optsAt(i):f.opts;
    busy=false; const v=await dlg({small:true,title:'Chaves do pé para as cenas',html:'<p>Escolha o que cada chave faz ao pisar. Vale para a pedaleira inteira, em todos os presets.</p>'+f.map.map((x,i)=>'<div class="row"><label>'+esc(f.names[i])+'</label><select data-f="'+i+'">'+at(i).map(([a,t])=>'<option value="'+a+'" '+(a===x?'selected':'')+'>'+esc(t)+'</option>').join('')+(at(i).some(o=>o[0]===x)?'':'<option value="'+x+'" selected>Outra função</option>')+'</select></div>').join('')+'<div class="row"><label>Modo das chaves</label><select id="scm"><option value="1" '+(f.mode?'selected':'')+'>Cenas</option><option value="0" '+(f.mode?'':'selected')+'>Trocar de preset</option></select></div>'+(f.note?'<p class="mut">'+esc(f.note)+'</p>':''),buttons:[['Cancelar',null],['Aplicar',1,'pri']],collect:b=>({map:[...b.querySelectorAll('[data-f]')].map(x=>+x.value),mode:b.querySelector('#scm').value==='1'})}); if(!v) return;
    busy=true; await ped.scSetFoot(v); toast('Chaves do pé atualizadas e conferidas.'); }); }
  ped.on('cena',draw).on('state',draw).on('change',draw).on('param',()=>{ if(ped.inScene||open) draw(); }).on('warn',t=>toast(t,true)); draw();
  return {draw,table,foot,aberta:()=>!!open,create,junta,grupos,liga,trocou,copiou,remapeia,go:i=>guard(()=>go(i))}; }
return {mixin,ui,size,val,isOn,SZ,LIM,NM,LOCK,remapeiaMarcas};
});
