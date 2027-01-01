// Banda do Estudio: ouvir a gravacao (andamento, tom, acordes), montar bateria/baixo/teclado, riffs, som, MIDI e IA conferida. Sem rede.  uso: node test/t_banda.js
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),B=require('../common/engine/banda.js'),E=require('../common/engine/estudio.js');let ok=0,bad=0;const t=(n,c,x)=>{c?ok++:(bad++,console.log('FALHA',n,x===undefined?'':JSON.stringify(x).slice(0,300)));};
const SR=44100,mf=m=>440*Math.pow(2,(m-69)/12);let sd=7;const rnd=()=>((sd=Math.imul(sd,1103515245)+12345|0)>>>8)/16777216;
// cliques de metronomo (o primeiro de cada 4 mais forte)
function cliques(bpm,seg,ini,sr=SR){const n=Math.round(seg*sr),x=new Float32Array(n),bt=60/bpm;for(let k=0;;k++){const i0=Math.round((ini+k*bt)*sr);if(i0>=n)break;const a=k%4===0?.9:.5;for(let i=0;i<Math.round(.03*sr)&&i0+i<n;i++){const tt=i/sr;x[i0+i]+=a*(Math.sin(2*Math.PI*1500*tt)*.6+(rnd()-.5)*.8)*Math.exp(-tt/.006);}}return x;}
// guitarra distorcida: dente de serra em acorde de quinta (ou com terca), palhetada em colcheias
function guitarra(bpm,raizes,ini,o={},sr=SR){const bt=60/bpm,bar=4*bt,n=Math.round((ini+raizes.length*bar+1)*sr),x=new Float32Array(n),g=o.grave||40;
 raizes.forEach((r,b)=>{const m0=g+((r-g%12)+12)%12,ns=o.tercas?[m0,m0+o.tercas[b],m0+7]:[m0,m0+7,m0+12];for(let k=0;k<8;k++){const i0=Math.round((ini+b*bar+k*bt/2)*sr),d=Math.round(bt/2*sr),a=k===0?1:k%2===0?.75:.55,ph=ns.map(()=>rnd());
  for(let i=0;i<d&&i0+i<n;i++){let s=0;ns.forEach((m,j)=>{ph[j]+=mf(m)/sr;ph[j]-=Math.floor(ph[j]);s+=2*ph[j]-1;});x[i0+i]+=(o.limpo?s/ns.length:Math.tanh(4*s/ns.length))*a*.3*Math.exp(-i/sr/.35)*Math.min(1,i/40);}}});return x;}
function frase(bpm,ns,vezes,sr=SR){const st=60/bpm/4,P=32,x=new Float32Array(Math.round((vezes*P*st+1)*sr));for(let v=0;v<vezes;v++)for(const z of ns){const i0=Math.round((v*P+z.s)*st*sr),d=Math.round(z.len*st*sr);let ph=0;for(let i=0;i<d;i++){ph+=mf(z.n)/sr;ph-=Math.floor(ph);x[i0+i]+=Math.tanh(3*(2*ph-1))*.3*Math.exp(-i/sr/.4)*Math.min(1,i/30);}}return x;}
const pico=a=>{let m=0;for(const v of a){const z=Math.abs(v);if(!(z<=m))m=z;}return m;}, finito=a=>a.every(Number.isFinite);
const tempos=[];const cron=(n,f)=>{const a=Date.now(),r=f();tempos.push(n+' '+(Date.now()-a)+' ms');return r;};

// ---- andamento e tempo forte com cliques
for(const [bpm,ini] of [[90,0],[120,.137],[160,.05],[72,.3]]){const a=B.analisar(cliques(bpm,30,ini),SR),d=Math.abs(a.bpm-bpm),dd=Math.min(Math.abs(a.bpm*2-bpm),Math.abs(a.bpm/2-bpm));
 t('andamento '+bpm,d<=1||(dd<=1&&a.dobro),{a:a.bpm,dobro:a.dobro});if(d<=1)t('tempo forte '+bpm,Math.abs(a.inicio-ini)<.015,{ini:a.inicio});t('confianca alta '+bpm,a.confianca>.6,a.confianca);t('compassos '+bpm,Math.abs(a.compassos-Math.floor((30-ini)/(240/bpm)))<=1,a.compassos);}
{const a=B.analisar(cliques(200,20,0),SR);t('200 vira 100 so avisando',Math.abs(a.bpm-200)<=1||(Math.abs(a.bpm-100)<=1&&a.dobro&&a.alternativas.some(v=>Math.abs(v-200)<=1)),a);}
{const a=B.analisar(cliques(100,20,0),SR,{bpm:100.6});t('dica do metronomo prende o andamento',a.bpm===100.6,a.bpm);}
let lanca=0;try{B.analisar(new Float32Array(SR*5),SR);}catch(e){lanca=e.code==='mudo';}t('silencio avisa',lanca);

// ---- tom e acordes
const CASOS=[[4,'m',[4,4,7,9,0,2,4,4],120,0,{}],[9,'m',[9,5,7,9,9,5,0,7],90,.25,{}],[2,'M',[2,2,7,9,2,7,9,9],140,.4,{limpo:true,tercas:[4,4,4,4,4,4,4,4]}],[0,'M',[0,5,7,0,9,5,7,0],105,0,{limpo:true,tercas:[4,4,4,4,3,4,4,4]}],[11,'m',[11,7,9,11,4,7,6,11],128,.1,{}],[1,'m',[1,1,9,11,1,9,11,8],100,0,{grave:37}]];
const ANS=[];for(const [r,mo,rz,bpm,ini,o] of CASOS){const x=guitarra(bpm,rz,ini,o),a=cron('analise '+(x.length/SR).toFixed(0)+' s',()=>B.analisar([x,x],SR));ANS.push([a,x]);const n=B.NOTAS[r]+mo;
 t(n+' andamento',Math.abs(a.bpm-bpm)<=1,a.bpm);t(n+' comeco',Math.abs(a.inicio-ini)<.03,a.inicio);t(n+' tom',a.tom.raiz===r&&a.tom.modo===mo,a.tom);t(n+' compassos',a.compassos===rz.length,a.compassos);
 t(n+' raiz de cada compasso',rz.every((z,i)=>a.acordes[i].raiz===z),a.acordes.map(B.nomeAcorde));t(n+' forca',a.forca.length===a.compassos&&a.forca.every(v=>v>=0&&v<=1)&&Math.max(...a.forca)===1);}
{const [a]=ANS[0];t('acorde de quinta fica de quinta',a.acordes.slice(0,8).every(z=>z.tipo==='5'),a.acordes.map(B.nomeAcorde));const [c]=ANS[3];t('acorde limpo com terca',c.acordes[0].tipo==='M'&&c.acordes[4].tipo==='m',c.acordes.map(B.nomeAcorde));}
t('le acordes escritos',JSON.stringify(B.lerAcordes('E5 | Em7 F#m Bb Cmaj7 C/G x9'))===JSON.stringify([{raiz:4,tipo:'5'},{raiz:4,tipo:'m'},{raiz:6,tipo:'m'},{raiz:10,tipo:'M'},{raiz:0,tipo:'M'},{raiz:0,tipo:'M'},null]));

// ---- arranjo
const [an]=ANS[0],P=16;const base={...an,compassos:16,intensidade:.6,semente:11};
for(const est of B.IDS)for(const I of [0,.5,1])for(const comp of ['4/4','3/4','6/8']){const a=B.gerar({...base,estilo:est,intensidade:I,compasso:comp}),pp=B.COMP[comp].b*B.COMP[comp].s,id=est+' '+comp+' '+I,bar=a.compassos+(a.fim?1:0);
 const tudo=[...a.bateria,...a.baixo,...a.teclas];t(id+' na grade',tudo.every(e=>Number.isInteger(e.b)&&Number.isInteger(e.s)&&e.s>=0&&e.s<pp&&e.b>=0&&e.b<bar),tudo.find(e=>!(e.s>=0&&e.s<pp)));
 t(id+' desvio pequeno',tudo.every(e=>Math.abs(e.dt)<=.025&&e.v>0&&e.v<=1));t(id+' bateria toca',a.bateria.filter(e=>e.p==='K').length>=a.compassos&&a.bateria.every(e=>B.GM[e.p]));
 t(id+' notas cabem no compasso',[...a.baixo,...a.teclas].every(e=>e.len>=1&&e.s+e.len<=pp*4));
 t(id+' baixo no grave',a.baixo.length>0&&a.baixo.every(e=>e.n>=28&&e.n<=55));
 if(!B.ESTILOS[est].crom)t(id+' baixo no tom ou no acorde',a.baixo.every(e=>{const pc=e.n%12,c=a.acordes[e.b],tr=B.triade(c,a.tom),ac=[0,tr.t3,tr.t5].filter(v=>v!=null).map(v=>(c.raiz+v)%12),nx=a.acordes[e.b+1];return B.escTom(a.tom).includes(pc)||ac.includes(pc)||(nx&&pc===nx.raiz);}),a.baixo.map(e=>e.n).slice(0,30));}
{const a1=B.gerar({...base,estilo:'rock'}),a2=B.gerar({...base,estilo:'rock'}),a3=B.gerar({...base,estilo:'rock',semente:12});t('mesma semente, mesma banda',JSON.stringify(a1)===JSON.stringify(a2));t('outra semente, outra banda',JSON.stringify(a1.bateria)!==JSON.stringify(a3.bateria));
 const m=B.gerar({...base,estilo:'metal',intensidade:1});t('metal forte com bumbo duplo',m.bateria.filter(e=>e.p==='K'&&e.b===1).length>=16);t('blues com suingue',B.gerar({...base,estilo:'blues'}).swing===1);
 const v=a1.bateria.filter(e=>e.b===7&&e.s>=12);t('virada no fim de 8 compassos',v.some(e=>/^T|S/.test(e.p))&&!v.some(e=>e.p==='H'));t('prato depois da virada',a1.bateria.some(e=>e.b===8&&e.s===0&&e.p==='C'));
 const f=B.gerar({...base,estilo:'pop',fim:true});t('final na nota da banda',f.fim&&f.bateria.some(e=>e.b===f.compassos&&e.p==='C')&&f.baixo.some(e=>e.b===f.compassos));
 const s=B.gerar({...base,estilo:'pop',teclado:'off'});t('sem teclado',s.teclado==='off'&&!s.teclas.length);
 const pd=B.gerar({...base,estilo:'rock',padrao:{K:'x...x...x...x...',S:null,H:'r.r.r.r.r.r.r.r.',B:'x---5---8---5---'}});t('levada da IA usada',pd.bateria.filter(e=>e.b===2&&e.p==='K').length===4&&pd.bateria.some(e=>e.p==='R')&&pd.baixo.filter(e=>e.b===0).length===4);
 const vv=B.gerar({...base,estilo:'pop',acordes:[{raiz:4,tipo:'m'},{raiz:0,tipo:'M'}]});t('progressao curta se repete',vv.acordes[2].raiz===4&&vv.acordes[3].raiz===0);}

// ---- som
{const a=B.gerar({...base,estilo:'rock',intensidade:.7});const r=cron('render rock '+(B.duracao(a)).toFixed(0)+' s',()=>B.renderizar(a,{sr:SR,ref:an.rms}));const N=Math.ceil(B.duracao(a)*SR);
 t('tamanho certo',r.n===N&&['bateria','baixo','teclado'].every(k=>r[k][0].length===N&&r[k][1].length===N),[r.n,N]);
 for(const k of ['bateria','baixo','teclado']){const [L,Rr]=r[k];t(k+' numeros finitos',finito(L)&&finito(Rr));t(k+' sem estourar',pico(L)<=1&&pico(Rr)<=1,pico(L));t(k+' nao esta mudo',pico(L)>.02);}
 const ra=B.renderizar(a,{sr:SR,ref:an.rms});t('mesmo som de novo',ra.bateria[0].every((v,i)=>v===r.bateria[0][i]));
 const mu=B.renderizar(a,{sr:SR,ref:an.rms,mudo:{baixo:true},vol:{bateria:.5}});t('mudo cala a parte',pico(mu.baixo[0])===0);t('volume da parte',Math.abs(pico(mu.bateria[0])-pico(r.bateria[0])*.5)<.02||pico(r.bateria[0])>.85);
 const mx=B.mixar(r);t('mistura sem estourar',pico(mx[0])<1&&pico(mx[1])<1&&pico(mx[0])>.05);
 // a bateria cai no tempo da guitarra
 const d=B.analisar(r.bateria,SR);t('bateria no andamento da gravacao',Math.abs(d.bpm-an.bpm)<1||Math.abs(d.bpm*2-an.bpm)<1||Math.abs(d.bpm/2-an.bpm)<1,d.bpm);t('bateria no lugar',Math.abs(((d.inicio-an.inicio)%(60/an.bpm)+60/an.bpm)%(60/an.bpm))<.02||Math.abs(((d.inicio-an.inicio)%(60/an.bpm)+60/an.bpm)%(60/an.bpm)-60/an.bpm)<.02,[d.inicio,an.inicio]);
 const w=E.leWav(E.wav(mx,SR));t('vira WAV',w&&w.sr===SR&&w.ch[0].length===N);
 for(const est of B.IDS){const z=B.gerar({...base,estilo:est});const q=cron('render '+est+' '+B.duracao(z).toFixed(0)+' s',()=>B.renderizar(z,{sr:48000,ref:.1}));t(est+' renderiza a 48 kHz',q.n===Math.ceil(B.duracao(z)*48000)&&pico(q.bateria[0])<=1&&pico(q.baixo[0])>.02&&(z.teclado==='off'?!q.teclado:pico(q.teclado[0])>.01));}
 for(const est of ['rock','balada','metal']){const z=B.gerar({...base,estilo:est,compassos:Math.round(60/(240/an.bpm)),fim:false});const a0=Date.now();B.renderizar(z,{sr:SR,ref:.1});tempos.push('60 s de '+est+': '+(Date.now()-a0)+' ms');}}

// ---- pedido escrito x IA, bateria rapida, viradas, fantasmas, suingue, baixo, teclado, niveis e fim (2.24)
{const w=B.palavras('rock pesado, bateria rapida, sem teclado');t('palavras: pesado, rapida e sem teclado',w.intensidade===.85&&w.rapido===true&&w.teclado==='off',w);
 t('palavras: rapida em ingles e espanhol',B.palavras('heavy fast rock').rapido&&B.palavras('rock pesado, batería rápida').rapido&&B.palavras('rock pesado, batería rápida').intensidade===.85&&B.palavras('double kick metal').rapido);
 t('palavras: sem pedir rapida nao corre',!B.palavras('rock pesado').rapido&&!B.palavras('balada suave').rapido&&B.palavras('balada suave').intensidade===.2&&B.palavras('rock medio').intensidade===.5);
 const tela={estilo:'rock',intensidade:.55,teclado:'auto'},ia={estilo:'hard',intensidade:.55,teclado:'auto',padrao:{K:'x...x...x...x...',S:null,H:'x.x.x.x.x.x.x.x.',B:null},viradas:8,riff:null};
 const d=B.decide(tela,w,ia);t('decide: palavras ganham da IA morna',d.intensidade===.85&&d.estilo==='hard'&&d.teclado==='off'&&d.rapido===true,d);
 t('decide: IA mais forte na mesma direcao fica',B.decide(tela,w,{...ia,intensidade:.95}).intensidade===.95&&B.decide(tela,B.palavras('bem leve'),{...ia,intensidade:.1}).intensidade===.1);
 t('decide: palavras leves ganham de IA forte',B.decide(tela,B.palavras('bem leve'),{...ia,intensidade:.8}).intensidade===.2&&B.decide(tela,w,{...ia,intensidade:.3}).intensidade===.85);
 t('decide: so rapida sobe para 70',B.decide(tela,B.palavras('bateria rapida'),ia).intensidade===.7&&B.decide(tela,B.palavras('bateria rapida'),{...ia,intensidade:.9}).intensidade===.9);
 t('decide: sem palavras de forca vale a IA',B.decide(tela,B.palavras('algo diferente'),ia).intensidade===.55&&B.decide(tela,{},ia).rapido===false&&B.decide(tela,{},{...ia,teclado:'orgao'}).teclado==='orgao');
 t('decide: sem IA usa as palavras',(z=>z.intensidade===.85&&z.teclado==='off'&&z.estilo==='rock')(B.decide(tela,w,null)));
 // a levada morna da IA fica mais cheia quando a pessoa pediu forca e velocidade; o andamento nao muda
 const ac=[4,4,7,9,0,2,4,4].map(r=>({raiz:r,tipo:'5'})),bs={bpm:118.5,compassos:16,inicio:.2,tom:{raiz:4,modo:'m'},acordes:ac,semente:5};
 const porC=(a,re)=>a.bateria.filter(e=>re.test(e.p)&&e.b<a.compassos).length/a.compassos;
 const ia0=B.gerar({...bs,estilo:'hard',intensidade:.55,padrao:ia.padrao}),ia1=B.gerar({...bs,estilo:'hard',intensidade:d.intensidade,rapido:true,padrao:ia.padrao});
 t('rapida: chimbal mais cheio que a IA morna',porC(ia1,/^[HOR]$/)>=1.6*porC(ia0,/^[HOR]$/),[porC(ia0,/^[HOR]$/),porC(ia1,/^[HOR]$/)]);t('rapida: bumbo mais cheio que o quatro no chao',porC(ia1,/^K$/)>porC(ia0,/^K$/)+.5,[porC(ia0,/^K$/),porC(ia1,/^K$/)]);
 t('rapida: andamento e o da gravacao',ia1.bpm===118.5&&ia1.rapido&&ia1.intensidade===.85);t('rapida: virada a cada 4 compassos',[3,7,11].every(b=>ia1.bateria.some(e=>e.b===b&&e.s>=8&&/^T|^S/.test(e.p))&&ia1.bateria.some(e=>e.b===b+1&&e.s===0&&e.p==='C')));
 let mais=0,tot=0,dk=0;for(const est of B.IDS)for(const comp of ['4/4','3/4','6/8'])for(const sem of [1,2,3]){const o={...bs,estilo:est,compasso:comp,intensidade:.6,semente:sem},a0=B.gerar(o),a1=B.gerar({...o,rapido:true});tot++;if(porC(a1,/^K$/)>porC(a0,/^K$/)&&porC(a1,/./)>=porC(a0,/./))mais++;
  if(est==='metal'){const P=a1.passos;dk+=a1.bateria.filter(e=>e.b===1&&e.p==='K').length>=P?1:0;}}
 t('rapida: bateria mais cheia em todos os estilos e compassos',mais===tot,[mais,tot]);t('rapida: metal com bumbo duplo',dk===9,dk);
 // viradas no ultimo compasso de cada frase de 4 ou 8, e prato no tempo 1 seguinte
 let vok=0,vn=0,fora=0;for(const est of B.IDS)for(const comp of ['4/4','3/4','6/8'])for(const sem of [1,2,3])for(const I of [0,.5,1]){const a=B.gerar({...bs,estilo:est,compasso:comp,intensidade:I,semente:sem}),P=a.passos;
  for(let b=0;b<a.compassos;b++){const tm=a.bateria.some(e=>e.b===b&&/^T/.test(e.p));if(tm&&(b+1)%4)fora++;if((b+1)%8===0&&b<a.compassos-1){vn++;const fl=a.bateria.filter(e=>e.b===b&&e.s>=P/2);if(!fl.some(e=>/^[HOR]$/.test(e.p))&&fl.filter(e=>/^S|^T/.test(e.p)).length>=2&&a.bateria.some(e=>e.b===b+1&&e.s===0&&e.p==='C'))vok++;}}}
 t('viradas no fim da frase, com prato depois',vok===vn&&fora===0,[vok,vn,fora]);
 // fantasmas na caixa (funk e blues), suingue do blues e caixa um pouco atras
 for(const est of ['funk','blues'])for(const comp of ['4/4','3/4','6/8']){const a=B.gerar({...bs,estilo:est,compasso:comp,intensidade:.3}),S=B.COMP[comp].s,g=[];for(let b=0;b<a.compassos;b++)g.push(a.bateria.filter(e=>e.b===b&&e.p==='S'&&e.v<.4&&e.s%S).length);
  t(est+' '+comp+' notas fantasma',g.filter(v=>v>0).length>=a.compassos-2&&g.reduce((p,q)=>p+q,0)>=a.compassos,g);}
 {const a=B.gerar({...bs,estilo:'blues'}),g=B.grade(a),bt=60/a.bpm;t('blues em tercina (shuffle)',Math.abs((g.t(3,2)-g.t(3,0))/bt-2/3)<1e-9&&Math.abs((g.t(3,6)-g.t(3,4))/bt-2/3)<1e-9&&a.bateria.filter(e=>e.p==='H'||e.p==='R').every(e=>e.s%2===0));}
 for(const est of ['funk','blues','balada','reggae']){const a=B.gerar({...bs,estilo:est,semente:9}),m=p=>{const v=a.bateria.filter(e=>e.p===p&&e.v>.6);return v.reduce((s,e)=>s+e.dt,0)/v.length;};t(est+' caixa um pouco atras',m('S')-m('K')>.003&&m('S')-m('K')<.012,[m('S'),m('K')]);}
 {const a=B.gerar({...bs,estilo:'rock',semente:3}),v=a.bateria.filter(e=>e.p==='S'&&e.v>.6).map(e=>e.v),mv=v.reduce((p,q)=>p+q,0)/v.length,sd=Math.sqrt(v.reduce((p,q)=>p+(q-mv)*(q-mv),0)/v.length);t('forca humana: varia pouco',sd>.02&&sd<.12,sd);
  t('forca humana: igual com a mesma semente',JSON.stringify(B.gerar({...bs,estilo:'rock',semente:3}))===JSON.stringify(a));}
 // baixo: junto com o bumbo e andando para o proximo acorde
 for(const est of B.IDS)for(const comp of ['4/4','3/4','6/8']){let tot=0,cob=0,mud=0,anda=0;for(const sem of [1,2]){const a=B.gerar({...bs,estilo:est,compasso:comp,intensidade:.6,semente:sem}),P=a.passos;
   for(const e of a.bateria)if(e.p==='K'&&e.v>.8&&e.b<a.compassos&&!a.bateria.some(z=>z.b===e.b&&/^T/.test(z.p))){tot++;if(a.baixo.some(z=>z.b===e.b&&z.s<=e.s&&z.s+z.len>e.s))cob++;}
   for(let b=0;b+1<a.compassos;b++)if(a.acordes[b+1].raiz!==a.acordes[b].raiz){mud++;const r=28+((a.acordes[b+1].raiz-4)%12+12)%12;if(a.baixo.some(z=>z.b===b&&z.s>=P-2&&[-12,0,12,24].some(k=>Math.abs(z.n-r-k)<=2)))anda++;}}
  t(est+' '+comp+' baixo junto do bumbo',cob/tot>=.95,[cob,tot]);if(est!=='metal')t(est+' '+comp+' baixo anda para o proximo acorde',anda===mud,[anda,mud]);}
 // teclado sem acorde embolado no grave
 let vz=0,emb=0;for(const est of B.IDS)for(const r of [0,2,4,5,7,9,11])for(const tipo of ['5','m','M']){const a=B.gerar({...bs,tom:{raiz:r,modo:'m'},acordes:[0,5,7,3,8,10].map(d=>({raiz:(r+d)%12,tipo})),estilo:est,teclado:'piano',compassos:6});
  for(const e of a.teclas){const ns=[...e.ns].sort((p,q)=>p-q);vz++;if(ns[0]<52||ns.some((n,i)=>i&&n<60&&n-ns[i-1]<3))emb++;}}
 t('teclado sem segunda embolada no grave',vz>500&&emb===0,[emb,vz]);}
// niveis de cada parte e da mistura contra a guitarra, sem estourar, sem nivel continuo, grave sem embolar
{const [an0,x0]=ANS[0],rms=a=>{let s=0,c=0;for(let i=0;i<a.length;i++){const v=a[i]*a[i];if(v>1e-8){s+=v;c++;}}return c?Math.sqrt(s/c):0;},med=a=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i];return s/a.length;};
 const lp=(a,fc,sr)=>{const y=new Float32Array(a.length),k=1-Math.exp(-2*Math.PI*fc/sr);let s1=0,s2=0;for(let i=0;i<a.length;i++){s1+=k*(a[i]-s1);s2+=k*(s1-s2);y[i]=s2;}return y;};
 const Q={bateria:[],baixo:[],teclado:[],mix:[],grave:[],dc:0,pk:0,nan:0,duck:[]},sr=22050;
 for(const est of B.IDS)for(const comp of ['4/4','3/4','6/8'])for(const sem of [1,2]){const a=B.gerar({...an0,compassos:8,estilo:est,compasso:comp,semente:sem,intensidade:.6}),r=B.renderizar(a,{sr,ref:an0.rms}),mx=B.mixar(r);
  for(const k of ['bateria','baixo','teclado'])if(r[k]){for(const c of r[k]){Q.pk=Math.max(Q.pk,pico(c));Q.dc=Math.max(Q.dc,Math.abs(med(c)));if(!finito(c))Q.nan++;}Q[k].push(rms(r[k][0])/an0.rms);}
  for(const c of mx){Q.pk=Math.max(Q.pk,pico(c));if(!finito(c))Q.nan++;}Q.mix.push(rms(mx[0])/an0.rms);Q.grave.push(rms(lp(mx[0],100,sr))/rms(mx[0]));
  // o baixo abre espaco logo depois de cada bumbo
  const g=B.grade(a),bx=r.baixo[0];let dentro=0,cd=0;const marca=new Uint8Array(bx.length);for(const e of a.bateria)if(e.p==='K'){const i0=Math.round(g.t(e.b,e.s,e.dt)*sr);for(let k=0;k<Math.round(.03*sr);k++)if(i0+k>=0&&i0+k<bx.length)marca[i0+k]=1;}
  let fo=0,cf=0;for(let i=0;i<bx.length;i++){const v=bx[i]*bx[i];if(v<1e-8)continue;if(marca[i]){dentro+=v;cd++;}else{fo+=v;cf++;}}if(cd&&cf)Q.duck.push(Math.sqrt(dentro/cd)/Math.sqrt(fo/cf));}
 const mm=a=>[Math.min(...a),Math.max(...a)];
 t('niveis: nada estoura nem vira NaN',Q.pk<=1&&Q.nan===0,[Q.pk,Q.nan]);t('niveis: sem nivel continuo',Q.dc<5e-4,Q.dc);
 t('niveis: bateria abaixo da guitarra',mm(Q.bateria)[0]>.5&&mm(Q.bateria)[1]<.75,mm(Q.bateria));t('niveis: baixo abaixo da bateria',mm(Q.baixo)[0]>.4&&mm(Q.baixo)[1]<.6,mm(Q.baixo));t('niveis: teclado por tras',mm(Q.teclado)[0]>.2&&mm(Q.teclado)[1]<.32,mm(Q.teclado));
 t('niveis: a banda toda fica abaixo da guitarra',mm(Q.mix)[0]>.55&&mm(Q.mix)[1]<1,mm(Q.mix));t('niveis: grave sem embolar',mm(Q.grave)[1]<.72,mm(Q.grave));}
// o fim: a batida final cai no toque do acorde que fica soando, e a cauda some em 1,5 s
{const SRf=22050,toca=(x,t,ns,a,d,tau)=>{const i0=Math.round(t*SRf),ph=ns.map(()=>rnd());for(let i=0;i<d&&i0+i<x.length;i++){let s=0;ns.forEach((m,j)=>{ph[j]+=mf(m)/SRf;ph[j]-=Math.floor(ph[j]);s+=2*ph[j]-1;});x[i0+i]+=Math.tanh(4*s/ns.length)*a*.3*Math.exp(-i/SRf/tau)*Math.min(1,i/40);}};
 const ult=(a,th,sr)=>{for(let i=a.length-1;i>=0;i--)if(Math.abs(a[i])>th)return i/sr;return 0;};
 for(const [bpm,soa,comp] of [[120,4,'4/4'],[96,4.5,'4/4'],[140,3,'4/4'],[100,4,'3/4'],[120,.3,'4/4']]){const rz=[4,4,7,9,0,2,4,4],M=B.COMP[comp],bt=60/bpm,bar=M.b*bt,ini=.2,x=new Float32Array(Math.round((ini+rz.length*bar+soa)*SRf));
  rz.forEach((r,b)=>{const m0=40+((r-4)+12)%12;for(let k=0;k<2*M.b;k++)toca(x,ini+b*bar+k*bt/2,[m0,m0+7,m0+12],k===0?1:k%2===0?.75:.55,Math.round(bt/2*SRf),.35);});if(soa>1)toca(x,ini+rz.length*bar,[40,47,52],1,x.length,1.2);
  const a=B.analisar(x,SRf,{compasso:comp}),id=bpm+' '+comp+' '+(soa>1?'soando':'seco');t('fim '+id+': compassos tocados',a.compassos===rz.length&&a.fim===(soa>1),[a.compassos,a.fim]);
  for(const est of ['rock','balada','metal']){const z=B.gerar({...a,estilo:est,intensidade:.7,semente:2}),r=B.renderizar(z,{sr:SRf,ref:a.rms}),mx=B.mixar(r),g=B.grade(z),fimT=ini+rz.length*bar,fe=z.bateria.filter(e=>e.b===z.compassos);
   if(soa>1){const ch=fe.find(e=>e.p==='C');t('fim '+id+' '+est+': batida final no tempo 1 depois do ultimo compasso',ch&&Math.abs(g.t(ch.b,ch.s,ch.dt)-fimT)<.03&&fe.every(e=>e.s===0)&&z.baixo.filter(e=>e.b===z.compassos).every(e=>e.len<=M.s),ch&&g.t(ch.b,ch.s,ch.dt));
    t('fim '+id+' '+est+': cauda some em 1,5 s',ult(mx[0],1e-3,SRf)<=fimT+1.5&&ult(mx[1],1e-3,SRf)<=fimT+1.5&&r.n/SRf<=fimT+1.7,ult(mx[0],1e-3,SRf)-fimT);}
   else t('fim '+id+' '+est+': para logo depois do ultimo compasso',!fe.length&&ult(mx[0],1e-3,SRf)<=fimT+.55&&r.n/SRf<=fimT+.7,ult(mx[0],1e-3,SRf)-fimT);}}}

// ---- MIDI
function leMidi(u){const d=Buffer.from(u),s=(o)=>d.toString('latin1',o,o+4);if(s(0)!=='MThd'||d.readUInt32BE(4)!==6)throw Error('cabecalho');const fmt=d.readUInt16BE(8),nt=d.readUInt16BE(10),ppq=d.readUInt16BE(12),tr=[];let p=14;
 for(let k=0;k<nt;k++){if(s(p)!=='MTrk')throw Error('trilha');const L=d.readUInt32BE(p+4);let q=p+8,f=q+L,tick=0,ev=[],fim=false;const vl=()=>{let v=0,b;do{b=d[q++];v=v*128+(b&127);}while(b&128);return v;};
  while(q<f){tick+=vl();const st=d[q++];if(st===0xFF){const ty=d[q++],l=vl();ev.push({tick,meta:ty,data:[...d.subarray(q,q+l)]});q+=l;if(ty===0x2F)fim=true;}else if((st&0xF0)===0x90||(st&0xF0)===0x80){ev.push({tick,on:(st&0xF0)===0x90,ch:st&15,n:d[q],v:d[q+1]});q+=2;}else if((st&0xF0)===0xC0){ev.push({tick,prog:d[q++],ch:st&15});}else throw Error('evento '+st);}
  if(q!==f||!fim)throw Error('fim');tr.push(ev);p=f;}if(p!==d.length)throw Error('sobra');return {fmt,nt,ppq,tr};}
{const a=B.gerar({...base,estilo:'funk'}),rf=B.riff({tom:a.tom,estilo:'funk',compasso:'4/4',semente:3});const m=leMidi(B.midi(a,rf));
 t('midi tipo 1, 5 trilhas',m.fmt===1&&m.nt===5&&m.ppq===480);const tp=m.tr[0].find(e=>e.meta===0x51);t('midi andamento',tp&&Math.abs(6e7/((tp.data[0]<<16)|(tp.data[1]<<8)|tp.data[2])-a.bpm)<.01);
 const g=B.grade(a),bat=a.bateria.filter(e=>g.t(e.b,e.s,e.dt)>=0);t('midi bateria no canal 10',m.tr[1].filter(e=>e.on).length===bat.length&&m.tr[1].every(e=>e.on===undefined||e.ch===9)&&m.tr[1].filter(e=>e.on).every(e=>Object.values(B.GM).includes(e.n)));
 t('midi baixo e teclado em canais proprios',m.tr[2].filter(e=>e.on).every(e=>e.ch===0)&&m.tr[3].filter(e=>e.on).every(e=>e.ch===1)&&m.tr[2].filter(e=>e.on).length===a.baixo.length);
 const on=m.tr[2].filter(e=>e.on),off=m.tr[2].filter(e=>e.on===false);t('midi cada nota acaba',on.length===off.length&&on.every((e,i)=>off.some(o=>o.n===e.n&&o.tick>e.tick)));
 const b0=a.baixo[0],tk=Math.round(g.t(b0.b,b0.s,b0.dt)*a.bpm/60*480);t('midi no tempo certo',Math.abs(on[0].tick-tk)<=1,[on[0].tick,tk]);
 const m3=leMidi(B.midi({...B.gerar({...base,estilo:'balada',compasso:'6/8'})}));const ts=m3.tr[0].find(e=>e.meta===0x58);t('midi 6/8',ts&&ts.data[0]===6&&ts.data[1]===3);}

// ---- riffs
for(const est of B.IDS)for(const [r,mo] of [[4,'m'],[9,'m'],[7,'M'],[3,'M']])for(const comp of ['4/4','6/8']){const f=B.riff({tom:{raiz:r,modo:mo},estilo:est,compasso:comp,semente:r*7+est.length}),sc=B.ESC[f.escala].map(v=>(v+r)%12),id=est+' '+B.NOTAS[r]+mo+' '+comp;
 t(id+' riff no tom',f.notas.length>=4&&f.notas.every(z=>sc.includes(z.n%12)),f.notas.map(z=>z.n));t(id+' riff tocavel',f.pos.length===f.notas.length&&f.pos.every((p,i)=>p.casa>=0&&p.casa<=15&&[40,45,50,55,59,64][p.corda]+p.casa===f.notas[i].n));
 const L=f.tab.split('\n');t(id+' tablatura 6 cordas',L.length===6&&L.every(l=>l.length===L[0].length)&&L[5].startsWith('E|')&&L[0].startsWith('e|'));t(id+' riff de 2 compassos',f.notas.every(z=>z.s>=0&&z.s+z.len<=2*f.passos)&&f.notas.some(z=>z.s>=f.passos));}
{const a=B.riff({tom:{raiz:4,modo:'m'},estilo:'rock',compasso:'4/4',semente:1}),b=B.riff({tom:{raiz:4,modo:'m'},estilo:'rock',compasso:'4/4',semente:1}),c=B.riff({tom:{raiz:4,modo:'m'},estilo:'rock',compasso:'4/4',semente:2});t('riff repete com a semente',a.tab===b.tab);t('riff muda com outra semente',a.tab!==c.tab||JSON.stringify(a.notas)!==JSON.stringify(c.notas));}
{const fr=[{s:0,len:2,n:40},{s:2,len:2,n:43},{s:4,len:2,n:45},{s:6,len:2,n:47},{s:8,len:4,n:50},{s:12,len:4,n:47},{s:16,len:2,n:52},{s:18,len:2,n:50},{s:20,len:4,n:47},{s:24,len:4,n:45},{s:28,len:4,n:43}],x=frase(100,fr,4),a=B.analisar(x,SR);
 t('frase: andamento e comeco',Math.abs(a.bpm-100)<=1&&Math.abs(a.inicio)<.03,[a.bpm,a.inicio]);const ns=B.notas(x,SR,a,{de:0,n:2});t('frase: acha as notas',ns.length===fr.length&&ns.every((z,i)=>z.n===fr[i].n&&z.s===fr[i].s),ns);
 const rp=B.resposta(ns,{tom:{raiz:4,modo:'m'},estilo:'rock',compasso:'4/4',semente:5}),sc=B.ESC[rp.escala].map(v=>(v+4)%12);t('resposta depois da frase, no mesmo ritmo',rp.notas.length===ns.length&&rp.notas.every((z,i)=>z.s===ns[i].s+32&&z.len===ns[i].len));
 t('resposta no tom',rp.notas.every(z=>sc.includes(z.n%12)));t('resposta muda alguma coisa',rp.notas.some((z,i)=>z.n!==ns[i].n));const u=rp.notas[rp.notas.length-1].n%12;t('resposta termina em casa',u===4||u===11,u);t('resposta tem tablatura',rp.tab.split('\n').length===6&&rp.pos.every(p=>p.casa<=15));
 const rr=B.renderRiff(rp,{bpm:a.bpm,inicio:a.inicio},{sr:SR,ref:.1});t('ideia de riff em som',finito(rr.riff[0])&&pico(rr.riff[0])>.02&&pico(rr.riff[0])<=1);const bar=2.4,dep=rr.riff[0].subarray(Math.round((a.inicio+3.2*bar)*SR),Math.round((a.inicio+3.9*bar)*SR));t('a resposta soa inteira, depois da frase',rr.n>=(a.inicio+4*bar)*SR&&pico(dep)>.02&&pico(rr.riff[0].subarray(0,Math.round(1.9*bar*SR)))<1e-6);
 const lg=new Float32Array(SR*(B.MAXSEG+20)).fill(0);lg.set(cliques(120,B.MAXSEG+20,0));const al=B.analisar(lg,SR);t('gravacao longa: so os primeiros minutos',al.cortou&&al.duracao===B.MAXSEG&&Math.abs(al.bpm-120)<=1);}

// ---- riffs medidos (ninguem ouve: conta, escala, mao, fim, semente)
{const raizG=r=>40+((r-4)%12+12)%12,vao=f=>{let m=0;for(let b=0;b<f.compassos;b++){const c=f.pos.filter((p,i)=>p.casa>0&&Math.floor(f.notas[i].s/f.passos)===b).map(p=>p.casa);if(c.length)m=Math.max(m,Math.max(...c)-Math.min(...c));}return m;};
 const fimEm=(f,r)=>{const u=f.notas.reduce((a,z)=>z.s>a.s?z:a,f.notas[0]),pc=((u.n-r)%12+12)%12;return pc===0||pc===7;};let ruins=[];
 for(const est of B.IDS)for(const [r,mo] of [[4,'m'],[9,'m'],[7,'M'],[0,'M'],[2,'m'],[11,'m']])for(const comp of ['4/4','3/4','6/8']){const tabs=new Set();for(let sem=1;sem<=10;sem++){const f=B.riff({tom:{raiz:r,modo:mo},estilo:est,compasso:comp,semente:sem}),sc=B.ESC[f.escala].map(v=>(v+r)%12),P=f.passos,S=B.COMP[comp].s,id=est+' '+r+mo+' '+comp+' '+sem;tabs.add(f.tab);
  if(!(f.notas.length>=6&&f.notas.length<=16))ruins.push(['n',id,f.notas.length]);if(!f.notas.every(z=>sc.includes(z.n%12)&&z.n>=40&&z.n<=76))ruins.push(['tom',id]);
  if(!f.notas.every((z,i)=>z.len>=1&&z.s+z.len<=2*P&&(i===0||f.notas[i-1].s+f.notas[i-1].len<=z.s)))ruins.push(['sobrepoe',id]);if(!fimEm(f,r))ruins.push(['fim',id]);if(vao(f)>5)ruins.push(['mao',id,vao(f),f.tab]);
  if(!f.notas.every(z=>!z.pm||(['metal','hard','punk'].includes(est)&&z.n===raizG(r))))ruins.push(['abafa',id]);
  const lb=P-S,on=b=>f.notas.filter(z=>z.s>=b*P&&z.s<b*P+lb).map(z=>z.s-b*P).join();if(on(0)!==on(1))ruins.push(['ritmo repete',id,on(0),on(1)]);
  if(comp==='4/4'){const m=b=>f.notas.filter(z=>z.s>=b*P&&z.s<b*P+S).map(z=>(z.s-b*P)+':'+z.n+(z.pm?'m':'')).join();if(m(0)!==m(1))ruins.push(['motivo repete',id]);}
  if(JSON.stringify(f)!==JSON.stringify(B.riff({tom:{raiz:r,modo:mo},estilo:est,compasso:comp,semente:sem})))ruins.push(['semente',id]);}
  if(tabs.size<5)ruins.push(['variedade',est,r,comp,tabs.size]);}
 t('riffs: 6 a 16 notas, no tom, mao parada, fim em casa, motivo repetido',ruins.length===0,ruins.slice(0,4));
 for(const est of ['metal','hard','punk'])t(est+' tem abafado',[1,2,3,4,5,6].some(sem=>B.riff({tom:{raiz:4,modo:'m'},estilo:est,compasso:'4/4',semente:sem}).notas.some(z=>z.pm)));
 const uma=B.riff({tom:{raiz:9,modo:'m'},estilo:'rock',compasso:'4/4',semente:4,compassos:1});t('riff de 1 compasso',uma.compassos===1&&uma.notas.length>=3&&uma.notas.every(z=>z.s+z.len<=16)&&fimEm(uma,9)&&uma.tab.split('\n').every(l=>l.split('|').length===3));
 // tablatura: o caso visto (casa 12 no meio da posicao aberta) e notas que cabem na primeira posicao
 const tb=B.tab([43,50,57,62,59,57,55,52].map((n,i)=>({s:i*2,len:2,n})),16,1);t('tab: uma posicao so',tb&&Math.max(...tb.pos.map(p=>p.casa))<=5&&tb.pos.every((p,i)=>[40,45,50,55,59,64][p.corda]+p.casa===[43,50,57,62,59,57,55,52][i]),tb&&tb.texto);
 const al=B.tab([52,55,57,59,62,64,67,69].map((n,i)=>({s:i*2,len:2,n})),16,1),ca=al.pos.filter(p=>p.casa>0).map(p=>p.casa);t('tab: subida sem pulo de casa',Math.max(...ca)-Math.min(...ca)<=5,al.texto);
 const pm=B.tab([{s:0,len:1,n:45,pm:true},{s:2,len:1,n:57},{s:4,len:1,n:45,pm:true}],16,1);t('tab: abafado nas cordas graves',pm.pos[0].corda<=1&&pm.pos[2].corda<=1&&/m/.test(pm.texto));
 t('tab: nota fora do braco',B.tab([{s:0,len:1,n:30}],16,1)===null);
 // IA com poucas notas vira riff inteiro, com as notas dela
 let ri=[];for(let k=1;k<=5;k++)for(const est of ['metal','rock','funk','balada','reggae'])for(const comp of ['4/4','3/4','6/8'])for(const [r,mo] of [[4,'m'],[7,'M'],[1,'m']]){const P=B.COMP[comp].b*B.COMP[comp].s;sd=k*31+est.length+r;const lst=[];const usados=new Set();
  while(lst.length<k){const s=Math.floor(rnd()*2*P);if(usados.has(s))continue;usados.add(s);lst.push({s,g:1+Math.floor(rnd()*7),o:Math.floor(rnd()*3)-1,len:1+Math.floor(rnd()*4)});}lst.sort((a,b)=>a.s-b.s);
  const o={tom:{raiz:r,modo:mo},estilo:est,compasso:comp,semente:k},f=B.riffIA(lst,o),sc=B.escTom(o.tom),b0=raizG(r),id=k+' '+est+' '+comp+' '+r+mo,dobra=n=>{while(n<40)n+=12;while(n>76)n-=12;return n;};
  if(f.notas.length<6||f.notas.length>16)ri.push(['n',id,f.notas.length]);if(!f.notas.every(z=>sc.includes(z.n%12)))ri.push(['tom',id]);
  if(!lst.every(z=>f.notas.some(q=>q.s===z.s&&q.n===dobra(b0+12*z.o+B.ESC[mo==='M'?'ion':'eol'][z.g-1]))))ri.push(['notas da IA',id]);
  if(!f.notas.every((z,i)=>z.len>=1&&z.s+z.len<=2*P&&(i===0||f.notas[i-1].s+f.notas[i-1].len<=z.s)))ri.push(['sobrepoe',id]);if(!f.tab||f.pos.length!==f.notas.length)ri.push(['tab',id]);
  if(JSON.stringify(f)!==JSON.stringify(B.riffIA(lst,o)))ri.push(['semente',id]);}
 t('ia: riff de 1 a 5 notas vira 6 a 16, com as notas da IA',ri.length===0,ri.slice(0,4));
 let lix=0;for(const x of [null,undefined,'x',[],[{}],[null,5,{s:'a',g:9}],[{s:3,g:2,o:0,len:99},{s:3,g:4,o:7,len:-2}]])try{const f=B.riffIA(x,{tom:{raiz:4,modo:'m'}});if(f.notas.length>=6&&f.tab&&f.notas.every(z=>Number.isFinite(z.n)&&z.s+z.len<=32))lix++;}catch(e){}t('ia: riff com lixo nao quebra',lix===7,lix);
 const c2=B.conferirIA({estilo:'rock',riff:[{passo:0,grau:1,oitava:0,duracao:2},{passo:6,grau:5,oitava:0,duracao:2}]},16),c1=B.conferirIA({estilo:'rock',riff:[{passo:0,grau:1,oitava:0,duracao:2}]},16);t('ia: riff curto aceito e completado',c2.riff&&c2.riff.length===2&&c1.riff===null&&B.riffIA(c2.riff,{tom:{raiz:4,modo:'m'},estilo:'rock',compasso:'4/4'}).notas.length>=6);
 // resposta: mesmo ritmo, mesmo desenho (transposto), no tom, fim em casa
 let rs=[];for(let sem=1;sem<=20;sem++)for(const [r,mo,est] of [[4,'m','rock'],[9,'m','metal'],[7,'M','pop'],[2,'M','blues'],[0,'m','funk']]){sd=sem*7+r;const P=16,fr=[];let n=raizG(r)+12;for(let s=0;s<2*P;s+=1+Math.floor(rnd()*3)){fr.push({s,len:1,n});n+=[-3,-2,-1,1,2,3,5][Math.floor(rnd()*7)];n=Math.max(42,Math.min(70,n));}fr.forEach((z,i)=>z.len=Math.max(1,Math.min(2,(fr[i+1]?fr[i+1].s:2*P)-z.s)));
  const a=B.resposta(fr,{tom:{raiz:r,modo:mo},estilo:est,compasso:'4/4',semente:sem}),sc=B.ESC[a.escala].map(v=>(v+r)%12),q=a.frase,id=sem+' '+r+mo,m=Math.ceil(q.length/2),sg=x=>Math.sign(x);
  if(!a.notas.every((z,i)=>z.s===q[i].s+2*P&&z.len===q[i].len))rs.push(['ritmo',id]);if(!a.notas.every(z=>sc.includes(z.n%12)&&z.n>=40&&z.n<=76))rs.push(['tom',id]);if(!fimEm(a,r))rs.push(['fim',id]);
  let des=0;for(let i=1;i<m-1;i++)if(sg(a.notas[i].n-a.notas[i-1].n)!==sg(q[i].n-q[i-1].n))des++;if(des>0)rs.push(['desenho',id,des]);if(a.notas.every((z,i)=>z.n===q[i].n))rs.push(['igual',id]);if(!a.tab)rs.push(['tab',id]);}
 t('resposta: eco do ritmo e do desenho, no tom, fim em casa',rs.length===0,rs.slice(0,4));
 // som de cada estilo, sem NaN e sem estourar
 for(const est of B.IDS){const f=B.riff({tom:{raiz:7,modo:'M'},estilo:est,compasso:'4/4',semente:9}),q=B.renderRiff(f,{bpm:B.ESTILOS[est].bpm,inicio:.2},{sr:22050,ref:.3,vezes:2});t(est+' riff soa limpo',finito(q.riff[0])&&finito(q.riff[1])&&pico(q.riff[0])<=1&&pico(q.riff[1])<=1&&pico(q.riff[0])>.02,pico(q.riff[0]));}
 const qi=B.renderRiff(B.riffIA([{s:0,g:1,o:-1,len:8}],{tom:{raiz:4,modo:'m'},estilo:'metal'}),{bpm:180,inicio:0},{sr:22050,ref:.35});t('riff da IA soa limpo',finito(qi.riff[0])&&pico(qi.riff[0])<=1&&pico(qi.riff[0])>.02);}

// ---- IA: so texto, conferido, e sem ela tudo funciona
{const ctx=B.contexto({...an,estilo:'rock',intensidade:.6});t('contexto curto e sem som',ctx.length<300&&/bpm/.test(ctx)&&/E minor/.test(ctx),ctx);
 const bom={estilo:'metal',intensidade:80,teclado:'off',bumbo:'x.x.x.x.x.x.x.x.',caixa:'....x.......x...',chimbal:'x x x x x x x x',baixo:'x-x-x-x-5-5-8-a-',viradas:4,riff:[{passo:0,grau:1,oitava:0,duracao:2},{passo:2,grau:3,oitava:0,duracao:2},{passo:4,grau:5,oitava:0,duracao:2},{passo:20,grau:7,oitava:-1,duracao:4},{passo:99,grau:3,oitava:0,duracao:2}]};
 const c=B.conferirIA(bom,16);t('ia: estilo e numeros',c.estilo==='metal'&&c.intensidade===.8&&c.teclado==='off'&&c.viradas===4);t('ia: linhas conferidas (espaco vira pausa)',c.padrao.K===bom.bumbo&&c.padrao.S===bom.caixa&&c.padrao.H==='x.x.x.x.x.x.x.x.'&&c.padrao.B===bom.baixo,c.padrao);t('ia: riff dentro do compasso',c.riff.length===4&&c.riff.every(z=>z.s<32));
 const ri=B.riffIA(c.riff,{tom:{raiz:4,modo:'m'},estilo:'metal',compasso:'4/4'});t('ia: riff vira notas no tom',ri.notas.every(z=>B.escTom({raiz:4,modo:'m'}).includes(z.n%12))&&ri.pos.length===ri.notas.length);
 let e=0;for(const ruim of [null,{},{estilo:'jazz fusion'},'texto'])try{B.conferirIA(ruim,16);}catch(x){e++;}t('ia: resposta ruim recusada',e===4);
 const z=B.conferirIA({estilo:'pop',intensidade:'muito',teclado:'harpa',bumbo:'xxxxxxxxxxxxxxxxxxxxxxx',caixa:'<script>',chimbal:7,baixo:'----------------',viradas:'tres',riff:'nao'},16);t('ia: lixo vira padrao do estilo',z.estilo==='pop'&&z.teclado==='auto'&&!z.padrao.K&&!z.padrao.S&&!z.padrao.H&&!z.padrao.B&&z.viradas===8&&z.riff===null&&z.intensidade===.5);
 const resp=(st,j)=>({ok:st<400,status:st,json:async()=>j});let ped=[];const peca=(o,...rs)=>{let i=0;ped=[];return B.pedirIA(Object.assign({ctx,desejo:'quero um metal pesado <b>com</b> bumbo duplo',passos:16,buscar:async(u,x)=>{ped.push([u,x]);const r=rs[Math.min(i++,rs.length-1)];if(r instanceof Error)throw r;return r;}},o));};
 (async()=>{const r=await peca({servidor:'https://s.test'},resp(200,{texto:JSON.stringify(bom)}));t('ia pelo servidor do programa',r.estilo==='metal'&&ped.length===1);const corpo=JSON.parse(ped[0][1].body);
  t('ia so recebe texto curto',typeof corpo.pedido==='string'&&corpo.pedido.length<=400&&!/[<>]/.test(corpo.pedido)&&corpo.pedido.startsWith('Take:')&&corpo.base===B.base()&&ped[0][1].body.length<40000);
  const g=await peca({chave:'K'.repeat(39)},resp(200,{candidates:[{content:{parts:[{text:JSON.stringify(bom)}]}}]}));t('ia pela chave do Google',g.estilo==='metal'&&ped[0][0].startsWith('https://generativelanguage.googleapis.com/'));
  let er=null;try{await peca({servidor:'https://s.test'},Error('sem rede'));}catch(x){er=x;}t('ia fora do ar da erro (a tela usa as regras)',er&&er.code==='rede');
  er=null;try{await peca({servidor:'https://s.test'},resp(200,{texto:'{"estilo":"polca"}'}),resp(200,{texto:'nada'}));}catch(x){er=x;}t('ia que responde errado da erro depois de 2 tentativas',er&&ped.length===2);
  t('palavras sem internet',(w=>w.estilo==='metal'&&w.intensidade===.85&&w.teclado==='off')(B.palavras('Metal bem PESADO, sem teclado')));t('palavras em ingles e espanhol',B.palavras('slow ballad with organ').estilo==='balada'&&B.palavras('slow ballad with organ').teclado==='orgao'&&B.palavras('reggae suave').intensidade===.2);
  t('base tem esquema',JSON.parse(B.base()).esquema.properties.estilo.enum.length===B.IDS.length);
  await tela();fim();})();}

// ---- a tela, com um DOM de mentira (so a logica dos botoes; a tela de verdade e testada no Windows)
async function tela(){const no=()=>{const o={value:'',textContent:'',disabled:false,dataset:{},_q:new Map(),classList:{s:new Set(),toggle(c,v){const x=v===undefined?!this.s.has(c):!!v;x?this.s.add(c):this.s.delete(c);return x;},add(c){this.s.add(c);},remove(c){this.s.delete(c);},contains(c){return this.s.has(c);}},
  set className(v){v.split(' ').forEach(c=>c&&o.classList.add(c));},set innerHTML(h){o._h=h;o._q.clear();for(const m of h.matchAll(/<select id="([^"]+)">(?:<option value="([^"]*)")?/g))o.querySelector('#'+m[1]).value=m[2]||'';},get innerHTML(){return o._h||'';},after(x){o._d=x;},
  querySelector(q){if(!o._q.has(q)){const e=no();o._q.set(q,e);if(q==='#bd-int')e.value='55';}return o._q.get(q);},querySelectorAll(q){return q==='[data-bd]'?[...(o._h||'').matchAll(/data-bd="(\w+)"/g)].map(m=>{const e=o.querySelector('[data-bd='+m[1]+']');e.dataset.bd=m[1];return e;}):[];}};return o;};
 global.document={createElement:no};global.HTMLUI={montar:(el,html)=>{el.innerHTML=html;}};let F=[];const sv=[],av=[],ls={d:{},get(k,v){return this.d[k]??v;},set(k,v){this.d[k]=v;}},junta=(c,sr)=>({sampleRate:sr,length:c[0].length,getChannelData:i=>c[i]||c[0]});
 const EST={faixas:()=>F,poe:(nome,buf,ini,de)=>{F.push(Object.assign({id:'f'+F.length,nome,ini,buf},de||{}));},tira:async f=>{F=F.filter(q=>q!==f);},junta,sel:()=>F[0],rec:()=>null};
 const abre=srv=>{const u=B.ui({esc:String,toast:m=>av.push(m),ls,save:(n,b)=>sv.push([n,b.length]),wav:E.wav,est:()=>EST,ia:()=>({chave:'',servidor:srv})}),r=no();r.innerHTML='<div class="ec">'+u.botao+'</div>';u.liga(r);const el=r.querySelector('.ec')._d;r.querySelector('[data-bd=abre]').onclick();return {u,el,c:k=>el.querySelector('[data-bd='+k+']').onclick(),v:(q,x)=>{if(x!==undefined)el.querySelector(q).value=x;return el.querySelector(q).value;}};};
 const {u,el,c,v}=abre('');t('tela: painel abre',!el.classList.contains('hidden'));await c('cria');t('tela: sem faixa avisa',av.length===1&&!F.length);
 const x=guitarra(120,[4,4,7,9,0,2,4,4,4,4,7,9],0);EST.poe('g',junta([x,x],SR),SR/2,{bpm:120,contou:true});el.onpointerenter();v('#bd-f',F[0].id);await c('ouve');
 t('tela: ouviu e preencheu',+v('#bd-bpm')===120&&v('#bd-tom')==='4:m'&&u.estado().an.compassos===12,[v('#bd-bpm'),v('#bd-tom')]);
 v('#bd-est','metal');await c('cria');t('tela: banda alinhada a gravacao',F.filter(f=>f.banda).map(f=>f.banda).join()==='bat,bai'&&F.filter(f=>f.banda).every(f=>f.ini===SR/2&&f.buf.length===Math.ceil(B.duracao(u.estado().arr)*SR)));
 v('#bd-est','pop');await c('outra');t('tela: outra versao troca as faixas',F.filter(f=>f.banda).length===3&&u.estado().arr.semente===2);
 v('#bd-desc','balada lenta com orgao');await c('cria');t('tela: descricao sem IA',u.estado().arr.estilo==='balada'&&u.estado().arr.teclado==='orgao');
 v('#bd-ac','Em | C D x7');const n0=av.length;await c('cria');await c('cria');t('tela: acorde errado avisa uma vez',av.length===n0+1&&u.estado().arr.acordes[1].raiz===0);
 await c('riff');t('tela: ideia de riff',F.filter(f=>f.banda==='riff').length===1&&el.querySelector('#bd-tab').textContent.split('\n').length===7);c('midi');c('wav');t('tela: salva midi e wav',sv.length===2&&sv.every(z=>z[1]>100));
 v('#bd-cp','3/4');await el.querySelector('#bd-cp').onchange();await c('cria');t('tela: 3/4',u.estado().arr.passos===12);
 global.fetch=async()=>({ok:true,status:200,json:async()=>({texto:JSON.stringify({estilo:'funk',intensidade:70,teclado:'orgao',bumbo:'',caixa:'',chimbal:'',baixo:'',viradas:4,riff:[{passo:0,grau:1,oitava:0,duracao:2},{passo:4,grau:3,oitava:0,duracao:2},{passo:8,grau:5,oitava:0,duracao:2}]})})});
 const s2=abre('https://s.test');s2.v('#bd-f',F[0].id);s2.v('#bd-desc','algo para dancar');await s2.c('cria');t('tela: IA escolhe',s2.u.estado().arr.estilo==='funk'&&s2.u.estado().arr.teclado==='orgao');await s2.c('riff');t('tela: riff da IA',(n=>n.length>=6&&n.length<=16&&[0,4,8].every(q=>n.some(z=>z.s===q)))(s2.u.estado().rf.notas));
 global.fetch=async()=>({ok:true,status:200,json:async()=>({texto:JSON.stringify({estilo:'hard',intensidade:55,teclado:'auto',bumbo:'x...x...x...x...',caixa:'',chimbal:'x.x.x.x.x.x.x.x.',baixo:'',viradas:8,riff:[]})})});
 const s3=abre('https://s.test');s3.v('#bd-f',F[0].id);s3.v('#bd-cp','4/4');s3.v('#bd-desc','rock pesado, bateria rapida, sem teclado');await s3.c('cria');const A3=s3.u.estado().arr,an3=s3.u.estado().an;
 const morna=B.gerar({...A3,acordes:A3.acordes.slice(0,A3.compassos),intensidade:.55,rapido:false,padrao:s3.u.estado().sug.padrao}),hh=a=>a.bateria.filter(e=>/^[HOR]$/.test(e.p)).length/a.compassos;
 t('tela: palavras ganham da IA morna',A3.estilo==='hard'&&A3.intensidade===.85&&A3.rapido&&A3.teclado==='off'&&+s3.v('#bd-int')===85,[A3.estilo,A3.intensidade,A3.rapido,A3.teclado]);
 t('tela: bateria rapida sem mudar o andamento',A3.bpm===an3.bpm&&hh(A3)>=1.6*hh(morna),[A3.bpm,an3.bpm,hh(A3),hh(morna)]);await s3.c('outra');t('tela: outra versao continua rapida',s3.u.estado().arr.rapido===true);
 global.fetch=async()=>{throw Error('x');};const n1=av.length;await s2.c('cria');t('tela: sem IA usa as regras',av.length===n1+1&&s2.u.estado().arr&&s2.u.estado().sug===null);delete global.fetch;delete global.document;}

function fim(){
 // ---- programa: copias iguais e arquivos ligados
 const le=f=>fs.readFileSync(path.join(R,f));t('banda igual nas duas pedaleiras',fs.existsSync(path.join(R,'common/engine/banda.js')));t('estudio igual nas duas pedaleiras',fs.existsSync(path.join(R,'common/engine/estudio.js')));
 for(const d of ['src','gp200/src']){const h=le(d+'/index.html').toString(),a=le(d+'/app.js').toString();t(d+' carrega a banda antes do estudio',/banda\.js"><\/script><script src="\/estudio\.js"/.test(h));t(d+' liga a banda no estudio',/BANDA\.ui\(/.test(a)&&/extra:BAND/.test(a));}
 t('o programa do Windows leva a banda',/engine\\banda\.js/.test(le('build.ps1').toString()));t('o servidor da IA conhece a banda',/banda\.js/.test(le('servidor/assina.js').toString()));
 console.log(tempos.join(' | '));console.log('banda: passou '+ok+', falhou '+bad);process.exit(bad?1:0);}
