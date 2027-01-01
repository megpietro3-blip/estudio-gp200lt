// As IAs do programa (timbres, efeitos, banda) com respostas de mentira: consertos, palavras da pessoa, regras sem IA e a conversa pela rede. uso: node test/t_ia.js
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),T=require('../common/engine/timbre.js'),E=require('../common/engine/efeito.js'),B=require('../common/engine/banda.js');
let ok=0,bad=0;const t=(n,c,x)=>{c?ok++:(bad++,console.log('FALHA',n,x===undefined?'':JSON.stringify(x).slice(0,400)));};
const lanca=async f=>{try{await f();return null;}catch(e){return e;}};
const resp=(st,j)=>({ok:st<400,status:st,json:async()=>j}),srv=o=>resp(200,{texto:JSON.stringify(o)});
/** buscar de mentira: devolve as respostas em ordem e guarda o que foi pedido. Uma funcao na lista e chamada com o pedido. */
const rede=(...rs)=>{const f=async(u,x)=>{f.ped.push([u,x,JSON.parse(x.body)]);const z=rs[Math.min(f.ped.length-1,rs.length-1)];const r=typeof z==='function'?await z(u,x):z;if(r instanceof Error)throw r;return r;};f.ped=[];return f;};
const kn=(b,n)=>b.fl[T.visiveis(b.m).find(q=>q.n.trim()===n).s],bl=(x,f)=>x.blocos.find(b=>b.f===f),F=n=>T.FAM.indexOf(n);
(async()=>{
for(const [ap,dir] of [['lt','src'],['gp','gp200/src']]){const C=require('../'+dir+'/core.js'),cat=new C.Catalog(JSON.parse(fs.readFileSync(R+'/'+dir+'/catalog.json')));
 const valido=x=>{const p=C.parseData(C.fromPrst(T.branco()).data);T.montar(cat,p,x,true);const d=C.parseData(C.buildData(p,cat));return C.isPerm(d.chain)&&d.blocks.some((b,k)=>b.on&&cat.dec(k,b.id).f===3);};
 // ---- nomes quase certos
 t(ap+' nome com palavra a mais',(T.acha(cat,F('DLY'),'Pure Delay')||{}).n==='Pure'&&(T.acha(cat,F('RVB'),'Hall Reverb')||{}).n==='Hall');
 t(ap+' nome pela dica',(T.acha(cat,F('AMP'),'Marshall JCM800')||{}).n==='UK 800'&&(T.acha(cat,F('DST'),'Klon')||{}).n==='Penesas');
 t(ap+' um erro de letra',(T.acha(cat,F('AMP'),'Bellmann 59B')||{}).n==='Bellman 59B'&&(T.acha(cat,F('DST'),'Gren OD')||{}).n==='Green OD');
 t(ap+' inventado continua de fora',T.acha(cat,F('DST'),'Metal Monster 9000')===null&&T.acha(cat,F('AMP'),'UK 850')===null&&T.acha(cat,F('AMP'),'Mess DualN')===null);
 // ---- resposta quase certa vira certa
 const q=T.conferir(cat,{nome:'Teste',blocos:[{tipo:'Delay',modelo:'Pure',ajustes:'Mix=20; Time (ms)=450; Repeats=30'},{tipo:'DST',modelo:'COMP',ajustes:'Sustain=60'},{tipo:'amplifier',modelo:'UK 800',ajustes:'Gain=55; Mid=70; High=30; Low=40; Level=60'}]});
 const am=bl(q,3),dl=bl(q,8);t(ap+' tipo com nome comprido',dl&&dl.m.n==='Pure'&&kn(dl,'Time')===450&&kn(dl,'Feedback')===30,dl&&dl.fl);t(ap+' modelo no tipo errado vai para o certo',!!q.blocos.find(b=>b.f===0&&b.m.n==='COMP'));
 t(ap+' knobs com outros nomes',am&&kn(am,'Middle')===70&&kn(am,'Treble')===30&&kn(am,'Bass')===40&&kn(am,'Volume')===60,am&&am.fl);
 const sa=T.conferir(cat,{nome:'x',blocos:[{tipo:'DLY',modelo:'Pure',ajustes:'Mix=20'}]},'metal pesado');t(ap+' sem amp: poe um pelo pedido',bl(sa,3)&&['Mess DualM','EV 51','Eagle 120'].includes(bl(sa,3).m.n)&&sa.avisos.some(a=>/esqueceu/.test(a))&&valido(sa),sa.blocos.map(b=>b.m.n));
 t(ap+' sem amp e sem pedido: recusa',!!await lanca(()=>T.conferir(cat,{blocos:[{tipo:'DLY',modelo:'Pure'}]})));t(ap+' resposta vazia continua recusada',!!await lanca(()=>T.conferir(cat,{blocos:[]},'metal')));
 // ---- as palavras da pessoa valem mais
 const IA={nome:'Pesado',explicacao:'x',blocos:[{tipo:'NR',modelo:'Gate 1',ajustes:'Threshold=30'},{tipo:'DST',modelo:'Green OD',ajustes:'Gain=10'},{tipo:'AMP',modelo:'Mess DualM',ajustes:'Gain=66; Bass=44'},{tipo:'CAB',modelo:'Mess',ajustes:''},{tipo:'DLY',modelo:'Pure',ajustes:'Mix=20; Time=300'}]};
 const ped=(p,o=IA)=>T.respeita(cat,T.conferir(cat,JSON.parse(JSON.stringify(o)),p),p);
 let r=ped('quero um Marshall JCM800 com chorus e sem delay');t(ap+' amp citado ganha da IA',bl(r,3).m.n==='UK 800'&&kn(bl(r,3),'Gain')===66&&kn(bl(r,3),'Bass')===44,bl(r,3).m.n);t(ap+' chorus pedido entra',bl(r,7)&&/Chorus/.test(bl(r,7).m.n));t(ap+' sem delay sai',!bl(r,8));t(ap+' avisa o que mudou',r.avisos.length>=3,r.avisos);t(ap+' continua valido',valido(r));
 r=ped('rectifier bem pesado',{...IA,blocos:IA.blocos.map(b=>b.tipo==='AMP'?{...b,modelo:'Mess DualV'}:b)});t(ap+' amp da mesma familia fica',bl(r,3).m.n==='Mess DualV'&&!r.avisos.length,r.avisos);
 r=ped('limpo, delay de 450 ms');t(ap+' limpo tira a distorcao',!bl(r,2)&&kn(bl(r,3),'Gain')<=40);t(ap+' tempo escrito em ms',kn(bl(r,8),'Time')===450);
 r=ped('mais feedback no delay');t(ap+' "no delay" em portugues nao tira o delay',!!bl(r,8));r=ped('heavy metal with no delay');t(ap+' "with no delay" tira',!bl(r,8));r=ped('metal sin delay');t(ap+' espanhol tira',!bl(r,8));
 r=ped('metal sem chiado',{...IA,blocos:IA.blocos.filter(b=>b.tipo!=='NR')});t(ap+' "sem chiado" poe noise gate',!!bl(r,4));r=ped('menos eco');t(ap+' "menos eco" nao tira nem poe',!!bl(r,8)&&!r.avisos.length);
 r=ped('tube screamer na frente',{...IA,blocos:IA.blocos.filter(b=>b.tipo!=='DST')});t(ap+' pedal citado entra',bl(r,2)&&bl(r,2).m.n==='Green OD');
 t(ap+' dica no pedido',T.comDicas(cat,'som de 5150 com klon').includes('[AMP model: EV 51; DST model: Penesas]')&&T.comDicas(cat,'x'.repeat(500)).length<=400&&T.comDicas(cat,'y'.repeat(500)+' 5150').endsWith(']'));
 // ---- sem IA: regras do programa
 for(const p of ['Metal pesado e bem definido','Limpo com brilho e um pouco de eco','Solo cantado, com bastante sustain','Blues com drive leve','Fusion com distorção macia','Ambiente, bem espacial','punk','som de Marshall JCM800','crunch AC30 com tremolo','???']){const x=T.local(cat,p);t(ap+' sem IA: '+p,valido(x)&&x.blocos.length<=9&&/sem IA/.test(x.avisos[0])&&x.nome.length<=16,x.blocos.map(b=>b.m.n));}
 const me=T.local(cat,'Metal pesado e bem definido');t(ap+' sem IA: metal tem gate e ganho alto',!!bl(me,4)&&kn(bl(me,3),'Gain')>=70&&!bl(me,8));t(ap+' sem IA: eco pedido',!!bl(T.local(cat,'Limpo com brilho e um pouco de eco'),8));t(ap+' sem IA: amp citado',bl(T.local(cat,'som de Marshall JCM800'),3).m.n==='UK 800');
 const mu=T.local(cat,'menos agudo e mais grave',T.curto(me));t(ap+' sem IA: mudanca',kn(bl(mu,3),'Treble')<kn(bl(me,3),'Treble')&&kn(bl(mu,3),'Bass')>kn(bl(me,3),'Bass')&&mu.nome===me.nome);
 t(ap+' sem IA: mudanca que nao entendeu avisa',T.local(cat,'blablabla',T.curto(me)).avisos.some(a=>/Não entendi/.test(a)));
 // ---- a conversa
 let f=rede(srv({blocos:[]}),srv(IA));r=await T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f});t(ap+' segunda tentativa leva o motivo',f.ped.length===2&&/rejected/.test(f.ped[1][2].pedido)&&!/rejected/.test(f.ped[0][2].pedido)&&f.ped[1][2].pedido.length<=400&&f.ped[1][2].base===T.base(cat),f.ped.map(z=>z[2].pedido));
 f=rede(()=>new Promise(ok=>setTimeout(()=>ok(srv(IA)),30)));const [a1,a2]=await Promise.all([T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f}),T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f})]);t(ap+' clique duplo vai uma vez',f.ped.length===1&&a1===a2);
 f=rede(srv(IA));await T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f});await T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f});t(ap+' pedir de novo depois pergunta de novo',f.ped.length===2);
 const espera=(u,x)=>new Promise((ok,nao)=>x.signal.addEventListener('abort',()=>nao(Error('abortado'))));
 let ac=new AbortController();f=rede(espera);let pr=T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f,sinal:ac.signal});setTimeout(()=>ac.abort(),20);let e=await lanca(()=>pr);t(ap+' cancelar',e&&e.code==='parou'&&f.ped.length===1,e&&e.message);
 f=rede(espera);e=await lanca(()=>T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f,ms:40}));t(ap+' demora demais: avisa e nao insiste',e&&e.code==='rede'&&/demorou/.test(e.message)&&f.ped.length===1,e&&e.message);
 f=rede(resp(502,{erro:'a IA falhou'}),srv(IA));r=await T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f,pausa:0});t(ap+' servidor fora uma vez: tenta de novo',r.blocos.length>=4&&f.ped.length===2);
 f=rede(resp(400,{erro:'pedido inválido'}));e=await lanca(()=>T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f}));t(ap+' pedido recusado: explica',e&&/recusou/.test(e.message)&&f.ped.length===1);
 const nav=Object.getOwnPropertyDescriptor(globalThis,'navigator');Object.defineProperty(globalThis,'navigator',{value:{onLine:false},configurable:true});f=rede(srv(IA));e=await lanca(()=>T.pedir({cat,pedido:'metal',servidor:'https://s.test',buscar:f}));if(nav)Object.defineProperty(globalThis,'navigator',nav);else delete globalThis.navigator;t(ap+' sem internet: nem tenta',e&&e.code==='rede'&&/sem internet/.test(e.message)&&!f.ped.length);
 const gr=T.curto(r);gr.explicacao='z'.repeat(900);f=rede(srv(IA));await T.pedir({cat,pedido:'menos agudo',antes:gr,servidor:'https://s.test',buscar:f});t(ap+' resposta anterior cabe no servidor',f.ped[0][2].antes.explicacao.length===400&&JSON.stringify(f.ped[0][2].antes).length<=4000);
 gr.blocos=Array.from({length:200},()=>gr.blocos[0]);f=rede(srv(IA));e=await lanca(()=>T.pedir({cat,pedido:'menos agudo',antes:gr,servidor:'https://s.test',buscar:f}));t(ap+' resposta anterior enorme: explica sem mandar',e&&e.code==='grande'&&!f.ped.length);
 f=rede(srv(IA));await T.pedir({cat,pedido:'som de 5150',servidor:'https://s.test',buscar:f});t(ap+' nome certo do amp vai junto',f.ped[0][2].pedido.includes('[AMP model: EV 51]'));
}
// ---- efeitos
{const e1=await E.local('delay de fita bem escuro'),e2=await E.local('Reverb de catedral com oitava'),e3=await E.local('chorus aquático'),e4=await E.local('qualquer coisa');
 t('efeito sem IA: pronto parecido',e1.nome==='Fita Gasta'&&e2.nome==='Oitava Celeste'&&e3.nome==='Coro Largo'&&e4===null,[e1&&e1.nome,e2&&e2.nome,e3&&e3.nome]);t('efeito sem IA: monta e avisa',E.ler(E.montar(e3)).nome===e3.nome&&/sem IA/.test(e3.avisos[0]));
 t('efeito sem motor: os controles dizem',E.conferir({ajustes:'tempo=300; repeticoes=40'}).motor==='eco'&&E.conferir({ajustes:{duracao:3,tamanho:120}}).motor==='sala');
 const f=rede(srv({nome:'x',motor:'',ajustes:'mix=20'}),srv({nome:'Ok',motor:'delay',ajustes:'tempo=300',pecas:[],knobs:[]}));const r=await E.pedir({pedido:'um delay',servidor:'https://s.test',buscar:f});t('efeito: segunda tentativa leva o motivo',r.motor==='eco'&&f.ped.length===2&&/motor/.test(f.ped[1][2].pedido)&&f.ped[1][2].base===E.base());}
// ---- banda
{const c=B.conferirIA({estilo:'Heavy Metal',intensidade:.8,teclado:'Organ',bumbo:'X.X.|X.X.|X.X.|X.X.',caixa:'....x...',chimbal:'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.',baixo:'x-x-x-x-5-5-8-a-',viradas:'every 4 bars',riff:[{passo:0,grau:1,oitava:0,duracao:2},{passo:4,grau:9,oitava:0,duracao:2}]},16);
 t('banda: estilo com outro nome',c.estilo==='metal');t('banda: intensidade de 0 a 1',c.intensidade===.8);t('banda: teclado com outro nome',c.teclado==='orgao'&&B.conferirIA({estilo:'rock',teclado:'none'},16).teclado==='off');
 t('banda: linhas consertadas',c.padrao.K==='x.x.x.x.x.x.x.x.'&&c.padrao.S==='....x.......x...'&&c.padrao.H==='x.x.x.x.x.x.x.x.'&&c.padrao.B==='x-x-x-x-5-5-8-a-',c.padrao);t('banda: viradas escritas por extenso',c.viradas===4);t('banda: grau 9 vira 2 uma oitava acima',c.riff[1].g===2&&c.riff[1].o===1);
 t('banda: lixo continua lixo',(z=>!z.padrao.K&&!z.padrao.S)(B.conferirIA({estilo:'pop',bumbo:'xxxxxxxxxxxxxxxxxxxxxxx',caixa:'abc'},16)));let e=0;for(const x of [{estilo:'jazz fusion'},{estilo:'polca'}])try{B.conferirIA(x,16);}catch(z){e++;}t('banda: estilo desconhecido recusado',e===2);
 const tela={estilo:'rock',intensidade:.55,teclado:'auto'};t('banda: estilo escrito ganha de um distante',B.decide(tela,B.palavras('metal pesado'),{estilo:'bossa',intensidade:.9,teclado:'auto'}).estilo==='metal');t('banda: vizinho da IA vale',B.decide(tela,B.palavras('rock'),{estilo:'hard',intensidade:.6,teclado:'auto'}).estilo==='hard');
 const an={bpm:120,compasso:'4/4',tom:{raiz:4,modo:'m'},acordes:Array.from({length:24},(_,i)=>({raiz:[4,0,7,2][i%4],tipo:i%4?'M':'m'})),forca:Array(24).fill(.6),estilo:'rock',intensidade:.6};
 const cx=B.contexto(an);t('banda: acordes em ciclo',/loop of 4 bars: Em C G D/.test(cx)&&cx.length<200,cx);const sol=Array.from({length:24},(_,i)=>({raiz:(i*5)%12,tipo:'M'})),c2=B.contexto({...an,acordes:sol},150);t('banda: resumo encolhe',c2.length<=150&&/Wish: $/.test(c2),c2);
 t('banda: o que a pessoa fixou vai junto',/asked for: style metal, keys off, busy fast drums/.test(B.contexto({...an,fixo:B.palavras('metal sem teclado bateria rapida')})));
 const desejo='quero uma base de rock bem pesada com bateria rapida e baixo andando, sem teclado nenhum, com viradas grandes no fim de cada parte e um clima de estrada '.repeat(2).slice(0,200);
 const f=rede(srv({estilo:'hard',intensidade:70,teclado:'off',bumbo:'',caixa:'',chimbal:'',baixo:'',viradas:8,riff:[]}));await B.pedirIA({ctx:{...an,acordes:sol,fixo:B.palavras(desejo)},desejo,passos:16,servidor:'https://s.test',buscar:f});const pd=f.ped[0][2].pedido;
 t('banda: o desejo inteiro cabe no pedido',pd.length<=400&&pd.endsWith(desejo.trim())&&pd.startsWith('Take:'),[pd.length,pd]);
 const g=rede(srv({estilo:'polca'}),srv({estilo:'rock'}));const s=await B.pedirIA({ctx:an,desejo:'rock',passos:16,servidor:'https://s.test',buscar:g});t('banda: segunda tentativa leva o motivo',s.estilo==='rock'&&g.ped.length===2&&/estilo/.test(g.ped[1][2].pedido),g.ped.map(z=>z[2].pedido.slice(-120)));}
// ---- janela da IA de timbres, com um DOM de mentira (so a logica dos botoes; a tela de verdade e testada no Windows)
{const C=require('../src/core.js'),cat=new C.Catalog(require('../src/catalog.json'));
 const no=()=>{const o={_h:'',_q:new Map(),value:'',textContent:'',disabled:false,classList:{toggle(){},add(){},remove(){}},set innerHTML(h){o._h=h;o._q.clear();},get innerHTML(){return o._h;},
  querySelector(q){if(q.startsWith('#')&&!o._h.includes('id="'+q.slice(1)+'"'))return null;if(!o._q.has(q)){const e=no();if(q==='#iap'){const m=/<textarea id="iap"[^>]*>([^<]*)</.exec(o._h);e.value=m?m[1]:'';}o._q.set(q,e);}return o._q.get(q);},querySelectorAll(){return [];},append(){},focus(){}};return o;};
 global.window=globalThis;global.HTMLUI={montar:(el,html)=>{el.innerHTML=html;}};global.document={createElement:no};window.TIMBRE=T;window.PROVEDORES=require('../common/engine/provedores.js');require('../common/engine/iatela.js');const el=no(),bd={querySelector:()=>el,parentNode:{querySelector:()=>no()}},av=[];let done,usado=null;
 const ia=window.IATELA({dlg:o=>new Promise(r=>{done=r;o.open(bd,r);}),esc:String,toast:m=>av.push(m),ls:{d:{},get(k,v){return this.d[k]??v;},set(k,v){this.d[k]=v;}},cat,cor:[],aparelho:'lt',base:()=>C.parseData(C.fromPrst(T.branco()).data),livre:()=>true,usar:async p=>{usado=p;},servidor:'https://s.test'});
 const aberta=ia.abrir('metal pesado e definido');global.fetch=async()=>resp(429,{cota:'minuto'});await el.querySelector('#iav').onclick();
 t('janela: IA sem cota oferece montar sem IA',/id="ial"/.test(el.innerHTML)&&av.some(m=>/seguidos/.test(m))&&ia.M.txt==='metal pesado e definido',av);el.querySelector('#ial').onclick();
 t('janela: sem IA monta o timbre',ia.M.t&&/sem IA/.test(ia.M.t.avisos[0])&&el.innerHTML.includes('Metal Pesado'));
 ia.M.txt='menos agudo';global.fetch=(u,o)=>new Promise((ok,nao)=>o.signal.addEventListener('abort',()=>nao(Error('x'))));const n0=av.length,v=el.querySelector('#iav').onclick();await new Promise(r=>setTimeout(r,10));
 t('janela: pensando mostra Cancelar',/id="iax"/.test(el.innerHTML));el.querySelector('#iax').onclick();await v;t('janela: cancelar volta sem erro',av.length===n0&&!/id="iax"/.test(el.innerHTML)&&ia.M.txt==='menos agudo'&&!/id="ial"/.test(el.innerHTML));
 global.fetch=async()=>srv({nome:'Menos Agudo',explicacao:'x',blocos:[{tipo:'AMP',modelo:'Mess DualM',ajustes:'Treble=40'}]});await el.querySelector('#iav').onclick();t('janela: IA de volta muda o timbre',ia.M.t.nome==='Menos Agudo'&&ia.M.hist.length===1);
 done('usar');await aberta;t('janela: usar grava o timbre',usado&&usado.name==='Menos Agudo');delete global.fetch;delete global.document;}
// ---- os dois programas com os mesmos arquivos, e o que o servidor aceita nao mudou
for(const a of ['timbre.js','iatela.js','efeito.js','banda.js'])t('fonte comum: '+a,fs.existsSync(R+'/common/engine/'+a)&&!fs.existsSync(R+'/src/engine/'+a)&&!fs.existsSync(R+'/gp200/src/engine/'+a));
const h=s=>require('crypto').createHash('sha256').update(s).digest('hex'),C1=require('../src/core.js'),C2=require('../gp200/src/core.js');
// so na fonte em portugues: as versoes em ingles e espanhol tem assinaturas proprias
if(fs.existsSync(R+'/idiomas/gera.js'))t('o servidor aceita os mesmos textos',[h(T.base(new C1.Catalog(require('../src/catalog.json')))),h(T.base(new C2.Catalog(require('../gp200/src/catalog.json')))),h(E.base()),h(B.base())].join()==='4aebc7776ac2ad3d0a9a4d13d055c61aa9de1bf6153e5122adfdf281d103f568,2affafa088cb4be92a083acd35a36269cd249b5eb32e3d93d09e164d3d57125e,d3f1240d3c1276a431be92a5ba5503f503f1903739ac54ca3e305d2ef32d19e6,9dc29f8cced2963f2eb11edfbc5c1a25dec5365542edc7feace1f342719f1fe9');
console.log('ia: passou '+ok+', falhou '+bad);process.exit(bad?1:0);})().catch(e=>{console.log('ERRO',e.stack);process.exit(2);});
