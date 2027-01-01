/* criartela.js - janela "Criar/Importar": escolher o bloco, pedir o som (nome, descrição, arquivo ou link), conferir e colocar na pedaleira. Igual nos dois programas.
   x: {dlg,ask,tell,esc,toast,pick,ls,modelo:'lt'|'gp200',cat,ligada(),cadeia(),slots(kind),lerLista(kind),KIND,usa(kind,slot,familia),abrePrst(file),cofre,
       efeito:{abrir(txt),instala(nome,bytes,motor)},timbre:{abrir(txt)},esquema:{abrir({bloco})},site(url),volta(),fetch} */
window.CRIARTELA=function(x){'use strict';
const K=window.CRIAR, T=K.T3K, {esc}=x, FAMN=['PRE','WAH','DST','AMP','NR','CAB','EQ','MOD','DLY','RVB','VOL','NAM'];
const M={passo:'bloco',bl:null,modo:'nome',txt:'',link:'',res:null,tom:null,mods:null,item:null,zip:null,slot:null,ocup:'',feito:null,ini:0};
const fx=(u,o)=>(x.fetch||fetch)(u,o);
// ---- sessao do TONE3000: fica so neste computador, no perfil do programa
const sessao=()=>{ const s=x.ls.get('t3k',null); return s&&typeof s.access==='string'?s:null; }, chave=()=>x.ls.get('t3kChave','')||T.CHAVE;
async function acesso(){ const s=sessao(); if(!s) return null; if(s.vence-60000>Date.now()) return s.access; if(!s.refresh){ x.ls.set('t3k',null); return null; }
  try{ const n=await T.token(fx,{chave:chave(),refresh:s.refresh}); x.ls.set('t3k',n); return n.access; }catch(e){ x.ls.set('t3k',null); return null; } }
const espera=ms=>new Promise(r=>setTimeout(r,ms));
/* Abre um endereco do TONE3000 no navegador. No programa do Windows quem abre e o proprio programa; no Mac (sem o programa por tras), uma aba nova. */
const abreSite=async u=>{ if(await x.site(u)) return true; try{ window.open(u,'_blank','noopener'); }catch(e){ AVISOS.erro('Não consegui abrir o site no navegador.',e); } return true; };
/** Login so onde o programa pode receber a volta do TONE3000 (no Mac nao pode: fica o caminho de baixar e arrastar). */
const podeEntrar=()=>!!chave()&&x.podeEntrar!==false;
/** Login no navegador do sistema. O programa abre a pagina do TONE3000 e espera a volta em /t3k/volta. */
async function entra(){ const k=chave(); if(!k){ await x.tell('TONE3000','<p>Este programa ainda não tem a chave do TONE3000. Enquanto isso, use <b>Procurar no site</b>: baixe o arquivo lá e arraste aqui.</p>'); return false; }
  const pk=await T.pkce(window.crypto), volta=location.origin+'/t3k/volta', url=T.autoriza({chave:k,volta,challenge:pk.challenge,state:pk.state});
  if(!await x.site(url)){ await x.tell('TONE3000','<p>Não consegui abrir o navegador. Atualize o programa para entrar pelo TONE3000, ou use <b>Procurar no site</b>.</p>'); return false; }
  M.ocup='Entre na sua conta na página que abriu no navegador. Depois volte aqui.'; tela();
  try{ for(let i=0;i<200&&!M.fim;i++){ await espera(1500); const v=await x.volta().catch(()=>null); if(!v||!v.state) continue; if(v.state!==pk.state) continue;
      if(!v.code) throw Error('o login foi cancelado'); const s=await T.token(fx,{chave:k,code:v.code,verifier:pk.verifier,volta}); x.ls.set('t3k',s); x.toast('Pronto: conectado ao TONE3000.'); return true; }
    if(!M.fim) x.toast('O login no TONE3000 demorou demais. Tente de novo.',true); return false; }
  catch(e){ x.toast('Erro: '+e.message,true); return false; } finally{ M.ocup=''; tela(); } }
// ---- telas
let el=null, fecha=null; M.fim=false;
const B=()=>K.bloco(M.bl), q=s=>el&&el.querySelector(s);
const chips=()=>{ const c=x.cadeia&&x.cadeia(); if(!c||!c.length) return ''; const b=B(); return '<div class="cri-cad">'+c.map(k=>'<span class="'+(b&&b.f.includes(k.f)?'alvo':'')+'" title="'+esc(k.nome)+'">'+esc(FAMN[k.f]||'')+'</span>').join('<i>›</i>')+'</div>'+(b?'<p class="mut">O novo som entra no bloco destacado.</p>':''); };
function passoBloco(){ return '<p>Escolha o bloco que você quer preencher.</p>'+chips()+'<div class="cri-bl">'+K.BLOCOS.map(b=>'<button data-bl="'+b.id+'" class="'+(M.bl===b.id?'on':'')+'"><b>'+esc(b.nome)+'</b><span>'+esc(b.dica)+'</span></button>').join('')+'</div>'; }
const ABAS=[['nome','Pelo nome'],['descr','Descrever'],['arq','Arquivo'],['link','Link'],['esq','Foto do esquemático']];
function passoPedir(){ const b=B(), s=sessao(), nam=b.rotas.includes('nam')||b.id==='cab';
  let h='<div class="row"><button id="cvb">← '+esc(b.nome)+'</button></div>'+chips()+'<div class="abas" role="tablist">'+ABAS.filter(([a])=>a!=='esq'||(b.rotas.includes('vfx')&&x.esquema)).map(([a,t])=>'<button role="tab" data-modo="'+a+'" aria-selected="'+(M.modo===a)+'" class="'+(M.modo===a?'on':'')+'">'+t+'</button>').join('')+'</div>';
  if(M.modo==='nome'){
    if(nam){ h+='<p>Escreva o nome do '+(b.id==='cab'?'IR ou da caixa':'equipamento')+'. Ex.: '+esc(b.id==='cab'?'“4x12 V30”':b.id==='amp'?'“Twin limpo”':'“Klon transparente”')+'.</p><div class="row"><input id="cbu" placeholder="Nome ou estilo" value="'+esc(M.txt)+'" maxlength="120">'+(s?'<button id="cbb" class="pri">Buscar no TONE3000</button>':'')+'<button id="cbs">Procurar no site</button></div>';
      h+=s?'<p class="mut">Conectado ao TONE3000. <button id="cbx">Sair</button></p>':'<p class="mut">'+(podeEntrar()?'<button id="cbe">Entrar no TONE3000</button> para buscar e baixar aqui. ':'')+'Sem entrar, abra o site, baixe o arquivo e arraste aqui.</p>'+zona();
      if(M.res) h+=M.res.lista.length?'<div class="cri-res">'+M.res.lista.map((t,i)=>'<div class="pdc"><h4>'+esc(t.titulo)+'</h4><p>'+esc(t.autor?'por '+t.autor:'')+'</p><p class="mut">'+esc(t.licencaTexto)+'</p><div class="row"><button data-tom="'+i+'" class="pri">Escolher</button><button data-ver="'+i+'">Ver no site</button></div></div>').join('')+'</div>':'<p>Nada encontrado com esse nome. Tente outras palavras.</p>';
      if(M.mods) h+='<h4>'+esc(M.tom.titulo)+'</h4>'+(M.mods.some(m=>m.serve)?'<div class="iae">'+M.mods.map((m,i)=>m.serve?'<button data-mod="'+i+'">'+esc(m.nome||'captura '+(i+1))+'</button>':'').join('')+'</div>':'<p class="warn">Este tom não tem '+(b.id==='cab'?'IR':'captura A2 Lite')+', que é o que a pedaleira roda. Escolha outro.</p>'); }
    else h+='<p>Escreva o nome do pedal. A IA pesquisa como ele funciona e cria um efeito parecido, com nome genérico.</p><div class="row"><input id="cbu" placeholder="Ex.: compressor estilo Dyna Comp" value="'+esc(M.txt)+'" maxlength="120"><button id="cbi" class="pri">Criar com a IA</button></div>'; }
  else if(M.modo==='descr'){ h+='<p>Descreva o som que você quer. Pode inventar um pedal que não existe.</p><textarea id="cbd" rows="3" maxlength="'+(x.maxp?x.maxp():400)+'" placeholder="Ex.: fuzz que limpa quando abaixo o volume da guitarra, com gate">'+esc(M.txt)+'</textarea><div class="row">'
      +(b.rotas.includes('vfx')?'<button id="cbi" class="pri">Criar efeito novo</button>':'')+(b.rotas.includes('preset')?'<button id="cbt"'+(b.rotas.includes('vfx')?'':' class="pri"')+'>Montar timbre com a IA</button>':'')+'</div>'
      +(b.id==='cab'?'<p class="mut">Uma caixa precisa de um arquivo de IR. Procure pelo nome ou abra um .wav.</p>':'<p class="mut">'+(b.rotas.includes('vfx')?'<b>Efeito novo:</b> a IA constrói um efeito próprio, você ouve e coloca na pedaleira. ':'')+(b.rotas.includes('preset')?'<b>Timbre:</b> a IA monta o preset com os blocos que a pedaleira já tem.':'')+'</p>'); }
  else if(M.modo==='arq') h+='<p>Escolha ou arraste um arquivo. O programa lê o conteúdo, explica o que é e diz onde ele entra.</p>'+zona()+'<p class="mut">.nam (A2 Lite), .wav (IR), .prst, preset completo, .fxlab, .vfx, .hlx (Helix), .aidax (AIDA-X), .zip com vários.</p>';
  else if(M.modo==='esq') h+='<p>Tem o esquema de um pedal analógico seu? Mande a foto ou o PDF. O programa lê o circuito, mostra o que entendeu para você conferir e corrigir, e só depois cria o efeito com os valores das peças.</p><p class="mut">Comprovado para overdrive, distorção e fuzz de op-amp e drive de dois transistores. Outros tipos viram uma aproximação que você ajusta, ou você cancela.</p><div class="row"><button id="cbq" class="pri">Abrir a foto do esquemático</button></div>';
  else h+='<p>Cole um link de tom do TONE3000.</p><div class="row"><input id="cbl" placeholder="https://www.tone3000.com/tones/…" value="'+esc(M.link)+'"><button id="cbk" class="pri">Abrir</button></div><p class="mut">De outros sites, abra o link no navegador, baixe o arquivo e arraste ele em <b>Arquivo</b>.</p>';
  return h; }
const zona=()=>'<div class="cri-zona" id="cbz" tabindex="0" role="button">Arraste o arquivo aqui ou <u>clique para escolher</u></div>';
function passoZip(){ const z=M.zip; return '<div class="row"><button id="cvp">← Voltar</button></div><h3>'+esc(z.rotulo)+'</h3><p>'+esc(z.resumo)+'</p><div class="cri-res">'+z.itens.map((i,n)=>'<div class="pdc"><h4>'+esc(i.nome)+' <small>'+esc(i.rotulo)+'</small></h4><p class="mut">'+esc(i.erro||i.resumo||'')+'</p>'+(i.destino?'<div class="row"><button data-zi="'+n+'" class="pri">Usar este</button></div>':'')+'</div>').join('')+'</div>'; }
function plano(){ const i=M.item, b=B(), k=i.destino, sl=k==='nam'||k==='ir'?x.slots(k):null; return K.confere(i,{bloco:b&&b.id,modelo:x.modelo,slots:sl?{[k]:sl}:{},slot:M.slot,namNoPreset:k==='nam'&&x.temNam&&x.temNam()}); }
function passoConferir(){ const i=M.item, p=plano(), b=K.bloco(p.bloco), lig=x.ligada(), linha=(t,v)=>v?'<tr><th>'+t+'</th><td>'+v+'</td></tr>':'';
  let h='<div class="row"><button id="cvp">← Voltar</button></div><h3>Conferir antes de gravar</h3><table class="cri-tab">'+linha('Arquivo',esc(i.nome))+linha('O que é',esc(i.rotulo)+(i.resumo?' · '+esc(i.resumo):''))+linha('Autor',esc(i.autor||(i.nam&&i.nam.autor)||'não informado'))
    +linha('Licença',esc(i.licencaTexto||'não informada: confira antes de compartilhar'))+linha('Fonte',i.fonte?esc(i.fonte):'arquivo do seu computador')+(p.kind==='prst'||p.kind==='pacote'||p.kind==='hlx'?'':linha('Bloco',b?esc(b.nome):''))+linha('Vai para',esc(p.onde))+'</table>';
  if((p.kind==='nam'||p.kind==='ir')&&lig){ const sl=x.slots(p.kind)||[]; if(sl.length) h+='<div class="row"><label>Slot <select id="csl">'+sl.map((n,s)=>'<option value="'+s+'" '+(s===p.slot?'selected':'')+'>'+(p.kind==='nam'?'NAM ':'IR ')+(s+1)+' · '+esc(n||'vazio')+'</option>').join('')+'</select></label></div>'; }
  if(p.substitui) h+='<p class="warn">Substitui “'+esc(p.substitui)+'”. Outros presets que usam este slot também mudam de som.</p>';
  for(const a of p.avisos) h+='<p class="warn">'+esc(a)+'</p>'; if(p.erro) h+='<p class="err">'+esc(p.erro.charAt(0).toUpperCase()+p.erro.slice(1))+'.</p>'+proximo(i);
  if(p.ok&&p.kind==='hlx'&&i.conv) h+=relHlx(i.conv);
  if(!lig&&p.ok) h+='<p class="warn">Conecte a pedaleira para gravar.</p>';
  h+='<div class="row">'+(p.ok?'<button id="cpo" class="pri" '+(lig&&(p.slot!==null||p.kind==='prst'||p.kind==='pacote'||p.kind==='efeito'||p.kind==='hlx')?'':'disabled')+'>Colocar na pedaleira</button>':'')+(p.ok&&p.kind==='hlx'?'<button data-modo2="descr">Descrever para a IA</button>':'')+'</div>'; return h; }
/* Helix: o que virou o que. status: igual, aproximado, fora, extra (posto pelo programa). */
const EST={igual:'Mesmo equipamento',aproximado:'Parecido',fora:'Ficou de fora',extra:'Acrescentado'};
function relHlx(r){ const c=r.contagem, s=r.snapshots;
  let h='<h4>Como o preset ficou</h4><p class="mut">'+['igual','aproximado','fora'].map(k=>esc(EST[k])+': '+c[k]).join(' · ')+'</p><table class="cri-tab cri-hlx">'
   +r.relatorio.map(z=>'<tr><th>'+esc(z.nome||'—')+(z.real?'<br><small>'+esc(z.real)+'</small>':'')+'</th><td>'+esc(z.vira||'—')+(z.vira&&!z.ligado?' <small>(desligado)</small>':'')+'</td><td><b>'+esc(EST[z.status]||'')+'</b>'+(z.motivo&&z.codigo!=='mesmo'&&z.codigo!=='parecido'?'<br><small>'+esc(z.motivo)+'</small>':'')+'</td></tr>').join('')+'</table>';
  if(s.total) h+='<p class="warn">Snapshots no arquivo: '+s.total+'. A pedaleira recebe só o estado atual dos blocos; os snapshots não são convertidos.</p>';
  if(r.controles) h+='<p class="warn">O pedal de expressão e os footswitches do Helix não são convertidos.</p>';
  return h; }
/** Um .hlx e convertido ao abrir: o que nao converte fica so com a explicacao e a IA. */
function prepara(i){ if(i.destino!=='hlx'||i.conv) return i; try{ if(!window.HELIX||!x.cat) throw Error('este programa ainda não converte presets do Helix'); i.conv=window.HELIX.converte(i.dados,x.cat,{modelo:x.modelo,C:window.GPCORE}); }
  catch(e){ i.destino=null; i.erro=String(e&&e.message||e); } return i; }
/** Proximo passo para o que ainda nao entra direto. */
function proximo(i){ if(i.tipo==='aidax') return '<div class="row"><button data-modo2="nome">Procurar como NAM</button><button data-modo2="descr">Recriar com a IA</button></div>';
  if(i.tipo==='hlx') return '<p class="mut">Você ainda pode montar o timbre com a IA, descrevendo o preset.</p><div class="row"><button data-modo2="descr">Descrever para a IA</button></div>';
  if(i.tipo==='audio') return '<p class="mut">Para uma captura: grave o sinal de treino do NAM pelo seu equipamento e treine no site do TONE3000. Depois abra aqui o .nam.</p><div class="row"><button id="cpm">Montar timbre parecido com a IA</button></div>';
  if(i.tipo==='nam') return '<div class="row"><button data-modo2="nome">Procurar a versão A2</button></div>'; return ''; }
function passoFeito(){ const f=M.feito; return '<h3>Pronto</h3><p>'+f.texto+'</p>'+(f.k?'<p class="mut">Para deixar no mesmo volume dos outros presets, use <b>Volume igual</b>. Para guardar no preset, clique em <b>Salvar</b>.</p>':'')+'<div class="row">'+(f.desfaz?'<button id="cdz">Desfazer</button>':'')+'<button id="cnv" class="pri">Criar outro</button></div>'; }
function tela(){ if(!el||M.fim) return; const h=M.ocup?'<p>'+esc(M.ocup)+'</p><div class="bar"><i style="width:100%"></i></div>':M.passo==='bloco'?passoBloco():M.passo==='pedir'?passoPedir():M.passo==='zip'?passoZip():M.passo==='conferir'?passoConferir():passoFeito();
  HTMLUI.montar(el, h); liga(); }
/* Outra janela (pergunta, nome, barra de progresso) fecha esta. reabre() volta para onde estava. */
const reabre=()=>M.fim?abrir(true):tela();
const vai=f=>Promise.resolve().then(f).catch(e=>{ M.ocup=''; x.toast('Erro: '+e.message,true); reabre(); });
/* Um NAM ou IR so entra no bloco dele: se a pessoa tinha escolhido outro bloco, o arquivo decide (um IR vai para a caixa). */
const blocoDo=i=>{ if(!M.bl||((i.destino==='nam'||i.destino==='ir')&&i.blocos.length&&!i.blocos.includes(M.bl))) M.bl=i.blocos[0]||'amp'; };
async function ocupado(t,f){ M.ocup=t; tela(); try{ return await f(); } finally{ M.ocup=''; } }
async function abreBytes(nome,u,meta){ const i=await K.identifica(nome,u,{unzip:window.PACOTE&&window.PACOTE.unzip,namPick:window.IMP&&window.IMP.namPick}); Object.assign(i,meta||{}); i.dados=u; prepara(i);
  if(i.tipo==='zip'&&i.itens&&!i.erro){ M.zip=i; M.passo='zip'; return tela(); } M.item=i; M.slot=null; blocoDo(i); M.passo='conferir'; if((i.destino==='nam'||i.destino==='ir')&&x.ligada()) await x.lerLista(i.destino); reabre(); }
const abreArquivo=async f=>{ if(f) await abreBytes(f.name,new Uint8Array(await f.arrayBuffer())); };
async function escolheTom(t){ const a=await acesso(); if(!a) return entra(); M.tom=t; M.mods=await ocupado('Lendo as capturas de “'+t.titulo+'”…',()=>T.modelos(fx,a,t.id,B().formato)); tela(); }
async function baixaMod(m){ const a=await acesso(); if(!a) return entra(); const t=M.tom, d=await ocupado('Baixando “'+(m.nome||t.titulo)+'”…',()=>T.baixa(fx,a,m)); await abreBytes(d.nome,d.dados,{autor:t.autor,licenca:t.licenca,licencaTexto:t.licencaTexto,fonte:'TONE3000 · '+t.url}); }
async function coloca(){ const i=M.item, p=plano(); if(!p.ok) return; const b=K.bloco(p.bloco), arq=new File([i.dados],i.nome);
  if(p.kind==='nam'||p.kind==='ir'){ const KD=x.KIND[p.kind], s=p.slot, ant=p.substitui; let velho=null;
    if(ant){ velho=x.cofre?await x.cofre.le(p.kind,s,ant):null; if(!await x.ask('Substituir '+KD.lab(s),'<p>“'+esc(ant)+'” será substituído. Outros presets que usam este slot também mudam.</p><p>'+(velho?'O programa guarda uma cópia dele: o <b>Desfazer</b> volta com ele.':'O programa não tem uma cópia dele. Para voltar, será preciso o arquivo original.')+'</p>','Substituir','bad')) return; }
    const nm=await KD.put(s,arq,undefined,{criadoPor:'importado',fonte:i.fonte||'',autor:i.autor||'',licenca:i.licenca||'',licencaTexto:i.licencaTexto||''}); if(!nm) return reabre(); const fam=b?b.f[0]:p.kind==='ir'?5:3; await x.usa(p.kind,s,fam).catch(()=>{});
    M.feito={k:p.kind,texto:'“'+esc(nm)+'” está em '+esc(KD.lab(s))+' e no preset aberto, no bloco '+esc(FAMN[p.kind==='ir'?5:fam])+'.',desfaz:{k:p.kind,s,nm,velho,ant}}; M.passo='feito'; return reabre(); }
  if(p.kind==='hlx'){ fecha(null); return x.abrePrst(new File([i.conv.prst],(i.conv.nome||'Helix').replace(/[^\w -]/g,'_')+'.prst')); }
  if(p.kind==='prst'||p.kind==='pacote'){ const f=p.kind==='pacote'&&!/\.zip$/i.test(arq.name)?new File([i.dados],arq.name+'.zip'):arq; fecha(null); return x.abrePrst(f); }
  if(p.kind==='efeito'){ let u=i.dados, mt=b&&b.motor||'livre'; if(u[0]!==0x46||u[1]!==0x58||u[2]!==0x4c){ const v=window.VFX.abre(new TextDecoder().decode(u),x.modelo==='lt'?'gp200lt':'gp200'); u=v.bytes; mt=({delay:'eco',reverb:'sala',drive:'pedal'})[v.bloco]||mt; }
    fecha(null); return x.efeito.instala(window.EFEITO.ler(u).nome,u,mt); } }
async function desfaz(){ const d=M.feito&&M.feito.desfaz; if(!d) return; const KD=x.KIND[d.k];
  if(d.velho){ const nm=await KD.put(d.s,new File([d.velho.dados],d.velho.arq||d.ant),d.ant,{criadoPor:'programa',fonte:'cópia guardada neste computador'}); if(nm){ M.feito={texto:'“'+esc(d.ant)+'” voltou para '+esc(KD.lab(d.s))+'.'}; if(x.reload) await x.reload(d.k,d.s); } }
  else if(!d.ant){ if(await x.ask('Desfazer','<p>“'+esc(d.nm)+'” será apagado de '+esc(KD.lab(d.s))+', que estava vazio.</p>','Apagar','bad')&&await x.apaga(d.k,d.s)) M.feito={texto:esc(KD.lab(d.s))+' ficou vazio de novo.'}; }
  else{ await x.tell('Desfazer','<p>O programa não tem uma cópia de “'+esc(d.ant)+'”. Para voltar, importe o arquivo original no slot '+esc(KD.lab(d.s))+'.</p>'); } reabre(); }
function liga(){ const on=(s,f)=>{ const e=q(s); if(e) e.onclick=()=>vai(f); };
  el.querySelectorAll('[data-bl]').forEach(b=>b.onclick=()=>{ M.bl=b.dataset.bl; M.passo='pedir'; M.res=M.mods=M.tom=null; tela(); });
  el.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>{ M.modo=b.dataset.modo; tela(); });
  el.querySelectorAll('[data-modo2]').forEach(b=>b.onclick=()=>{ M.modo=b.dataset.modo2; M.passo='pedir'; if(M.item&&M.item.hlx&&M.modo==='descr') M.txt='Recrie este preset do Helix: '+M.item.hlx.blocos.join(', '); tela(); });
  const ip=q('#cbu')||q('#cbd'); if(ip){ ip.oninput=()=>{ M.txt=ip.value; }; if(ip.id==='cbu') ip.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); const b=q('#cbb')||q('#cbi')||q('#cbs'); if(b) b.click(); } }; }
  const il=q('#cbl'); if(il) il.oninput=()=>{ M.link=il.value; };
  on('#cvb',()=>{ M.passo='bloco'; tela(); }); on('#cvp',()=>{ M.passo=M.zip&&M.passo==='conferir'?'zip':'pedir'; if(M.passo==='pedir') M.zip=null; tela(); });
  on('#cbe',async()=>{ await entra(); reabre(); }); on('#cbx',()=>{ x.ls.set('t3k',null); M.res=null; tela(); });
  on('#cbs',()=>abreSite(T.buscaSite(M.txt,M.bl)).then(()=>x.toast('Baixe o arquivo no site e arraste ele aqui.')));
  on('#cbb',async()=>{ if(!M.txt.trim()) return x.toast('Escreva o que procurar.',true); const a=await acesso(); if(!a) return entra(); M.mods=M.tom=null; M.res=await ocupado('Procurando no TONE3000…',()=>T.busca(fx,a,{texto:M.txt,bl:M.bl})); tela(); });
  el.querySelectorAll('[data-tom]').forEach(b=>b.onclick=()=>vai(()=>escolheTom(M.res.lista[b.dataset.tom]))); el.querySelectorAll('[data-ver]').forEach(b=>b.onclick=()=>vai(()=>abreSite(M.res.lista[b.dataset.ver].url)));
  el.querySelectorAll('[data-mod]').forEach(b=>b.onclick=()=>vai(()=>baixaMod(M.mods[b.dataset.mod])));
  el.querySelectorAll('[data-zi]').forEach(b=>b.onclick=()=>vai(async()=>{ const i=prepara(M.zip.itens[b.dataset.zi]); M.item=i; M.slot=null; blocoDo(i); M.passo='conferir'; if((i.destino==='nam'||i.destino==='ir')&&x.ligada()) await x.lerLista(i.destino); reabre(); }));
  on('#cbi',()=>{ const b=B(), t=(M.txt||'').trim(); if(!t) return x.toast('Escreva o que você quer.',true); fecha(null); return x.efeito.abrir((M.modo==='nome'?'Recrie com nome genérico o som deste pedal ('+b.nome+'): ':b.nome+': ')+t); });
  on('#cbt',()=>{ const t=(M.txt||'').trim(); if(!t) return x.toast('Escreva o que você quer.',true); fecha(null); return x.timbre.abrir(t); });
  on('#cpm',()=>{ fecha(null); return x.timbre.abrir(''); });
  on('#cbq',()=>{ fecha(null); return x.esquema.abrir({bloco:M.bl}); });
  on('#cbk',async()=>{ const id=T.linkTom(M.link); if(!id) return x.toast('Esse link não é de um tom do TONE3000. De outro site, baixe o arquivo e arraste em Arquivo.',true); const a=await acesso(); if(!a){ await abreSite('https://www.tone3000.com/tones/'+id); return x.toast('Baixe a captura A2 Lite no site e arraste ela em Arquivo.'); } const t=await ocupado('Lendo o tom…',()=>T.detalhe(fx,a,id)); M.modo='nome'; M.res={lista:[t]}; await escolheTom(t); });
  const z=q('#cbz'); if(z){ const pega=()=>vai(async()=>{ const [f]=await x.pick(''); await abreArquivo(f); }); z.onclick=pega; z.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); pega(); } };
    z.ondragover=e=>{ e.preventDefault(); z.classList.add('on'); }; z.ondragleave=()=>z.classList.remove('on'); z.ondrop=e=>{ e.preventDefault(); z.classList.remove('on'); const f=e.dataTransfer.files[0]; vai(()=>abreArquivo(f)); }; }
  const sl=q('#csl'); if(sl) sl.onchange=()=>{ M.slot=+sl.value; tela(); };
  on('#cpo',coloca); on('#cdz',desfaz); on('#cnv',()=>{ Object.assign(M,{passo:'bloco',item:null,zip:null,res:null,mods:null,tom:null,feito:null,slot:null}); tela(); }); }
async function abrir(continua){ M.fim=false; if(!continua&&M.passo==='feito') Object.assign(M,{passo:'bloco',feito:null,item:null,zip:null});
  await x.dlg({title:'Criar / Importar',html:'<div id="cri"></div>',buttons:[['Fechar',null]],open:(bd,done)=>{ el=bd.querySelector('#cri'); fecha=done; tela(); }}); M.fim=true; el=null; }
return {abrir,M,abreBytes};
};
