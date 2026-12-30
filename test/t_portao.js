// Portao de qualidade: arquivos bons e ruins de cada tipo, feitos aqui mesmo (nada de audio guardado), as medidas guardadas, a quarentena,
// o aviso que pede confirmacao e o que fazer quando a gravacao para no meio. Confere tambem que nenhum caminho de gravacao dos dois programas passa por fora. uso: node test/t_portao.js
const fs=require('fs'),path=require('path'),crypto=require('crypto'),R=path.join(__dirname,'..');
const P=require('../src/engine/portao.js'),E=require('../src/engine/efeito.js'),V=require('../src/engine/vfx.js'),A=require('../src/engine/nam_a2lite.js'),C=require('../src/core.js'),TB=require('../src/engine/timbre.js');
const cat=new C.Catalog(JSON.parse(fs.readFileSync(R+'/src/catalog.json')));
let ok=0;const bad=[];const T=(n,c,d)=>{if(c)ok++;else{bad.push(n);console.log('FALHA '+n,d===undefined?'':JSON.stringify(d).slice(0,600));}};
const enc=o=>new TextEncoder().encode(typeof o==='string'?o:JSON.stringify(o)), num=v=>typeof v==='number'&&Number.isFinite(v);
// ---- arquivos de teste, sempre iguais
let sem=7;const rnd=()=>((sem=(Math.imul(sem,1103515245)+12345)&0x7fffffff)/0x40000000-1);
const pesos=n=>{sem=7;const w=Array.from({length:n},()=>rnd()*.15);w[n-1]=.5;return w;};
const namLite=(o={})=>({version:'0.5.4',architecture:'WaveNet',sample_rate:48000,config:{...A.config,head_scale:.5},weights:pesos(1871),metadata:{name:'Teste',gear_type:'amp',modeled_by:'Portao'},...o});
const namA1={version:'0.5.2',architecture:'WaveNet',sample_rate:48000,config:{layers:[{input_size:1,condition_size:1,channels:16,head_size:8,kernel_size:3,dilations:[1,2,4],activation:'Tanh',gated:false,head_bias:false}],head_scale:.02},weights:pesos(400)};
const namFull={version:'0.6.0',architecture:'SlimmableContainer',sample_rate:48000,config:{submodels:[{max_value:1,model:{architecture:'WaveNet',sample_rate:48000,config:{layers:[{kernel_sizes:[3,3],channels:8}]},weights:pesos(3000)}}]}};
const wav=(sr,ch,n,f,bits=24)=>{const by=bits/8,b=new ArrayBuffer(44+n*ch*by),v=new DataView(b),t=(o,x)=>{for(let i=0;i<4;i++)v.setUint8(o+i,x.charCodeAt(i));};t(0,'RIFF');v.setUint32(4,36+n*ch*by,true);t(8,'WAVE');t(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,sr,true);v.setUint32(28,sr*ch*by,true);v.setUint16(32,ch*by,true);v.setUint16(34,bits,true);t(36,'data');v.setUint32(40,n*ch*by,true);
  for(let i=0;i<n;i++)for(let c=0;c<ch;c++){const o=44+(i*ch+c)*by;if(bits===24){const x=Math.round(f(i)*8388607);v.setUint8(o,x&255);v.setUint8(o+1,(x>>8)&255);v.setUint8(o+2,(x>>16)&255);}else v.setUint8(o,Math.round(f(i)*127)+128);}return new Uint8Array(b);};
const irBom=wav(44100,1,900,i=>.25*Math.exp(-i/70)*Math.cos(i*.35)), irLongo=wav(48000,2,48000,i=>.5*Math.exp(-i/9000)*Math.cos(i*.2)), irMudo=wav(44100,1,500,()=>0), ir8=wav(44100,1,500,i=>.5*Math.exp(-i/50),8);
const rec=o=>E.conferir(JSON.parse(JSON.stringify(o))), pr=n=>[...E.PRONTOS,...E.PEDAIS].find(p=>p.nome===n);
/** .fxlab grande demais para a GP-200LT: o mesmo efeito com o codigo crescido (o arquivo continua no formato). */
function fxGrande(b,extra){const n=b.length+extra,o=new Uint8Array(n);o.set(b);const v=new DataView(o.buffer);v.setUint32(4,n,true);v.setUint32(20,n-16,true);v.setUint32(28,n-1040,true);return o;}
const branco=()=>C.parseData(C.fromPrst(TB.branco()).data), TPL=Uint8Array.from(Buffer.from(fs.readFileSync(R+'/src/template.txt','utf8').trim(),'base64'));
/** Efeitos de mentira para os testes de som: um que explode e um que fica soando sozinho (ressonador sem perda). */
const explode=async(x,o)=>{const y=new Float32Array(x.length+Math.round((o.cauda||0)*44100));let z=0;for(let i=0;i<y.length;i++){z=(x[i]||0)+1.002*z;y[i]=.01*z;}return y;};
const zumbe=async(x,o)=>{const y=new Float32Array(x.length+Math.round((o.cauda||0)*44100)),d=new Float32Array(151);for(let i=0;i<y.length;i++){const v=Math.max(-1,Math.min(1,(x[i]||0)+d[i%151]));d[i%151]=v;y[i]=.5*v;}return y;};   // eco sem perda: nunca para
(async()=>{
 // SHA-256 igual ao do Node
 for(const n of [0,3,55,56,64,1000,123457]){const u=new Uint8Array(crypto.randomBytes(n));T('sha256 de '+n+' bytes',P.sha256(u)===crypto.createHash('sha256').update(u).digest('hex'));}
 const av=(e,c)=>P.avalia(e,Object.assign({modelo:'lt'},c));
 // ---- NAM
 let r=await av({nome:'Amp A2 Lite.nam',dados:enc(namLite()),origem:{fonte:'TONE3000 · https://www.tone3000.com/tones/x-1',autor:'Fulano',licenca:'cc-by'}});
 T('NAM A2 Lite passa',r.estado!=='bloqueado'&&r.tipo==='nam'&&r.formato.arquitetura==='A2 Lite',r);
 T('NAM: sha, tamanho, origem e licenca no relatorio',/^[0-9a-f]{64}$/.test(r.sha256)&&r.tamanho>1000&&r.origem.autor==='Fulano'&&r.origem.licenca==='cc-by'&&r.versao===P.VERSAO);
 T('NAM: som medido (numeros, nao so ok)',['estabilidade','nivel','corte','resposta','aliasing','tempo','robustez'].every(k=>r.testes.some(t=>t.nome===k&&t.feito))&&num(r.medidas.estabilidade.picoDb)&&r.medidas.corte.curva.length===6&&r.medidas.corte.curva.every(c=>c.every(num))&&r.medidas.resposta.knobs[0].pos[0].db.every(num)&&num(r.medidas.aliasing.nivelDb)&&num(r.medidas.nivel.volumeVsBypassDb),r.medidas);
 console.log('  NAM A2 Lite:',r.estado,'pico',r.medidas.estabilidade.picoDb,'dB · corte em',r.medidas.corte.inicioDb,'· aliasing',r.medidas.aliasing.nivelDb,'dB · resposta',r.medidas.resposta.knobs[0].pos[0].db.join('/'));
 r=await av({nome:'Amp cab.nam',dados:enc(namLite({metadata:{gear_type:'amp_cab'}}))},{testar:false});T('NAM com caixa: aviso, nao bloqueia',r.estado==='aviso'&&r.avisos.some(a=>a.k==='nam-cab'),r.avisos);
 r=await av({nome:'Amp 44k.nam',dados:enc(namLite({sample_rate:44100}))});T('NAM de 44,1 kHz bloqueado',r.estado==='bloqueado'&&r.bloqueios[0].k==='nam-incompativel'&&/48/.test(r.bloqueios[0].m)&&!!r.bloqueios[0].c&&r.proximo===r.bloqueios[0].c,r.bloqueios);
 r=await av({nome:'Amp A1.nam',dados:enc(namA1)});T('NAM A1 bloqueado, arquitetura dita',r.estado==='bloqueado'&&/A1/.test(r.formato.arquitetura),r.formato);
 r=await av({nome:'Amp Full.nam',dados:enc(namFull)});T('NAM A2 Full sem Lite bloqueado',r.estado==='bloqueado'&&/Full/.test(r.formato.arquitetura)&&/A2/.test(r.proximo),r);
 r=await av({nome:'quebrado.nam',dados:enc('{"architecture":"WaveNet",')});T('NAM quebrado bloqueado',r.estado==='bloqueado');
 r=await av({nome:'Amp dentro.nam',dados:enc({architecture:'SlimmableContainer',config:{submodels:[{max_value:.3,model:namLite()},{max_value:1,model:namFull.config.submodels[0].model}]}})},{testar:false});
 T('NAM A2 com Lite dentro: vai so a Lite',r.estado!=='bloqueado'&&r.simplificacoes.some(s=>/Lite/.test(s)),r);
 // ---- IR
 r=await av({nome:'cab.wav',dados:irBom});T('IR bom aprovado',r.estado==='aprovado'&&r.tipo==='ir'&&r.formato.amostragemHz===44100,r);
 T('IR: convolucao medida',num(r.medidas.ir.energiaDb)&&num(r.medidas.nivel.volumeVsBypassDb)&&r.medidas.resposta.knobs[0].pos[0].db.every(num)&&r.medidas.tempo.latenciaMs===0&&!r.medidas.estabilidade.oscila,r.medidas);
 console.log('  IR bom:',r.estado,'energia',r.medidas.ir.energiaDb,'dB · ganho',r.medidas.nivel.volumeVsBypassDb,'dB · resposta',r.medidas.resposta.knobs[0].pos[0].db.join('/'));
 r=await av({nome:'longo.wav',dados:irLongo});T('IR longo e estereo: aviso, convertido e cortado',r.estado==='aviso'&&r.avisos.some(a=>a.k==='ir-estereo')&&r.avisos.some(a=>a.k==='ir-longo'&&/23 ms/.test(a.m))&&r.simplificacoes.length===2&&r.medidas.ir.perdaCaudaPct>50,r);
 r=await av({nome:'mudo.wav',dados:irMudo});T('IR mudo bloqueado',r.estado==='bloqueado'&&r.bloqueios[0].k==='ir-mudo');
 r=await av({nome:'8bits.wav',dados:ir8});T('IR de 8 bits bloqueado',r.estado==='bloqueado'&&r.bloqueios[0].k==='wav',r.bloqueios);
 r=await av({nome:'cab.wav',dados:enc('nao sou wav'),tipo:'ir'});T('IR que nao e WAV bloqueado',r.estado==='bloqueado');
 r=await av({nome:'cab.jpg',dados:irBom});T('IR reconhecido pelo conteudo, nao pela extensao',r.tipo==='ir'&&r.estado==='aprovado');
 // ---- efeitos proprios
 const eco=rec(pr('Eco Limpo')),bEco=E.montar(eco);
 r=await av({nome:'eco.fxlab',dados:bEco});T('fxlab de motor nosso: tocado sem a receita',r.estado==='aprovado'&&r.formato.motor==='eco'&&r.testes.find(t=>t.nome==='estabilidade').feito,r);
 r=await av({nome:'Eco Limpo',receita:pr('Eco Limpo'),origem:{criadoPor:'ia'}});T('receita da IA aprovada, com knobs medidos em 3 posicoes',r.estado==='aprovado'&&r.medidas.resposta.knobs.length===3&&r.medidas.resposta.knobs.every(k=>k.pos.length===3)&&r.medidas.robustez.extremos.length===2&&r.medidas.robustez.parametroInvalidoCorrigido===true,r);
 const dist=await P.avalia({nome:'Serra Fria',receita:pr('Serra Fria')},{modelo:'lt'});T('distorcao: curva de corte e aliasing medidos',dist.medidas.corte.inicioDb!==undefined&&num(dist.medidas.aliasing.nivelDb)&&dist.medidas.corte.curva.length>=2,dist.medidas);
 console.log('  Serra Fria:',dist.estado,'corte em',dist.medidas.corte.inicioDb,'dB · aliasing',dist.medidas.aliasing.nivelDb,'dB · ganho',dist.medidas.nivel.volumeVsBypassDb,'dB · custo',dist.medidas.custo.dsp);
 const gr=fxGrande(bEco,13000);T('fxlab grande continua no formato',(()=>{try{return E.ler(gr).ocupa>12224;}catch(e){return false;}})());
 r=await av({nome:'grande.fxlab',dados:gr});T('fxlab acima do limite da GP-200LT bloqueado',r.estado==='bloqueado'&&/12224/.test(r.bloqueios[0].m),r.bloqueios);
 r=await av({nome:'grande.fxlab',dados:gr},{modelo:'gp200'});T('o mesmo cabe na GP-200 (so aviso de codigo de fora)',r.estado==='aviso'&&!r.bloqueios.length,r);
 const fora=bEco.slice();fora[1040+64]^=0xff;r=await av({nome:'fora.fxlab',dados:fora});T('fxlab de outra origem: aviso e o som nao e inventado',r.estado==='aviso'&&r.testes.some(t=>t.nome==='som'&&!t.feito)&&!r.medidas.estabilidade,r);
 r=await av({nome:'x.fxlab',dados:bEco.slice(0,1500)});T('fxlab cortado bloqueado',r.estado==='bloqueado');
 const vfx=V.faz(bEco,{motor:'eco'});r=await av({nome:'eco.vfx',dados:enc(vfx)});T('.vfx bom aprovado',r.estado==='aprovado'&&/vfx/.test(r.rotulo),r);
 for(const [n,mud,re] of [['sinal limpo',d=>{d.needs=['dry'];},'vfx-dry'],['segundo plano',d=>{d.needs=2;},'vfx-background'],['48 kHz',d=>{d.rates=[48000];},'vfx-taxa'],['outra pedaleira',d=>{d.builds=d.builds.filter(b=>b.target==='gp200');},'vfx']]){const d=JSON.parse(vfx);mud(d);r=await av({nome:n+'.vfx',dados:enc(d)});T('.vfx que pede '+n+' bloqueado',r.estado==='bloqueado'&&r.bloqueios[0].k===re,r.bloqueios);}
 r=await av({nome:'Tube Screamer Meu',receita:Object.assign(JSON.parse(JSON.stringify(pr('Ouro Velho'))),{nome:'Tube Screamer Meu'})});T('marca no nome de um efeito criado: aviso',r.avisos.some(a=>a.k==='marca'&&/Tube Screamer/.test(a.m)),r.avisos);
 // efeito instavel de proposito: explode (bloqueado, nada vira numero bom) e fica soando sozinho (bloqueado, com os numeros)
 r=await av({nome:'Explode',receita:pr('Cola'),processa:explode});T('efeito que explode bloqueado',r.estado==='bloqueado'&&['nan','dispara'].includes(r.bloqueios[0].k)&&r.medidas.estabilidade.naoFinitos>0,r.medidas.estabilidade);
 r=await av({nome:'Zumbido',receita:pr('Cola'),processa:zumbe});T('efeito que oscila sozinho bloqueado',r.estado==='bloqueado'&&r.bloqueios.some(b=>b.k==='oscila')&&r.medidas.estabilidade.oscila===true&&num(r.medidas.estabilidade.caudaFimDb),r.medidas.estabilidade);
 console.log('  Zumbido:',r.estado,'cauda',r.medidas.estabilidade.caudaInicioDb,'→',r.medidas.estabilidade.caudaFimDb,'dB');
 // ---- presets
 const p=branco();r=await av({nome:'branco',preset:p},{cat});T('preset em branco aprovado',r.estado==='aprovado'&&r.tipo==='preset'&&r.testes.some(t=>t.nome==='som'&&!t.feito),r);
 const q=branco();q.blocks[3].id=cat.enc(3,C.NAM,2);q.blocks[3].on=true;q.blocks[0].fl[0]=999;const sl={nam:['Um','Dois','',null],ir:null};
 r=await av({nome:'usa NAM 3',preset:q},{cat,slots:sl});T('preset que usa um NAM vazio: aviso com o slot',r.estado==='aviso'&&r.avisos.some(a=>/NAM 3/.test(a.m)),r.avisos);
 T('preset com ajuste fora da faixa: aviso e simplificacao',r.avisos.some(a=>a.k==='fora-faixa')&&r.simplificacoes.some(s=>/999/.test(s)),r);
 r=await av({nome:'usa NAM 3',preset:q},{cat,slots:{nam:['Um','Dois','Tres']}});T('com o NAM la, so o ajuste fora da faixa',r.avisos.length===1);
 const arq=C.toPrst(C.buildData(q,cat),TPL);r=await av({nome:'x.prst',dados:arq},{cat,slots:sl});T('.prst pelo conteudo',r.tipo==='preset'&&r.avisos.some(a=>/NAM 3/.test(a.m)),r);
 const err=arq.slice();err[100]^=1;r=await av({nome:'x.prst',dados:err},{cat});T('.prst com soma errada: aviso',r.avisos.some(a=>a.k==='prst-soma'));
 const z=branco();z.blocks.forEach(b=>{b.id=0x7abcdef0;});r=await av({nome:'outra',preset:z},{cat});T('preset de outra pedaleira bloqueado',r.estado==='bloqueado'&&r.bloqueios[0].k==='outra-pedaleira',r);
 const ia=branco();ia.name='Marshall Crunch';r=await av({nome:ia.name,preset:ia,origem:{criadoPor:'ia'}},{cat});T('preset da IA com marca no nome: aviso',r.avisos.some(a=>a.k==='marca'&&/Marshall/.test(a.m)));
 // ---- SnapTone
 const sb=new Uint8Array(8192);sb.set([0x56,0x54,0x53,0x49]);r=await av({nome:'x.clo',dados:sb});T('SnapTone com soma errada bloqueado',r.tipo==='snap'&&r.estado==='bloqueado'&&r.bloqueios[0].k==='snap-soma',r);
 r=await av({nome:'x.clo',dados:new Uint8Array(5000),tipo:'snap'});T('SnapTone de tamanho errado bloqueado',r.estado==='bloqueado');
 // ---- esquema (Tarefa B): projeto ilegivel ou incompleto nao passa; o bom vira efeito e e medido
 r=await av({nome:'Foto ruim',esquema:{versao:1,nome:'Pedal Foto',legibilidade:.35,componentes:[{ref:'R1',valor:'10k'},{ref:'C1',valor:'?'}],ligacoes:[['R1.1','C1.2'],['C1.1','Q9.2']]}});
 T('esquema ilegivel e incompleto bloqueado, com cada motivo',r.estado==='bloqueado'&&r.tipo==='esquema'&&['esquema-ilegivel','esquema-valores','esquema-ligacoes','esquema-sem-receita'].every(k=>r.bloqueios.some(b=>b.k===k))&&['C1','Q9'].every(w=>r.bloqueios.some(b=>b.m.includes(w))),r.bloqueios);
 r=await av({nome:'Sem nada',esquema:{}});T('esquema vazio bloqueado',r.estado==='bloqueado'&&r.bloqueios.length>=2);
 r=await av({nome:'Ouro Meu',esquema:{versao:1,nome:'Ouro Meu',legibilidade:.92,componentes:[{ref:'R1',valor:'10k'},{ref:'C1',valor:'47n'},{ref:'D1',valor:'1N914'}],ligacoes:[['in','R1.1'],['R1.2','C1.1'],['C1.2','D1.1'],['D1.2','out']],receita:pr('Ouro Velho'),simplificacoes:['Diodos de germânio viraram silício.']}});
 T('esquema bom: vira efeito, medido, simplificacao guardada',r.estado==='aprovado'&&r.tipo==='esquema'&&num(r.medidas.corte.curva[0][1])&&r.simplificacoes.includes('Diodos de germânio viraram silício.')&&r.formato.componentes===3,r);
 {const ov=rec(pr('Ouro Velho')),bo=E.montar(ov);r=await av({nome:'Ouro Meu',dados:bo,esquema:{versao:1,nome:'Ouro Meu',legibilidade:.9,componentes:[{ref:'R1',valor:'10k'}],ligacoes:[['in','R1.1'],['R1.2','out']],receita:ov}});T('esquema com o .fxlab ja montado (caminho do programa): mede o arquivo que vai',r.estado==='aprovado'&&r.sha256===P.sha256(bo)&&r.tipo==='esquema',r);}
 // ---- outros arquivos
 r=await av({nome:'nada.txt',dados:enc('ola')});T('arquivo desconhecido bloqueado',r.estado==='bloqueado');r=await av({nome:'v.wav',dados:new Uint8Array(0)});T('arquivo vazio bloqueado',r.estado==='bloqueado');
 // ---- biblioteca, quarentena, duplicado, confirmacao e falha no meio (tela com janelas de mentira)
 const DB=new Map(),db={le:async k=>DB.get(k),poe:async(k,v)=>{DB.set(k,v);},chaves:async()=>[...DB.keys()],tira:async k=>{DB.delete(k);}};
 let J=[],marca=false,botao=-1;const dlg=o=>{J.push(o);const b=o.buttons||[['Fechar',null]],[,v]=b[botao<0?b.length-1:botao];const body={querySelector:s=>s==='#pt-ok'?{checked:marca}:null};const x=o.collect&&v?o.collect(body,v):v;return Promise.resolve(x===false?null:x);};   // collect recusou: a janela fica, e a pessoa cancela
 const CP='x-copia-antigo',ER='x-cabo-solto',RC='x-grave-de-novo';const toast=[];const PT=P.tela({dlg,esc:s=>String(s),toast:t=>toast.push(t),modelo:'lt',db});
 let RR=await PT.passa({nome:'mudo.wav',dados:irMudo},{},{onde:'IR 3',substitui:'Velho'});T('bloqueado: nao grava e mostra so Fechar',RR===null&&J[0].buttons.length===1&&/id="pt-nada"/.test(J[0].html)&&/IR 3/.test(J[0].html));
 const qq=await PT.biblioteca.quarentena();T('bloqueado fica em quarentena com os bytes e o motivo',qq.length===1&&qq[0].quarentena&&qq[0].quarentena.dados.length===irMudo.length&&qq[0].bloqueios.length>0);
 J=[];RR=await PT.passa({nome:'longo.wav',dados:irLongo},{},{onde:'IR 4'});T('aviso sem marcar: nao grava',RR===null&&J.length===1&&/id="pt-ok"/.test(J[0].html)&&toast.length===1,J.length);
 J=[];marca=true;RR=await PT.passa({nome:'longo.wav',dados:irLongo},{},{onde:'IR 4'});T('aviso marcado: grava, e o arquivo repetido e reconhecido',RR&&RR.estado==='aviso'&&RR.repetido&&RR.repetido.estado==='aviso'&&/id="pt-rep"/.test(J[0].html),RR&&RR.repetido);
 J=[];marca=false;RR=await PT.passa({nome:'cab.wav',dados:irBom},{},{onde:'IR 5',substitui:'Antigo',copia:CP});T('aprovado: relatorio com slot, o que sai e a copia antes de gravar',RR&&J.length===1&&/IR 5/.test(J[0].html)&&/Antigo/.test(J[0].html)&&J[0].html.includes(CP)&&J[0].buttons[1][0]==='Gravar');
 const g=await PT.grava(RR,async()=>({ok:true}));T('grava devolve o que a gravacao devolveu',g.ok===true);
 J=[];botao=0;await PT.depois(RR,true,{onde:'IR 5',conferido:true,desfaz:async()=>{}});T('depois de gravar: oferece desfazer',J.length===1&&J[0].buttons.some(b=>b[0]==='Desfazer'));
 J=[];await PT.grava(RR,async()=>{throw Object.assign(Error(ER),{code:'gone'});}).catch(()=>0);await PT.depois(RR,false,{onde:'IR 5',recupera:RC});
 T('parou no meio: avisa que o slot pode ter ficado incompleto e diz como voltar',J.length===1&&J[0].html.includes(ER)&&/id="pt-meio"/.test(J[0].html)&&J[0].html.includes(RC));
 J=[];await PT.grava(RR,async()=>{throw Object.assign(Error('em uso'),{code:'inuse'});}).catch(()=>0);await PT.depois(RR,false,{nada:true});T('recusado antes de gravar: sem alarme de slot incompleto',J.length===0);
 const salvo=await PT.biblioteca.le(RR.sha256);T('relatorio guardado com medidas, gravacoes e versao',salvo&&salvo.gravacoes.length===3&&salvo.gravacoes[0].ok&&salvo.gravacoes[0].conferido&&!salvo.gravacoes[1].ok&&num(salvo.medidas.nivel.volumeVsBypassDb)&&salvo.versao===P.VERSAO&&salvo.decisao==='gravar',salvo&&salvo.gravacoes);
 J=[];botao=-1;const L=await PT.lote([{nome:'a',preset:branco(),onde:'01-A'},{nome:'b',preset:z,onde:'01-B'}],{cat});T('lote: um relatorio so, o bloqueado fica de fora',J.length===1&&L[0]&&L[1]===null,L.map(x=>x&&x.estado));
 // ---- nenhum caminho de gravacao passa por fora do portao (os dois programas)
 for(const d of ['src','gp200/src']){const a=fs.readFileSync(path.join(R,d,'app.js'),'utf8'),h=fs.readFileSync(path.join(R,d,'index.html'),'utf8');
  T(d+': carrega o portao (e o criar.js) antes do app',/criar\.js"><\/script>[\s\S]*portao\.js"><\/script>[\s\S]*app\.js/.test(h)&&/pacote\.js"><\/script><script src="\/portao\.js"/.test(h));
  for(const c of ['irUpload(','namUpload(','snapUpload(','namWrite(i,rec,','fxInstall(']){const n=a.split(c).length-1;if(!n)continue;const g=a.split('PT.grava(R,()=>'+(c==='fxInstall('?'ped.':c==='namWrite(i,rec,'?'ped.':'L().')+c).length-1;T(d+': '+c+' so dentro do portao',n===g,{n,g});}
  T(d+': cada put passa pelo portao antes',(a.match(/async put\(i,f,nm0,meta\)/g)||[]).length===3&&(a.match(/PT\.passa\(\{nome:f\.name,dados:(u|blob),tipo:'(ir|nam|snap)'/g)||[]).length===3);
  const sv=(a.match(/ped\.save\(/g)||[]).length, svOk=(a.match(/PT\.grava\(R,\(\)=>ped\.save\(/g)||[]).length;T(d+': presets de fora (arquivo, IA, copia) passam pelo portao',svOk===2&&sv-svOk===2,{sv,svOk});   // os 2 de fora do portao: Salvar (o que a pessoa editou na tela) e Desfazer gravacao
  T(d+': efeito proprio passa pelo portao',/async function fxGrava\(k,b,o\)\{ o=o\|\|\{\}; const R=await PT\.passa\(/.test(a)&&/grava:fxGrava/.test(a));
  T(d+': preset completo passa pelo portao',/portao:async\(p,pc,nome\)=>/.test(a));
  T(d+': lista mostra os relatorios',/PT\.lista\(\)/.test(a));}
 const pac=fs.readFileSync(R+'/src/engine/pacote.js','utf8');T('preset completo: portao antes do primeiro arquivo e fim depois do save',pac.indexOf('x.portao(p,v.pc,f.name)')<pac.indexOf('let feitos=0')&&/if\(fim\) await fim\(false\); throw e;/.test(pac));
 for(const f of ['efeitotela.js']) for(const d of ['src','gp200/src']) T(d+' '+f+': manda a receita e o lugar',/x\.grava\(k,r\?E\.montar\(r,\(lv\|\|\{\}\)\.cabe\):bytes,\{receita:r\|\|null,esquema:esq\|\|null,onde:/.test(fs.readFileSync(path.join(R,d,'engine',f),'utf8')));
 T('criar/importar manda autor e licenca',/KD\.put\(s,arq,undefined,\{criadoPor:'importado',fonte:i\.fonte/.test(fs.readFileSync(R+'/src/engine/criartela.js','utf8')));
 for(const f of ['portao.js','criar.js','pacote.js','efeito.js']) T('gp200 tem a mesma copia de '+f,fs.readFileSync(R+'/src/engine/'+f,'utf8')===fs.readFileSync(R+'/gp200/src/engine/'+f,'utf8'));
 const b=fs.readFileSync(R+'/build.ps1','utf8');T('o programa do Windows leva o portao, e o da GP-200 o criar.js',/'engine\\portao\.js'/.test(b)&&/'gp200\\src' \(\$base\+@\('engine\\criar\.js'/.test(b));
 console.log('portao: passou '+ok+', falhou '+bad.length);process.exit(bad.length?1:0);
})().catch(e=>{console.log(e.stack);process.exit(2);});
