/* esquematela.js - janela "Pela foto do esquemático": foto ou PDF do esquema de um pedal analógico seu -> leitura (IA com a sua chave, ou digitada) -> conferência obrigatória
   -> pedal no motor de pedais -> ouvir (A/B no mesmo volume) -> portão de qualidade, cópia e desfazer -> pedaleira. Igual nos dois programas.
   x: {dlg,esc,toast,ls,pick,saveFile,modelo:'lt'|'gp200',ia (IATELA: cfg(), ligaCfg()),db (PACOTE.DB),instala(nome,bytes,motor,receita,esquema),guarda(receita),desfaz (texto: como voltar ao de fabrica)} */
window.ESQUEMATELA=function(x){'use strict';
const S=window.ESQUEMA, fmt=S.fmt, K=window.CIRCUITO, E=window.EFEITO, VOL=window.VOLUME, {esc}=x, ALVO={lt:'GP-200LT',gp200:'GP-200'}[x.modelo]||'GP-200LT';
const BL=[['drive','Drive / overdrive'],['dist','Distorção'],['fuzz','Fuzz'],['boost','Boost'],['outro','Outro tipo (não comprovado)']];
const TIPOS=['R','C','L','D','Q','J','U','P','S'], FUNC=[['drive','Drive'],['tone','Tom'],['level','Volume'],['outro','Outro']];
const M={passo:'foto',bloco:'drive',foto:null,img:null,rot:0,ang:0,con:1,corte:null,sel:null,leitura:null,net:null,g:null,nome:'',json:false,lib:null,ocup:''};
let el=null, fecha=null, fim=true;
const ia=()=>x.ia&&x.ia.escolha?x.ia.escolha():{prov:'google',chave:x.ls.get('iaChave',''),nome:'Google Gemini',pronta:!!x.ls.get('iaChave','')}, chave=()=>ia().pronta;
const q=s=>el&&el.querySelector(s);
// ---- foto: girar, endireitar, contraste e recorte, tudo num canvas, para mandar à IA só o que interessa
const carrega=src=>new Promise((r,j)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=()=>j(Error('não consegui abrir esta imagem')); i.src=src; });
const b64=u=>{ let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return btoa(s); };
/** Desenha a foto com os ajustes. max: lado maior (px). Devolve o canvas. */
function desenha(max){ const im=M.img, a=(M.rot+M.ang)*Math.PI/180, w0=im.naturalWidth, h0=im.naturalHeight, cw=Math.abs(w0*Math.cos(a))+Math.abs(h0*Math.sin(a)), ch=Math.abs(w0*Math.sin(a))+Math.abs(h0*Math.cos(a));
  const c=M.corte||{x:0,y:0,w:1,h:1}, W=cw*c.w, H=ch*c.h, k=Math.min(1,max/Math.max(W,H)), cv=document.createElement('canvas'); cv.width=Math.max(1,Math.round(W*k)); cv.height=Math.max(1,Math.round(H*k));
  const g=cv.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,cv.width,cv.height); g.scale(k,k); g.translate(-c.x*cw,-c.y*ch); g.translate(cw/2,ch/2); g.rotate(a); g.drawImage(im,-w0/2,-h0/2);
  if(M.con!==1){ const d=g.getImageData(0,0,cv.width,cv.height), p=d.data, f=M.con; for(let i=0;i<p.length;i+=4){ const v=.299*p[i]+.587*p[i+1]+.114*p[i+2], y=Math.max(0,Math.min(255,(v-128)*f+128)); p[i]=p[i+1]=p[i+2]=y; } g.putImageData(d,0,0); }
  return cv; }
function mostraFoto(){ const box=q('#esf'); if(!box||!M.img) return; const cv=desenha(900); cv.id='esc'; cv.style.maxWidth='100%'; cv.style.cursor='crosshair'; HTMLUI.montar(box, ''); box.append(cv); const sel=document.createElement('div'); sel.className='es-sel'; sel.hidden=true; box.style.position='relative'; box.append(sel);
  let a=null; const pt=e=>{ const r=cv.getBoundingClientRect(); return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]; }, pinta=(p,b)=>{ const r=cv.getBoundingClientRect(), o=box.getBoundingClientRect(); Object.assign(sel.style,{position:'absolute',left:(r.left-o.left+Math.min(p[0],b[0])*r.width)+'px',top:(r.top-o.top+Math.min(p[1],b[1])*r.height)+'px',width:Math.abs(b[0]-p[0])*r.width+'px',height:Math.abs(b[1]-p[1])*r.height+'px',border:'2px dashed #e33',pointerEvents:'none'}); sel.hidden=false; };
  cv.onpointerdown=e=>{ a=pt(e); cv.setPointerCapture(e.pointerId); }; cv.onpointermove=e=>{ if(a) pinta(a,pt(e)); }; cv.onpointerup=e=>{ if(!a) return; const b=pt(e); if(Math.abs(b[0]-a[0])>.03&&Math.abs(b[1]-a[1])>.03) M.sel=[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])]; a=null; const z=q('#esk'); if(z) z.disabled=!M.sel; }; }
// ---- passos
function passoFoto(){ const ft=M.foto;
  let h='<p>Mande a foto ou o PDF do esquema de um pedal analógico que você tem. O programa lê o circuito, mostra o que entendeu para você conferir e corrigir, e só depois cria o efeito.</p>'
   +'<div class="row"><label>Bloco <select id="esb">'+BL.map(([v,t])=>'<option value="'+v+'"'+(M.bloco===v?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label></div>'
   +(M.bloco==='outro'?'<p class="warn">Só quatro tipos de circuito estão comprovados: overdrive de op-amp com diodos no retorno, distorção de op-amp com diodos para o terra, fuzz de op-amps e drive de dois transistores NPN. Com outro tipo, o programa avisa e oferece uma aproximação que você pode ajustar, ou cancelar.</p>':'')
   +'<div class="es-zona" id="esz" tabindex="0" role="button">'+(ft?esc(ft.nome):'Arraste a foto ou o PDF aqui ou <u>clique para escolher</u>')+'</div><p class="mut">PNG, JPG, WEBP ou PDF, até 20 MB. Não baixe esquemas de sites de terceiros para cá: use o seu arquivo.</p>';
  if(ft&&M.img) h+='<div class="row"><button id="esr1" title="Girar para a esquerda">↺ 90°</button><button id="esr2" title="Girar para a direita">↻ 90°</button><label>Endireitar <input id="esa" type="range" min="-15" max="15" step="0.5" value="'+M.ang+'"></label><label>Contraste <input id="esc2" type="range" min="1" max="3" step="0.1" value="'+M.con+'"></label></div>'
   +'<div class="row"><button id="esk" disabled title="Arraste na foto para marcar a parte">Recortar a parte marcada</button>'+(M.corte?'<button id="esk0">Foto inteira</button>':'')+'</div><p class="mut">Arraste na foto para marcar só o circuito; recortar também amplia a parte marcada para a leitura.</p><div id="esf" class="es-foto"></div>';
  else if(ft) h+='<p class="mut">PDF: vai inteiro para a leitura. Para girar ou recortar, abra o PDF, tire um print só do circuito e mande a imagem.</p>';
  h+='<div class="row">'+(ft?'<button id="esl" class="pri">Ler o esquema</button>':'')+'<button id="esm">Digitar a lista de peças</button><button id="esp">Abrir projeto</button><button id="esbib">Biblioteca</button></div>';
  if(ft&&!chave()) h+='<div class="warn"><p>Para ler a foto, o programa usa a sua IA (Google, OpenAI, Claude, Grok, Perplexity ou uma IA no seu computador), com a sua chave. Sem IA, você pode digitar a lista de peças.</p></div>'+x.ia.cfg();
  return h; }
function passoIlegivel(){ const L=M.leitura; return '<h3>Não deu para ler direito</h3><p>'+esc(fmt('A leitura ficou com {p}% de legibilidade.',{p:Math.round(100*(L?L.legibilidade:0))}))+(L&&L.observacoes?' '+esc(fmt('A IA disse: “{t}”',{t:L.observacoes})):'')+'</p><ul>'+S.DICAS.map(d=>'<li>'+esc(d)+'</li>').join('')+'</ul>'
   +'<div class="row"><button id="esv" class="pri">Ajustar a foto e tentar de novo</button><button id="esc0">Conferir assim mesmo</button><button id="esm">Digitar a lista de peças</button></div>'; }
const cel=(c,k,v,o)=>'<input data-c="'+c+'" data-k="'+k+'" value="'+esc(v==null?'':v)+'"'+(o||'')+'>';
function passoConferir(){ const net=M.net, cf=S.confere(net,{todos:!!(M.leitura&&M.leitura.legibilidade<.6)}), N=cf.N, ruim=new Set([...cf.erros,...cf.duvidas].map(e=>e.ref).filter(Boolean)), Lg=M.leitura;
  let h='<div class="row"><button id="esv">← Foto</button></div><h3>Conferir a leitura</h3><p>Confira cada peça com o esquema. As linhas marcadas estão duvidosas ou com erro: corrija e marque “Conferido”. Nada vira pedal sem esta conferência.</p>';
  if(Lg) h+='<p class="mut">'+esc(fmt('Legibilidade da foto: {p}%.',{p:Math.round(100*Lg.legibilidade)}))+(Lg.observacoes?' '+esc(fmt('A IA disse: “{t}”',{t:Lg.observacoes})):'')+'</p>';
  if(cf.erros.length) h+='<div class="err"><b>Precisa corrigir antes de gerar</b><ul>'+cf.erros.map(e=>'<li>'+esc(e.m)+'<br><small>'+esc(e.c)+'</small></li>').join('')+'</ul></div>';
  if(cf.duvidas.length) h+='<div class="warn"><b>Confira</b><ul>'+cf.duvidas.map(e=>'<li>'+esc(e.m)+'<br><small>'+esc(e.c)+'</small></li>').join('')+'</ul></div>';
  const fam=cf.erros.length?null:S.familia(N); if(fam) h+='<p>Tipo de circuito: <b>'+esc(fam.nome)+'</b>'+(fam.comprovado?'':' <span class="warn">(não comprovado)</span>')+'</p>';
  h+='<div class="row"><label>Alimentação (V) <input id="esvcc" type="number" min="3" max="30" step="0.5" value="'+N.alimentacao+'"></label><button id="esj">'+(M.json?'Ver a tabela':'Editar como texto (JSON)')+'</button></div>';
  if(M.json) h+='<textarea id="estx" rows="16" spellcheck="false">'+esc(JSON.stringify({alimentacao:N.alimentacao,componentes:N.componentes},null,1))+'</textarea><div class="row"><button id="estxa" class="pri">Usar este texto</button></div>';
  else h+='<p class="mut">Ligações: escreva o nome do nó de cada pino, separados por vírgula. GND = terra, VCC = alimentação, VB = meia alimentação, IN = entrada, OUT = saída. Ordem dos pinos: diodo anodo, catodo · transistor base, coletor, emissor · JFET gate, dreno, fonte · op-amp +, −, saída · potenciômetro 1, cursor, 3.</p>'
    +'<div class="es-tab"><table class="es-t"><tr><th>Peça</th><th>Tipo</th><th>Valor ou modelo</th><th>Ligações</th><th>Knob</th><th>Certeza</th><th>Conferido</th><th></th></tr>'+N.componentes.map((c,i)=>{ const pt=c.tipo==='P', cls=ruim.has(c.ref)?(cf.erros.some(e=>e.ref===c.ref)?'err':'warn'):'';
      return '<tr class="'+cls+'"><td>'+cel(i,'ref',c.ref,' size="5"')+'</td><td><select data-c="'+i+'" data-k="tipo">'+TIPOS.map(t=>'<option'+(t===c.tipo?' selected':'')+' value="'+t+'">'+esc(K.TIPOS[t])+'</option>').join('')+'</select></td><td>'+cel(i,/^[DQJU]$/.test(c.tipo)?'modelo':'valor',/^[DQJU]$/.test(c.tipo)?c.modelo:c.valor,' size="9"')+'</td><td>'+cel(i,'nos',c.nos.join(', '),' size="16"')+'</td>'
       +'<td>'+(pt?'<select data-c="'+i+'" data-k="funcao">'+FUNC.map(([v,t])=>'<option value="'+v+'"'+((c.funcao||S.funcaoDe(c))===v?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select> <select data-c="'+i+'" data-k="curva">'+['','A','B','C'].map(v=>'<option value="'+v+'"'+((c.curva||'')===v?' selected':'')+'>'+(v||'?')+'</option>').join('')+'</select> '+cel(i,'nome',c.nome,' size="8" placeholder="Nome"'):'')+'</td>'
       +'<td>'+(c.conf===undefined?'—':Math.round(100*c.conf)+'%')+'</td><td><input type="checkbox" data-c="'+i+'" data-k="conferido"'+(c.conferido?' checked':'')+' aria-label="Conferido"></td><td><button data-tira="'+i+'" title="Tirar esta peça">✕</button></td></tr>'; }).join('')+'</table></div><div class="row"><button id="esadd">Adicionar peça</button></div>';
  h+='<div class="row"><button id="esg" class="pri"'+(cf.erros.length||cf.duvidas.length?' disabled':'')+'>Gerar o pedal</button>'+(cf.erros.length||cf.duvidas.length?'<span class="mut">Corrija e confira as linhas marcadas para liberar.</span>':'')+'</div>';
  return h; }
function passoNaoComprovado(){ const z=M.nc; return '<div class="row"><button id="esvc">← Conferir</button></div><h3>Circuito não comprovado</h3><p>Este esquema não é de um dos quatro tipos que o programa já comprovou.</p>'+(z.naoRec.length?'<ul>'+z.naoRec.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')
   +'<p>Você pode gerar uma aproximação: só os filtros e o volume do circuito são copiados, sem a distorção nem o resto. Ela não é fiel ao pedal; ajuste de ouvido.</p><div class="row"><button id="esap" class="pri">Gerar aproximação</button><button id="esvc2">Cancelar</button></div>'; }
const lista=(t,L,c)=>L.length?'<h4>'+esc(t)+'</h4><ul class="'+(c||'')+'">'+L.map(z=>'<li>'+esc(z)+'</li>').join('')+'</ul>':'';
function knobsH(r){ return '<div class="efk">'+r.knobs.map((k,i)=>'<label><span>'+esc(k.nome)+'<output>'+String(k.valor).replace('.',',')+'</output></span><input type="range" aria-label="'+esc(k.nome)+'" data-kn="'+i+'" min="0" max="10" step="0.1" value="'+k.valor+'"></label>').join('')+'</div>'; }
function passoPedal(){ const g=M.g, r=g.receita, R=g.relatorio, md=g.medidas;
  return '<div class="row"><button id="esvc">← Conferir</button></div><h3>'+esc(g.nomeFamilia)+(g.comprovado?'':' <small class="warn">aproximação não comprovada</small>')+'</h3>'
   +'<div class="row"><label>Nome <input id="esn" maxlength="16" value="'+esc(r.nome)+'"></label></div>'+knobsH(r)
   +'<div class="row"><button id="eso" class="pri">'+(A.on?'■ Parar':'▶ Ouvir')+'</button><button id="esab" '+(A.on?'':'disabled')+'>'+(A.com?'Ouvindo o pedal':'Ouvindo sem o pedal, no mesmo volume')+'</button></div><p class="mut">O som seco é o mesmo nos dois lados e o volume é igualado, para comparar só o timbre.</p>'
   +'<p class="mut">'+esc(fmt('Erro com sinal pequeno contra o circuito calculado: média de {m} dB, pior ponto {p} dB.',{m:String(md.pequenoSinal.rms).replace('.',','),p:String(md.pequenoSinal.max).replace('.',',')}))+'</p>'
   +lista('Fiel ao circuito',R.fiel)+lista('Aproximado',R.aproximado)+lista('Simplificado',R.simplificado,'mut')
   +'<div class="row"><button id="esw" class="pri">Colocar na pedaleira</button><button id="ess">Salvar na biblioteca</button><button id="ese">Exportar projeto</button><button id="esx">Exportar .fxlab</button></div>'; }
function passoGravar(){ const g=M.g; return '<div class="row"><button id="esvp">← Voltar</button></div><h3>Antes de gravar</h3><table class="es-t"><tr><th>Pedaleira</th><td>'+esc(fmt('{m} (o arquivo é montado só para ela)',{m:ALVO}))+'</td></tr><tr><th>Bloco</th><td>DST (lista de drives e distorções), como efeito seu</td></tr>'
   +'<tr><th>Lugar</th><td>Você escolhe na próxima tela qual efeito ele substitui. Todo preset que usa o efeito escolhido passa a tocar o novo.</td></tr><tr><th>Cópia</th><td>O projeto e o efeito ficam guardados neste computador antes de gravar.</td></tr><tr><th>Desfazer</th><td>'+esc(x.desfaz||'')+'</td></tr></table>'
   +'<p>Depois, o portão de qualidade mede o efeito e mostra o relatório antes de gravar.</p><div class="row"><button id="esgo" class="pri">Continuar</button></div>'; }
function passoLib(){ const L=M.lib||[]; return '<div class="row"><button id="esv">← Voltar</button></div><h3>Biblioteca de pedais</h3>'+(L.length?'<table class="es-t">'+L.map((p,i)=>'<tr><td><b>'+esc(p.nome)+'</b><br><small>'+esc(new Date(p.quando).toLocaleString())+'</small></td><td>'+esc(p.relatorio?p.relatorio.nomeFamilia:'')+'</td><td><button data-lo="'+i+'" class="pri">Abrir</button><button data-le="'+i+'">Exportar</button><button data-ld="'+i+'">Apagar</button></td></tr>').join('')+'</table>':'<p>Nenhum pedal salvo ainda.</p>'); }
function tela(){ if(!el||fim) return; const ae=document.activeElement&&document.activeElement.id;
  HTMLUI.montar(el, M.ocup?'<p>'+esc(M.ocup)+'</p><div class="bar"><i style="width:100%"></i></div>':M.passo==='foto'?passoFoto():M.passo==='ilegivel'?passoIlegivel():M.passo==='conferir'?passoConferir():M.passo==='naocomp'?passoNaoComprovado():M.passo==='pedal'?passoPedal():M.passo==='gravar'?passoGravar():passoLib());
  liga(); if(M.passo==='foto') mostraFoto(); if(ae){ const z=q('#'+ae); if(z) z.focus({preventScroll:true}); } }
const vai=f=>Promise.resolve().then(f).catch(e=>{ M.ocup=''; x.toast('Erro: '+e.message,true); tela(); });
async function ocupado(t,f){ M.ocup=t; tela(); await new Promise(r=>setTimeout(r,30)); try{ return await f(); } finally{ M.ocup=''; } }
// ---- arquivo
async function abreArquivo(f){ if(!f) return; const u=new Uint8Array(await f.arrayBuffer()), pdf=/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name), mime=pdf?'application/pdf':/png$/i.test(f.type)?'image/png':/webp$/i.test(f.type)?'image/webp':'image/jpeg';
  if(u.length>20e6) throw Error('o arquivo passa de 20 MB. Recorte a foto ou diminua o PDF'); M.foto={nome:f.name,mime,b64:b64(u)}; Object.assign(M,{img:null,rot:0,ang:0,con:1,corte:null,sel:null});
  if(!pdf) M.img=await carrega('data:'+mime+';base64,'+M.foto.b64); tela(); }
/** O que vai para a IA: a foto com os ajustes (JPEG, até 3000 px) ou o PDF inteiro. */
function paraLer(){ if(!M.img) return {mime:M.foto.mime,b64:M.foto.b64}; const d=desenha(3000).toDataURL('image/jpeg',.92); return {mime:'image/jpeg',b64:d.slice(d.indexOf(',')+1)}; }
async function le(){ if(!chave()) return x.toast('Escolha a sua IA, cole a chave e clique em Guardar, ou digite a lista de peças.',true); const ctl=new AbortController();
  const L=await ocupado(fmt('Lendo o esquema com {n} (sua chave)…',{n:ia().nome}),()=>S.ler(Object.assign({prov:ia().prov,chave:ia().chave,modelo:ia().modelo,endereco:ia().endereco,sinal:ctl.signal},paraLer()))); M.leitura=L; M.net=L.net;
  if(L.legibilidade<.6||!L.net.componentes.length){ M.passo='ilegivel'; return tela(); } M.passo='conferir'; tela(); }
// ---- conferencia: edicao da lista
function muda(i,k,v){ const c=M.net.componentes[i]; if(!c) return; if(k==='nos') c.nos=String(v).split(/[,;\s]+/).filter(Boolean); else if(k==='conferido') c.conferido=!!v; else if(k==='tipo'){ c.tipo=v; } else c[k]=v; if(k!=='conferido') c.conferido=true; }
// ---- ouvir: o mesmo som seco nos dois lados, no mesmo volume
const A={ctx:null,a:null,b:null,on:false,com:true,t:0,g:0};
function para(){ A.on=false; for(const n of [A.a,A.b]) if(n) try{ n.s.stop(); }catch(e){ if(e.name!=='InvalidStateError') AVISOS.erro('Não consegui parar o áudio.',e); } A.a=A.b=null; }
function no(y,vol,em){ const c=A.ctx, n=y.length>>1, B=c.createBuffer(2,n,44100); for(let ch=0;ch<2;ch++){ const d=B.getChannelData(ch); for(let i=0;i<n;i++) d[i]=y[2*i+ch]; } const s=c.createBufferSource(), g=c.createGain(); s.buffer=B; s.loop=true; g.gain.value=vol; s.connect(g).connect(c.destination); s.start(0,em); return {s,g}; }
async function toca(){ const z=++A.g; if(!A.ctx) A.ctx=new (window.AudioContext||window.webkitAudioContext)({sampleRate:44100}); if(A.ctx.state==='suspended') A.ctx.resume();
  const seco=E.guitarra(), y=await E.tocar(M.g.receita,seco), Lw=VOL.mede(VOL.separa(y),44100).forte, Ld=VOL.mede(VOL.separa(seco),44100).forte, k=Number.isFinite(Lw)&&Number.isFinite(Ld)?Math.pow(10,(Lw-Ld)/20):1, d=new Float32Array(seco.length);
  for(let i=0;i<d.length;i++) d[i]=Math.max(-1,Math.min(1,seco[i]*k)); if(z!==A.g||!A.on) return; const dur=seco.length/88200, novo=!A.a; if(novo) A.t=A.ctx.currentTime; const em=(A.ctx.currentTime-A.t)%dur;
  const va=A.a; A.a=no(d,A.com?0:.8,em); if(va) va.s.stop(); const vb=A.b; A.b=no(y,A.com?.8:0,em); if(vb) vb.s.stop(); }
function troca(){ const t=A.ctx&&A.ctx.currentTime; if(A.a) A.a.g.gain.setTargetAtTime(A.com?0:.8,t,.01); if(A.b) A.b.g.gain.setTargetAtTime(A.com?.8:0,t,.01); }
/** Legibilidade que vai para o portão: a da foto; se a foto estava ruim, a parte das peças que você conferiu (digitada a mão = 1). */
function legivel(){ const L=M.leitura; if(!L) return 1; if(L.legibilidade>=.6) return L.legibilidade; const C=M.net.componentes; return C.length?Math.round(100*C.filter(c=>c.conferido).length/C.length)/100:0; }
// ---- biblioteca: projetos neste computador (com a foto, a lista conferida, o relatorio e a receita)
const PFX='esquema:', id=()=>'p'+Date.now().toString(36);
async function lib(){ if(!x.db) return []; const L=[]; for(const k of await x.db.chaves('arq').catch(()=>[])) if(String(k).startsWith(PFX)){ const v=await x.db.le('arq',k).catch(()=>null); if(v) L.push(Object.assign({chave:k},v)); } return L.sort((a,b)=>b.quando-a.quando); }
function projetoAtual(){ const p=S.projeto({nome:M.g?M.g.receita.nome:M.nome,bloco:M.bloco,foto:M.foto,leitura:M.leitura,net:M.net,gerado:M.g}); p.quando=Date.now(); p.modelo=ALVO; return p; }
async function salva(){ if(!x.db) throw Error('este computador não deixa guardar projetos'); const p=projetoAtual(); M.id=M.id||id(); await x.db.poe('arq',PFX+M.id,p); return p; }
const arq=s=>String(s||'pedal').replace(/[^\w -]/g,'').trim()||'pedal';
function abreProjeto(p){ const j=S.importa(p); Object.assign(M,{bloco:j.bloco||'drive',foto:j.foto,leitura:j.leitura,net:j.net,g:null,img:null,corte:null,nome:j.nome,id:p.chave?p.chave.slice(PFX.length):null}); if(j.foto&&!/pdf/.test(j.foto.mime)) return carrega('data:'+j.foto.mime+';base64,'+j.foto.b64).then(i=>{ M.img=i; }); }
async function gera(aprox){ const g=await ocupado('Montando o pedal a partir do circuito…',()=>S.gera(M.net,{aproximar:!!aprox,nome:M.nome})); M.g=g; M.passo='pedal'; tela(); }
function liga(){ const on=(s,f)=>{ const e=q(s); if(e) e.onclick=()=>vai(f); };
  const b=q('#esb'); if(b) b.onchange=()=>{ M.bloco=b.value; tela(); };
  const z=q('#esz'); if(z){ const pega=()=>vai(async()=>{ const [f]=await x.pick('image/png,image/jpeg,image/webp,application/pdf,.pdf'); await abreArquivo(f); }); z.onclick=pega; z.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); pega(); } };
    z.ondragover=e=>{ e.preventDefault(); z.classList.add('on'); }; z.ondragleave=()=>z.classList.remove('on'); z.ondrop=e=>{ e.preventDefault(); z.classList.remove('on'); vai(()=>abreArquivo(e.dataTransfer.files[0])); }; }
  on('#esr1',()=>{ M.rot=(M.rot+270)%360; M.corte=null; tela(); }); on('#esr2',()=>{ M.rot=(M.rot+90)%360; M.corte=null; tela(); });
  const ang=q('#esa'); if(ang) ang.onchange=()=>{ M.ang=+ang.value; M.corte=null; tela(); }; const ct=q('#esc2'); if(ct) ct.onchange=()=>{ M.con=+ct.value; tela(); };
  on('#esk',()=>{ if(!M.sel) return; const c=M.corte||{x:0,y:0,w:1,h:1}, [sx,sy,sw,sh]=M.sel; M.corte={x:c.x+sx*c.w,y:c.y+sy*c.h,w:sw*c.w,h:sh*c.h}; M.sel=null; tela(); }); on('#esk0',()=>{ M.corte=null; tela(); });
  if(q('#iapv')) x.ia.ligaCfg(el,tela);
  on('#esl',le); on('#esv',()=>{ M.passo='foto'; tela(); }); on('#esc0',()=>{ M.passo='conferir'; tela(); });
  on('#esm',()=>{ if(!M.net) M.net={alimentacao:9,componentes:[]}; M.leitura=M.leitura||null; M.passo='conferir'; tela(); });
  on('#esp',async()=>{ const [f]=await x.pick('.json,application/json'); if(!f) return; await abreProjeto(JSON.parse(await f.text())); M.passo='conferir'; tela(); });
  on('#esbib',async()=>{ M.lib=await lib(); M.passo='lib'; tela(); });
  el.querySelectorAll('[data-c]').forEach(e=>{ e.onchange=()=>{ muda(+e.dataset.c,e.dataset.k,e.type==='checkbox'?e.checked:e.value); tela(); }; });
  el.querySelectorAll('[data-tira]').forEach(e=>e.onclick=()=>{ M.net.componentes.splice(+e.dataset.tira,1); tela(); });
  on('#esadd',()=>{ M.net.componentes.push({ref:'',tipo:'R',valor:'',nos:[]}); tela(); }); const vc=q('#esvcc'); if(vc) vc.onchange=()=>{ M.net.alimentacao=+vc.value; tela(); };
  on('#esj',()=>{ M.json=!M.json; tela(); }); on('#estxa',()=>{ let j; try{ j=JSON.parse(q('#estx').value); }catch(e){ throw Error('o texto não é um JSON válido'); } M.net={nome:M.net.nome,alimentacao:(j&&j.alimentacao)??M.net.alimentacao,componentes:Array.isArray(j)?j:j.componentes||[]}; M.json=false; tela(); });
  on('#esg',async()=>{ try{ await gera(false); }catch(e){ if(e.code==='naoComprovado'){ M.nc=e.familia; M.passo='naocomp'; return tela(); } throw e; } });
  on('#esap',()=>gera(true)); on('#esvc',()=>{ para(); M.passo='conferir'; tela(); }); on('#esvc2',()=>{ M.passo='conferir'; tela(); });
  const nm=q('#esn'); if(nm) nm.onchange=()=>{ M.nome=E.ascii(nm.value,16); M.g.receita.nome=M.nome||M.g.receita.nome; };
  el.querySelectorAll('[data-kn]').forEach(e=>e.oninput=()=>{ const k=M.g.receita.knobs[e.dataset.kn]; k.valor=+e.value; e.parentNode.querySelector('output').textContent=String(k.valor).replace('.',','); clearTimeout(A.w); A.w=setTimeout(()=>{ if(A.on) toca(); },120); });
  on('#eso',async()=>{ if(A.on) para(); else{ A.on=true; A.com=true; await toca(); } tela(); }); on('#esab',()=>{ A.com=!A.com; troca(); q('#esab').textContent=A.com?'Ouvindo o pedal':'Ouvindo sem o pedal, no mesmo volume'; });
  on('#ess',async()=>{ await salva(); if(x.guarda&&M.g) x.guarda(M.g.receita); x.toast(M.g?'Pedal guardado em “Guardados por você”, na tela de efeitos. Nada mudou na pedaleira.':'Projeto salvo na biblioteca deste computador.'); });
  on('#ese',()=>{ x.saveFile(arq(M.g.receita.nome)+'.pedal.json',new TextEncoder().encode(S.exporta(projetoAtual()))); x.toast('Projeto guardado em Downloads. Ele abre igual no Windows e no Mac.'); });
  on('#esx',()=>{ x.saveFile(arq(M.g.receita.nome)+'.fxlab',E.montar(M.g.receita)); x.toast('Efeito guardado em Downloads.'); });
  on('#esw',()=>{ para(); M.passo='gravar'; tela(); }); on('#esvp',()=>{ M.passo='pedal'; tela(); });
  on('#esgo',async()=>{ await salva(); if(x.guarda) x.guarda(M.g.receita); const g=M.g, r=g.receita, esq=S.paraPortao(M.net,g,legivel()); fecha(null); await x.instala(r.nome,E.montar(r),'pedal',r,esq); });
  el.querySelectorAll('[data-lo]').forEach(e=>e.onclick=()=>vai(async()=>{ await abreProjeto(M.lib[e.dataset.lo]); M.passo='conferir'; tela(); }));
  el.querySelectorAll('[data-le]').forEach(e=>e.onclick=()=>{ const p=M.lib[e.dataset.le], c=Object.assign({},p); delete c.chave; x.saveFile(arq(p.nome)+'.pedal.json',new TextEncoder().encode(S.exporta(c))); x.toast('Projeto guardado em Downloads.'); });
  el.querySelectorAll('[data-ld]').forEach(e=>e.onclick=()=>vai(async()=>{ const p=M.lib[e.dataset.ld]; await x.db.tira('arq',p.chave); M.lib=await lib(); tela(); x.toast(fmt('“{n}” saiu da biblioteca.',{n:p.nome})); })); }
/** o: {bloco} (de Criar/Importar). */
async function abrir(o){ o=o||{}; if(o.bloco) M.bloco=BL.some(b=>b[0]===o.bloco)?o.bloco:'outro'; if(M.passo==='gravar') M.passo='pedal'; fim=false;
  await x.dlg({title:'Pela foto do esquemático',html:'<div id="esq"></div>',buttons:[['Fechar',null]],open:(bd,done)=>{ el=bd.querySelector('#esq'); fecha=done; tela(); }}); fim=true; para(); el=null; }
return {abrir,M,abreArquivo,muda,passoConferir:()=>passoConferir(),lib};
};
