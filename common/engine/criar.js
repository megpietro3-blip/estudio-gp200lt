/* criar.js - "Criar/Importar": a pessoa escolhe o bloco, pede o som, e a pedaleira recebe. Sem DOM. Igual nos dois programas.
   Aqui ficam: a lista de blocos, a leitura de qualquer arquivo (pelo conteudo, nao pela extensao), o cliente do TONE3000 (API oficial v1, OAuth com PKCE)
   e a conferencia antes de gravar. Quem grava e o mesmo codigo dos botoes NAM e IR. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.CRIAR=f(); })(typeof self!=='undefined'?self:this,function(){
'use strict';
// familias da pedaleira, na ordem do core.js
const PRE=0, WAH=1, DST=2, AMP=3, NR=4, CAB=5, EQ=6, MOD=7, DLY=8, RVB=9, VOL=10, NAM=11;
/* Blocos que a pessoa pode pedir. f: blocos da pedaleira onde o som entra (o primeiro e o normal). rotas: nam (captura), ir (caixa), vfx (efeito proprio),
   preset (blocos de fabrica, pela IA de timbres). gears/formato: filtro do TONE3000. motor: grupo de lugares para um efeito proprio (instala.js). */
const BLOCOS=[
 {id:'amp',nome:'Amplificador',dica:'O coração do timbre: limpo, crunch ou distorcido.',f:[AMP],rotas:['nam','preset'],gears:'amp_amp-cab',formato:'nam'},
 {id:'cab',nome:'Caixa / IR',dica:'A caixa e o microfone, em um arquivo de resposta (IR).',f:[CAB],rotas:['ir'],gears:'cab',formato:'ir'},
 {id:'dist',nome:'Distorção',dica:'Pedal de distorção, do rock ao metal.',f:[DST],rotas:['nam','vfx','preset'],gears:'pedal',formato:'nam',motor:'pedal'},
 {id:'drive',nome:'Drive / overdrive',dica:'Saturação leve, de transparente a crunch.',f:[DST,PRE],rotas:['nam','vfx','preset'],gears:'pedal',formato:'nam',motor:'pedal'},
 {id:'fuzz',nome:'Fuzz',dica:'Saturação de transistor, cheia e áspera.',f:[DST],rotas:['nam','vfx','preset'],gears:'pedal',formato:'nam',motor:'pedal'},
 {id:'boost',nome:'Boost',dica:'Mais volume ou mais ganho na entrada.',f:[PRE,DST],rotas:['nam','vfx','preset'],gears:'pedal',formato:'nam',motor:'pedal'},
 {id:'comp',nome:'Compressor',dica:'Iguala as notas e dá sustain.',f:[PRE],rotas:['vfx','preset'],motor:'livre'},
 {id:'eq',nome:'Equalizador',dica:'Corta ou realça faixas de frequência.',f:[EQ],rotas:['vfx','preset'],motor:'grave'},
 {id:'gate',nome:'Noise gate',dica:'Corta o chiado quando você para de tocar.',f:[NR],rotas:['vfx','preset'],motor:'livre'},
 {id:'wah',nome:'Wah',dica:'Filtro que abre e fecha, no pedal de expressão.',f:[WAH],rotas:['vfx','preset'],motor:'livre'},
 {id:'mod',nome:'Modulação',dica:'Chorus, flanger, phaser, tremolo, vibrato.',f:[MOD],rotas:['vfx','preset'],motor:'livre'},
 {id:'delay',nome:'Delay',dica:'Eco: digital, analógico, fita.',f:[DLY],rotas:['vfx','preset'],motor:'eco'},
 {id:'reverb',nome:'Reverb',dica:'Sala, placa, mola, ambiente.',f:[RVB],rotas:['vfx','preset'],motor:'sala'},
 {id:'pitch',nome:'Pitch / oitavador',dica:'Oitava, harmonia ou afinação mais baixa.',f:[MOD,PRE],rotas:['vfx','preset'],motor:'livre'},
 {id:'synth',nome:'Synth / filtro',dica:'Filtro de envelope e sons de sintetizador.',f:[MOD,WAH],rotas:['vfx','preset'],motor:'livre'},
 {id:'vol',nome:'Volume / utilidade',dica:'Volume, pan, divisão e outros utilitários.',f:[VOL],rotas:['vfx','preset'],motor:'livre'},
 {id:'combo',nome:'Pedal combinado',dica:'Mais de um estágio junto: amp + caixa, drive + gate + EQ, wah + fuzz.',f:[AMP,DST,PRE],rotas:['nam','preset','vfx'],gears:'amp-cab_pedal',formato:'nam',motor:'pedal'}];
const bloco=id=>BLOCOS.find(b=>b.id===id)||null;

// ---- leitura de arquivo pelo conteudo
const dec=new TextDecoder();
const u32=(u,o)=>(u[o]|u[o+1]<<8|u[o+2]<<16|u[o+3]<<24)>>>0, txt4=(u,o)=>String.fromCharCode(u[o],u[o+1],u[o+2],u[o+3]);
/** Cabecalho de um WAV, sem ler o audio. */
function wavInfo(u){ if(u.length<44||txt4(u,0)!=='RIFF'||txt4(u,8)!=='WAVE') return null; const v=new DataView(u.buffer,u.byteOffset,u.byteLength); let p=12, w=null;
  while(p+8<=u.length){ const id=txt4(u,p), sz=v.getUint32(p+4,true), b=p+8; if(id==='fmt '&&sz>=16&&b+16<=u.length) w={fmt:v.getUint16(b,true),ch:v.getUint16(b+2,true),rate:v.getUint32(b+4,true),bits:v.getUint16(b+14,true),align:v.getUint16(b+12,true)};
    else if(id==='data'&&w){ const n=Math.min(sz,u.length-b); w.frames=w.align?Math.floor(n/w.align):0; w.ms=w.rate?w.frames/w.rate*1000:0; return w; } p=b+sz+(sz&1); } return w&&w.frames!==undefined?w:null; }
const ms=x=>x<10?x.toFixed(1).replace('.',','):String(Math.round(x));
/* O que o NAM diz de si. gear_type: amp, pedal, pedal_amp, amp_cab, amp_pedal_cab, preamp, studio (metadados do NAM). */
const COM_CAB=/cab/i;
function namInfo(j){ const md=j.metadata&&typeof j.metadata==='object'?j.metadata:{}, subs=j.config&&Array.isArray(j.config.submodels)?j.config.submodels.map(s=>s&&s.model).filter(Boolean):[];
  const lite=m=>!!m&&m.architecture==='WaveNet'&&Array.isArray(m.weights)&&m.weights.length===1871, temLite=lite(j)||subs.some(lite), sr=+((subs.find(lite)||{}).sample_rate||j.sample_rate||0);
  const gt=String(md.gear_type||'').toLowerCase(), nome=[md.gear_make,md.gear_model].filter(x=>typeof x==='string'&&x.trim()).join(' ')||(typeof md.name==='string'?md.name:'');
  return {lite:temLite&&(!sr||sr===48000),sr,arq:j.architecture,gear:gt,nome:nome.slice(0,60),autor:typeof md.modeled_by==='string'?md.modeled_by.slice(0,60):'',tom:typeof md.tone_type==='string'?md.tone_type:'',loud:Number.isFinite(+md.loudness)&&md.loudness!==null&&md.loudness!==''?+md.loudness:null,comCab:COM_CAB.test(gt)}; }
const sugereNam=g=>/pedal/.test(g)&&!/amp/.test(g)?['drive','dist','fuzz','boost']:/amp/.test(g)&&/pedal/.test(g)?['combo','amp']:/cab/.test(g)?['amp','combo']:['amp','drive','dist'];
/* Helix .hlx: {data:{tone:{dsp0,dsp1,...},meta:{name}}}. AIDA-X .aidax/.json: {model_data:{...},state_dict:{...}}. */
const ehHlx=j=>!!(j&&j.data&&typeof j.data==='object'&&j.data.tone&&typeof j.data.tone==='object'&&(j.data.tone.dsp0||j.data.tone.dsp1));
const ehAida=j=>!!(j&&j.model_data&&typeof j.model_data==='object'&&j.state_dict&&typeof j.state_dict==='object');
function hlxResumo(j){ const t=j.data.tone, blocos=[]; for(const d of ['dsp0','dsp1']){ const x=t[d]; if(!x||typeof x!=='object') continue; for(const k of Object.keys(x)) if(/^block\d+$/.test(k)&&x[k]&&typeof x[k]==='object'&&typeof x[k]['@model']==='string') blocos.push(x[k]['@model']); }
  const nm=j.data.meta&&typeof j.data.meta.name==='string'?j.data.meta.name:''; return {nome:nm.slice(0,40),blocos:blocos.slice(0,32),snaps:Object.keys(t).filter(k=>/^snapshot\d+$/.test(k)).length}; }
/* modelo: 'lt' ou 'gp200'. unzip: async (bytes) -> {nome:bytes} (PACOTE.unzip). Devolve {tipo,rotulo,resumo,destino,blocos,avisos,erro,itens}.
   destino: o que o programa ja sabe gravar (nam, ir, prst, pacote, efeito, hlx = convertido pelo helix.js); null = so explica. */
async function identifica(nome,u,o){ o=o||{}; nome=String(nome||''); const r=(tipo,rotulo,x)=>Object.assign({tipo,rotulo,nome,tamanho:u.length,resumo:'',destino:null,blocos:[],avisos:[],erro:null},x||{});
  if(!u||!u.length) return r('vazio','Arquivo vazio',{erro:'o arquivo está vazio'});
  if(u.length>64e6) return r('grande','Arquivo grande demais',{erro:'o arquivo passa de 64 MB; nada do que a pedaleira usa é tão grande'});
  if(u[0]===0x50&&u[1]===0x4B&&u[2]===3&&u[3]===4){ let Z=null; try{ Z=o.unzip?await o.unzip(u):null; }catch(e){ return r('zip','ZIP',{erro:e.message}); }
    if(!Z) return r('zip','ZIP',{erro:'não consegui abrir o .zip aqui'});
    if(Z['pacote.json']&&Z['preset.prst']) return r('pacote','Preset completo',{destino:'pacote',resumo:'Preset com as cenas e os NAMs, IRs e efeitos que ele usa.'});
    const itens=[]; for(const [n,d] of Object.entries(Z).slice(0,40)){ if(/(^|\/)\.|__MACOSX/.test(n)) continue; const i=await identifica(n.split('/').pop(),d,{...o,unzip:null}); i.caminho=n; i.dados=d; itens.push(i); }
    const ok=itens.filter(i=>i.destino), fora=itens.length-ok.length; return r('zip','Arquivo ZIP',{itens,resumo:'Arquivos: '+itens.length+'. Vão para a pedaleira: '+ok.length+(fora?'. Ficam de fora: '+fora:'')+'.',erro:itens.length?null:'o .zip está vazio'}); }
  const w=wavInfo(u); if(w){ const desc=w.rate+' Hz · '+(w.fmt===3?'float':w.bits+' bits')+' · '+(w.ch===1?'mono':w.ch===2?'estéreo':w.ch+' canais')+' · '+(w.ms>=1000?(w.ms/1000).toFixed(1).replace('.',',')+' s':ms(w.ms)+' ms');
    if(w.ms<=1500) return r('ir','IR (resposta de caixa)',{destino:'ir',blocos:['cab'],resumo:desc,wav:w,avisos:[w.ms>23.3?'A pedaleira usa só os primeiros 23 ms. O resto do arquivo fica de fora.':'',w.rate!==44100?'É convertido para 44,1 kHz ao gravar.':'',w.ch===2?'Estéreo: a pedaleira usa só o canal esquerdo.':''].filter(Boolean)});
    return r('audio','Áudio',{resumo:desc,wav:w,blocos:['amp','drive','dist'],avisos:['Um áudio não entra direto na pedaleira. Com um par seco e processado dá para treinar uma captura NAM; com uma música, a IA de timbres monta um preset parecido.']}); }
  if(u.length===1224&&txt4(u,0)==='TSRP') return r('prst','Preset .prst',{destino:'prst',resumo:'Preset exportado pelo programa da Valeton ou por este.'});
  if(u.length>=1080&&u32(u,0)===0x314c5846) return r('efeito','Efeito próprio .fxlab',{destino:'efeito',blocos:['delay','reverb','dist','mod'],resumo:'Efeito criado com a IA ou com o ToneFX.'});
  let j=null; const ini=u.subarray(0,64).findIndex(c=>c>32&&c!==0xEF&&c!==0xBB&&c!==0xBF);
  if(ini>=0&&(u[ini]===0x7B||u[ini]===0x5B)&&u.length<=40e6){ try{ j=JSON.parse(dec.decode(u)); }catch(e){ j=null; } }
  if(j&&typeof j==='object'){
    if(j.format==='vfx') return r('efeito','Efeito .vfx (ToneFX)',{destino:'efeito',blocos:['delay','reverb','dist','mod'],resumo:'Formato aberto do ToneFX VFX.'});
    if(typeof j.architecture==='string'){ const n=namInfo(j), bl=sugereNam(n.gear); const res=[n.nome,n.autor?'por '+n.autor:'',n.gear?'tipo '+n.gear:'',n.loud!==null?'volume '+n.loud.toFixed(1).replace('.',',')+' dB':''].filter(Boolean).join(' · ');
      // o importador do programa tem a palavra final (confere camadas e canais, e acha a Lite dentro de um arquivo A2): o que ele recusa nao aparece como pronto
      if(o.namPick){ let msg=null; try{ o.namPick(dec.decode(u),nome); }catch(e){ msg=String(e&&e.message||e); } n.lite=!msg; if(msg) return r('nam','Captura NAM',{blocos:bl,nam:n,resumo:res,erro:msg}); }
      if(!n.lite) return r('nam','Captura NAM',{blocos:bl,nam:n,resumo:res,erro:n.sr&&n.sr!==48000?'esta captura foi feita em '+n.sr+' Hz; a pedaleira só roda capturas de 48 kHz':'esta captura não é A2 Lite (a pedaleira só roda A2 Lite de 48 kHz). Procure a versão A2 dela, que traz a Lite junto'});
      return r('nam','Captura NAM A2 Lite',{destino:'nam',blocos:bl,nam:n,resumo:res,avisos:n.comCab?['Esta captura já inclui a caixa. Desligue o bloco CAB, ou o som fica com duas caixas.']:[]}); }
    if(ehHlx(j)){ const h=hlxResumo(j); return r('hlx','Preset do Helix (.hlx)',{hlx:h,destino:h.blocos.length?'hlx':null,resumo:(h.nome?'“'+h.nome+'” · ':'')+h.blocos.length+' blocos'+(h.snaps?' · '+h.snaps+' snapshots':''),avisos:['O programa lê a cadeia do Helix e monta o preset mais próximo com os blocos da pedaleira.']}); }
    if(ehAida(j)){ const m=j.model_data; return r('aidax','Modelo AIDA-X',{resumo:[typeof m.model==='string'?m.model:'',m.hidden_size?m.hidden_size+' unidades':'',m.sample_rate?m.sample_rate+' Hz':''].filter(Boolean).join(' · '),blocos:['amp','drive'],avisos:['Um modelo AIDA-X não roda na GP-200. Dá para procurar o mesmo equipamento como NAM no TONE3000, ou recriar o som com uma captura ou com um efeito próprio.']}); }
    return r('json','Arquivo JSON',{erro:'não reconheci este JSON: não é NAM, .vfx, Helix nem AIDA-X'}); }
  return r('desconhecido','Arquivo desconhecido',{erro:'não reconheci este arquivo'+(/\.\w+$/.test(nome)?' ('+nome.split('.').pop()+')':'')+'. A pedaleira usa .nam (A2 Lite), .wav (IR), .prst, preset completo (.zip), .fxlab e .vfx'}); }

// ---- TONE3000 (https://www.tone3000.com/api). O login acontece no navegador do sistema; o programa nunca ve a senha.
const T3K_SITE='https://www.tone3000.com', T3K_API=T3K_SITE+'/api/v1';
// Chave publica do projeto (t3k_pub_...), criada em Settings > API Keys no TONE3000. Vazia = so o caminho manual (abrir o site e arrastar o arquivo).
const T3K_CHAVE='t3k_pub_9ESSIxofY35JAIXUV-SSVFyr2trlmCOz';
const LICENCA={t3k:'Licença do TONE3000: uso pessoal, veja os termos no site','cc-by':'CC BY: pode usar, citando o autor','cc-by-sa':'CC BY-SA: pode usar, citando o autor e mantendo a licença','cc-by-nc':'CC BY-NC: pode usar, sem fins comerciais','cc-by-nc-sa':'CC BY-NC-SA: sem fins comerciais, mantendo a licença','cc-by-nd':'CC BY-ND: pode usar, sem modificar','cc-by-nc-nd':'CC BY-NC-ND: sem fins comerciais e sem modificar',cco:'CC0: domínio público'};
const b64url=u=>{ let s=''; for(const c of u) s+=String.fromCharCode(c); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
/** Par do PKCE (S256). cr: crypto (window.crypto ou require('crypto').webcrypto). */
async function pkce(cr){ const v=b64url(cr.getRandomValues(new Uint8Array(32))), h=new Uint8Array(await cr.subtle.digest('SHA-256',new TextEncoder().encode(v))); return {verifier:v,challenge:b64url(h),state:b64url(cr.getRandomValues(new Uint8Array(16)))}; }
function autoriza({chave,volta,challenge,state,prompt,toneId,bl}){ if(!/^t3k_pub_[\w-]+$/.test(chave||'')) throw Error('falta a chave pública do TONE3000');
  const q=new URLSearchParams({client_id:chave,redirect_uri:volta,response_type:'code',code_challenge:challenge,code_challenge_method:'S256',state}); if(prompt) q.set('prompt',prompt); if(prompt==='load_tone'&&toneId) q.set('tone_id',String(toneId));
  const b=bl&&bloco(bl); if(b&&b.gears){ q.set('gears',b.gears); q.set('format',b.formato); if(b.formato==='nam') q.set('architecture','2'); } return T3K_API+'/oauth/authorize?'+q; }
const erroT3K=async(r,o)=>{ let j=null; try{ j=await r.json(); }catch(e){} const m=j&&(j.error_description||j.message||j.error); return Object.assign(Error((r.status===429?'o TONE3000 pediu para esperar um pouco. Tente de novo em um minuto':r.status===401?'o login no TONE3000 venceu. Entre de novo':r.status===403?'o TONE3000 não liberou este download para o programa. Baixe pelo site e arraste o arquivo aqui':(o||'o TONE3000 respondeu com erro')+(m?' ('+String(m).slice(0,120)+')':''))+' (HTTP '+r.status+')'+(r.status>=500?'. Tente de novo em alguns minutos':'')),{status:r.status}); };
/** Troca o codigo da volta do login por tokens. */
async function token(fx,{chave,code,verifier,volta,refresh}){ const b=new URLSearchParams(refresh?{grant_type:'refresh_token',refresh_token:refresh,client_id:chave}:{grant_type:'authorization_code',code,code_verifier:verifier,redirect_uri:volta,client_id:chave});
  const r=await fx(T3K_API+'/oauth/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:b.toString()}); if(!r.ok) throw await erroT3K(r,'o TONE3000 não aceitou o login'); const j=await r.json();
  if(!j.access_token) throw Error('o TONE3000 não mandou o acesso'); return {access:j.access_token,refresh:j.refresh_token||refresh||null,vence:Date.now()+1000*Math.max(60,+j.expires_in||3600)}; }
const tom=t=>({id:t.id,titulo:String(t.title||'').slice(0,80),autor:t.user?String(t.user.display_name||t.user.username||'').slice(0,40):'',licenca:t.license||'',licencaTexto:LICENCA[t.license]||'Licença não informada: confira no site antes de usar',
  gear:t.gear||'',formato:t.format||'',tamanhos:Array.isArray(t.sizes)?t.sizes:[],imagem:Array.isArray(t.images)&&typeof t.images[0]==='string'?t.images[0]:'',url:typeof t.url==='string'&&t.url.indexOf(T3K_SITE+'/')===0?t.url:T3K_SITE+'/tones/'+t.id,
  baixados:+t.downloads_count||0,a2:+t.a2_models_count||0,irs:+t.irs_count||0});
/** Busca filtrada pelo bloco. Para NAM, so A2 no tamanho Lite, que e o que a pedaleira roda. */
async function busca(fx,acesso,{texto,bl,pagina}){ const b=bloco(bl)||bloco('amp'), q=new URLSearchParams({query:String(texto||'').slice(0,120),page:String(pagina||1),page_size:'12'}); if(b.gears) q.set('gears',b.gears); q.set('format',b.formato||'nam'); if((b.formato||'nam')==='nam'){ q.set('architecture','2'); q.set('sizes','lite'); }
  const r=await fx(T3K_API+'/tones/search?'+q,{headers:{Authorization:'Bearer '+acesso}}); if(!r.ok) throw await erroT3K(r,'a busca no TONE3000 falhou'); const j=await r.json(); return {lista:(Array.isArray(j.data)?j.data:[]).map(tom),total:+j.total||0,paginas:+j.total_pages||1}; }
async function detalhe(fx,acesso,id){ const r=await fx(T3K_API+'/tones/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+acesso}}); if(!r.ok) throw await erroT3K(r); return tom(await r.json()); }
/** Modelos de um tom. serve: o que a pedaleira roda (NAM A2 Lite ou IR). */
async function modelos(fx,acesso,id,formato){ const r=await fx(T3K_API+'/models?tone_id='+encodeURIComponent(id)+'&page_size=100',{headers:{Authorization:'Bearer '+acesso}}); if(!r.ok) throw await erroT3K(r); const j=await r.json();
  return (Array.isArray(j.data)?j.data:[]).filter(m=>m&&typeof m.model_url==='string'&&/^https:\/\//.test(m.model_url)).map(m=>({id:m.id,nome:String(m.name||'').slice(0,80),tamanho:m.size||'',arq:String(m.architecture_version||''),url:m.model_url,
    serve:formato==='ir'?m.architecture_version===null||m.architecture_version===undefined:String(m.architecture_version)==='2'&&/lite/i.test(String(m.size||''))})); }
async function baixa(fx,acesso,m){ const r=await fx(m.url,{headers:{Authorization:'Bearer '+acesso}}); if(!r.ok) throw await erroT3K(r,'o download falhou'); const u=new Uint8Array(await r.arrayBuffer()); if(u.length>64e6) throw Error('o arquivo é grande demais');
  const n=(decodeURIComponent(m.url.split('?')[0].split('/').pop()||'')||m.nome||'captura').replace(/[^\w .()-]/g,'_').slice(-80); return {nome:n,dados:u}; }
/** Numero do tom num link do TONE3000 (https://www.tone3000.com/tones/nome-123). Qualquer outro endereco: null. */
function linkTom(s){ let u; try{ u=new URL(String(s||'').trim()); }catch(e){ return null; } if(u.protocol!=='https:'||!/^(www\.)?tone3000\.com$/.test(u.hostname)) return null; const m=u.pathname.match(/^\/tones\/(?:[\w-]*?-)?(\d+)\/?$/); return m?m[1]:null; }
/** Busca no site (caminho manual, sem chave). */
const buscaSite=(texto,bl)=>{ const b=bloco(bl), q=new URLSearchParams(); if(texto) q.set('query',String(texto).slice(0,120)); if(b&&b.gears) q.set('gears',b.gears); if(b&&b.formato) q.set('format',b.formato); return T3K_SITE+'/search'+(String(q)?'?'+q:''); };

// ---- conferencia antes de gravar
const vazio=n=>!n;
/* item: resultado de identifica (+ autor/licenca/fonte se veio do TONE3000). ctx: {modelo:'lt'|'gp200', slots:{nam:[nome],ir:[nome]}, namNoPreset:bool, bloco:id}
   -> {ok, kind, slot, substitui, onde, avisos, erro} */
function confere(item,ctx){ ctx=ctx||{}; const b=bloco(ctx.bloco)||bloco(item.blocos&&item.blocos[0])||null, av=(item.avisos||[]).slice(), out=(x)=>Object.assign({ok:!x.erro,kind:null,slot:null,substitui:null,onde:'',avisos:av,erro:null,bloco:b&&b.id},x);
  if(item.erro) return out({erro:item.erro});
  if(item.destino==='nam'||item.destino==='ir'){ const k=item.destino, L=(ctx.slots&&ctx.slots[k])||[], n=k==='nam'?32:20, livre=L.length?L.findIndex(vazio):-1, slot=Number.isInteger(ctx.slot)?ctx.slot:livre>=0?livre:null;
    if(b&&k==='ir'&&b.id!=='cab') av.push('Um IR entra no bloco de caixa (CAB), não em '+b.nome+'.');
    if(b&&k==='nam'&&!b.rotas.includes('nam')) av.push('Uma captura NAM não serve para '+b.nome+'. Ela vai para o bloco de '+(item.blocos&&bloco(item.blocos[0])?bloco(item.blocos[0]).nome:'amplificador')+'.');
    if(k==='nam'&&ctx.namNoPreset) av.push('Cabe só 1 NAM por preset. Se o preset aberto já usa outro, este entra no lugar dele.');
    if(slot===null&&!L.length) av.push('Leia os slots da pedaleira para escolher onde gravar.');
    if(slot===null&&L.length) av.push('Todos os '+n+' slots estão ocupados: escolha qual substituir.');
    return out({kind:k,slot,substitui:slot!==null&&L[slot]?L[slot]:null,onde:(k==='nam'?'NAM ':'IR ')+(slot!==null?slot+1:'?')}); }
  if(item.destino==='prst'||item.destino==='pacote'||item.destino==='hlx') return out({kind:item.destino,onde:'preset aberto (só grava quando você salvar)'});
  if(item.destino==='efeito'){ if(ctx.modelo&&item.alvo&&item.alvo!==ctx.modelo) return out({erro:'este efeito foi feito para a outra pedaleira'}); return out({kind:'efeito',onde:'um dos lugares de efeito próprio'}); }
  return out({erro:'este tipo de arquivo ainda não vai direto para a pedaleira'}); }

return {BLOCOS,bloco,identifica,wavInfo,namInfo,hlxResumo,confere,T3K:{SITE:T3K_SITE,API:T3K_API,CHAVE:T3K_CHAVE,LICENCA,pkce,autoriza,token,busca,detalhe,modelos,baixa,linkTom,buscaSite},FAM:{PRE,WAH,DST,AMP,NR,CAB,EQ,MOD,DLY,RVB,VOL,NAM}};
});
