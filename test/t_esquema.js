// Pedal pela foto do esquematico (Tarefa B): leitura (IA simulada, sem internet), conferencia, familias, geracao no motor de pedais, portao de qualidade,
// mesmos bytes para o mesmo projeto, projeto exportado e aberto de novo, e as 4 listas conferidas a mao (test/esquemas). Nao guarda fotos nem esquemas de terceiros.
// uso: node test/t_esquema.js   (VERBOSE=1 mostra as medidas)
const fs=require('fs'),path=require('path'),crypto=require('crypto'),R=path.join(__dirname,'..');
const S=require('../src/engine/esquema.js'),K=require('../src/engine/circuito.js'),E=require('../src/engine/efeito.js'),P=require('../src/engine/portao.js'),V=require('../src/engine/vfx.js'),IN=require('../src/engine/instala.js'),VOL=require('../src/engine/volume.js');
let ok=0,ruim=0; const T=(n,c,x)=>{ if(c) ok++; else { ruim++; console.log('FALHA',n,x===undefined?'':JSON.stringify(x).slice(0,400)); } };
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'), fix=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'esquemas',n+'.json'),'utf8')), copia=o=>JSON.parse(JSON.stringify(o));
const CASOS=[['od_diodos','od_suave',['Overdrive','Tone','Level']],['dist_diodos','dist_dura',['Distortion','Filter','Volume']],['fuzz_opamp','fuzz_op',['Sustain','Tone','Volume']],['drive_2npn','npn2',['Level','Drive']]];
const log=(...a)=>{ if(process.env.VERBOSE) console.log(...a); }, rel={};
/** Resposta da IA do Google, simulada: o mesmo formato do generateContent. */
const resposta=(j,st)=>async()=>({ok:!st||st<300,status:st||200,json:async()=>st&&st>=300?{error:{message:st===401?'API key not valid':'x'}}:{candidates:[{content:{parts:[{text:JSON.stringify(j)}]}}]}});
/** Uma leitura com erros tipicos de foto: refs trocados, um valor lido errado, uma peca que faltou, um pino no lugar errado, certeza baixa onde estava apagado. Sempre os mesmos. */
function leituraRuim(net,n){ const L=copia(net.componentes).map(c=>Object.assign(c,{conf:.95}));
  const v=L.find(c=>c.tipo==='R'&&c.valor), w=L.filter(c=>c.tipo==='C')[1], d=L.find(c=>c.tipo==='R'&&c!==v&&!c.nos.includes('IN')), p=L.find(c=>c.tipo==='P');
  v.valor=v.valor==='1k'?'7k':'1k'; v.conf=.55;                 // valor lido errado (e a IA diz que esta em duvida)
  w.nos=[w.nos[0],'X'+n]; w.conf=.6;                          // pino ligado num no que nao existe
  L.splice(L.indexOf(d),1);                                   // peca que ficou fora da foto
  p.curva=''; p.funcao=''; p.conf=.7;                          // potenciometro sem curva
  L.forEach((c,i)=>{ c.ref=c.ref.replace(/^RV/,'P'); });      // nomes do jeito que a IA escreveu
  return {legibilidade:.82,nome:'pedal',alimentacao:9,observacoes:'part of the image is blurry',componentes:L}; }
(async()=>{
 // ---- valores e potenciometros
 const vl=[['4k4',4400],['2u2',2.2e-6],['47p',47e-12],['100n',1e-7],['1M',1e6],['0R5',.5],['4,7k',4700],['220',220],['680uH',680e-6],['1meg',1e6]];
 for(const [a,b] of vl) T('valor '+a,Math.abs(K.valor(a)/b-1)<1e-9,K.valor(a)); T('valor ruim',K.valor('abc')===null&&K.valor('')===null);
 for(const [a,v,c] of [['500K-log (A500K)',5e5,'A'],['100K-A',1e5,'A'],['B10k',1e4,'B'],['20K-tone (G20K)',2e4,'G'],['A500k',5e5,'A']]){ const p=K.pote(a); T('pote '+a,p.v===v&&p.curva===c,p); }
 T('texto 4k7',K.texto(4700,'R')==='4k7'&&K.texto(2.2e-6)==='2u2'&&K.texto(47e-12)==='47p',[K.texto(4700,'R'),K.texto(2.2e-6),K.texto(47e-12)]);
 T('curva A meio 10%',Math.abs(K.curva('A',.5)-.1)<1e-12&&K.curva('B',.3)===.3);
 // ---- as 4 listas conferidas: sem erro, sem duvida, familia certa
 const G={}, B={};
 for(const [n,fam,kn] of CASOS){ const net=fix(n), cf=S.confere(net); T(n+' lista ok',cf.ok,{e:cf.erros.map(x=>x.m),d:cf.duvidas.map(x=>x.m)}); const fm=S.familia(net); T(n+' familia',fm.id===fam&&fm.comprovado,[fm.id,fm.naoRec]);
   const t0=Date.now(), g=await S.gera(net), ms=Date.now()-t0; G[n]=g; T(n+' gera em menos de 30 s',ms<30000,ms);
   T(n+' motor pedal',g.receita.motor==='pedal'&&g.familia===fam,g.familia); const pots=K.normaliza(net).componentes.filter(c=>c.tipo==='P').map(c=>c.nome); T(n+' knobs do circuito',pots.length===kn.length&&JSON.stringify(g.receita.knobs.map(k=>k.nome))===JSON.stringify(pots),[g.receita.knobs.map(k=>k.nome),pots]);
   T(n+' knobs 0 a 10',g.receita.knobs.every(k=>k.min===0&&k.max===10&&k.valor>=0&&k.valor<=10));
   T(n+' relatorio',g.relatorio.fiel.length>=2&&g.relatorio.aproximado.length>=2&&g.relatorio.simplificado.length>=3,g.relatorio);
   T(n+' erro pequeno sinal',g.medidas.pequenoSinal.rms<=8&&g.knobs.every(k=>!k.usado||k.piorDb25<=10),[g.medidas.pequenoSinal,g.knobs.map(k=>k.piorDb25)]);
   const b=E.montar(g.receita), f=E.ler(b); B[n]=b; T(n+' fxlab valido',f.knobs.length===g.receita.knobs.length&&E.motorDe(b).motor==='pedal');
   for(const mod of ['lt','gp200']){ const cabe=V.ALVO[mod==='lt'?'gp200lt':'gp200'].cabe, bb=E.montar(g.receita,cabe), fb=E.ler(bb), lug=(mod==='lt'?IN.LT:IN).lugares('pedal',fb.ocupa); T(n+' cabe '+mod,fb.ocupa<=cabe&&lug.length>0&&bb.length<=IN.MAX,[fb.ocupa,cabe,lug.length]); }
   // portao: com a lista e a receita, nos dois modelos
   for(const mod of ['lt','gp200']){ const Rp=await P.avalia({nome:g.receita.nome,dados:E.montar(g.receita,V.ALVO[mod==='lt'?'gp200lt':'gp200'].cabe),esquema:S.paraPortao(net,g,1),origem:{criadoPor:'programa'}},{modelo:mod});
     T(n+' portao '+mod,Rp.estado!=='bloqueado'&&Rp.tipo==='esquema'&&Rp.alvo.nome===(mod==='lt'?'GP-200LT':'GP-200'),{e:Rp.estado,b:Rp.bloqueios,a:Rp.avisos});
     if(mod==='lt'){ const M=Rp.medidas; rel[n]={estado:Rp.estado,avisos:Rp.avisos.map(a=>a.k),picoDb:M.estabilidade.picoDb,volumeVsBypassDb:M.nivel.volumeVsBypassDb,folgaDb:M.nivel.folgaDb,cortaEmDb:M.corte.inicioDb,aliasingDb:M.aliasing&&M.aliasing.nivelDb,
       resposta:M.resposta.knobs.map(k=>k.nome+' '+k.pos.map(p=>p.db.join('/')).join(' | ')),codigoBytes:M.custo.codigoBytes,cabeBytes:M.custo.cabeBytes,estadoBytes:M.custo.estadoBytes,memoriaBytes:M.custo.memoriaBytes,pequenoSinal:g.medidas.pequenoSinal,corte:g.medidas.corte,knobs:g.knobs.map(k=>k.nome+' '+k.piorDb+'/'+k.piorDb25)};
       T(n+' estavel',M.estabilidade.naoFinitos===0&&!M.estabilidade.oscila&&M.estabilidade.picoDb<0,M.estabilidade); T(n+' volume igual ao desligado',Math.abs(M.nivel.volumeVsBypassDb)<=6,M.nivel); T(n+' aliasing baixo',M.aliasing&&M.aliasing.nivelDb<=-40,M.aliasing);
       T(n+' distorce',M.corte.inicioDb!==null&&M.corte.inicioDb<=-12,M.corte); } } }
 // ---- o motor em formula (usado no ajuste) bate com o motor de verdade (o mesmo codigo da pedaleira, no computador)
 { const r=G.od_diodos.receita, aj=Object.assign({},r.ajustes); r.knobs.forEach(k=>{ for(const [c,a,b] of k.liga) aj[c]=a+(b-a)*k.valor/10; });
   for(const i of [6,12,20]){ const f=S.F[i], N=44100, x=new Float32Array(2*N), a=.001; for(let j=0;j<N;j++) x[2*j]=x[2*j+1]=a*Math.sin(2*Math.PI*f*j/44100); const y=await E.tocar(r,x); let re=0,im=0; for(let j=N/2;j<N;j++){ re+=y[2*j]*Math.cos(2*Math.PI*f*j/44100); im+=y[2*j]*Math.sin(2*Math.PI*f*j/44100); }
     const med=20*Math.log10(2*Math.hypot(re,im)/(N/2)/a), conta=K.MAT.db(Math.hypot(...S.motor(aj,i))); T('formula x motor '+Math.round(f)+' Hz',Math.abs(med-conta)<1,[med,conta]); } }
 // ---- mesmo projeto, mesmos bytes (e o projeto exportado abre igual)
 for(const [n] of CASOS){ const g2=await S.gera(fix(n)); T(n+' mesmos bytes',sha(E.montar(g2.receita))===sha(B[n]),[sha(E.montar(g2.receita)).slice(0,12),sha(B[n]).slice(0,12)]); }
 { const p=S.projeto({nome:'x',bloco:'drive',foto:{nome:'f.png',mime:'image/png',b64:'iVBORw0KGgo='},leitura:null,net:fix('dist_diodos'),gerado:G.dist_diodos}), t=S.exporta(p), j=S.importa(t), g=await S.gera(j.net);
   T('projeto abre igual',sha(E.montar(g.receita))===sha(B.dist_diodos)&&j.foto.mime==='image/png'&&j.relatorio.familia==='dist_dura'&&j.receita.motor==='pedal');
   let e=null; try{ S.importa('{"formato":"x"}'); }catch(x){ e=x; } T('projeto falso recusado',!!e); }
 // ---- leitura pela IA (resposta simulada): acerto contra a lista conferida, e o que fica duvidoso
 const acerto={};
 for(const [n] of CASOS){ const ref=fix(n);
   const L1=await S.ler({chave:'k'.repeat(39),mime:'image/png',b64:'AAAA',buscar:resposta(Object.assign({legibilidade:.97,nome:'x',alimentacao:9},{componentes:copia(ref.componentes).map(c=>Object.assign(c,{conf:.95}))}))}), c1=S.compara(L1.net,ref);
   T(n+' leitura perfeita 100%',c1.pecas===100&&c1.valores===100&&c1.ligacoes===100,c1);
   const L2=await S.ler({chave:'k'.repeat(39),mime:'image/jpeg',b64:'AAAA',buscar:resposta(leituraRuim(ref,n))}), c2=S.compara(L2.net,ref); acerto[n]=c2;
   T(n+' leitura com erros medida',c2.pecas<100&&c2.valores<100&&c2.ligacoes<100&&c2.faltam.length>=1,c2);
   const cf=S.confere(L2.net); T(n+' leitura com erros bloqueia',cf.erros.some(e=>e.k==='solto')&&cf.duvidas.some(e=>e.k==='conf'),{e:cf.erros.map(x=>x.k),d:cf.duvidas.map(x=>x.k)});
   let e=null; try{ await S.gera(L2.net); }catch(x){ e=x; } T(n+' duvidosa nunca vira pedal',e&&(e.code==='erros'||e.code==='duvidas'),e&&e.code); }
 { let e=null; try{ await S.ler({chave:'',mime:'image/png',b64:'A'}); }catch(x){ e=x; } T('sem chave',e&&e.code==='chave');
   e=null; try{ await S.ler({chave:'k'.repeat(39),mime:'text/plain',b64:'A'}); }catch(x){ e=x; } T('formato recusado',e&&e.code==='formato');
   e=null; try{ await S.ler({chave:'k'.repeat(39),mime:'application/pdf',b64:'A',buscar:resposta({},401)}); }catch(x){ e=x; } T('chave recusada',e&&e.code==='chave',e&&e.code);
   const L=await S.ler({chave:'k'.repeat(39),mime:'application/pdf',b64:'A',buscar:resposta({legibilidade:.3,componentes:[]})}); T('foto ilegivel',L.legibilidade<.6&&L.net.componentes.length===0);
   let corpo=null; await S.ler({chave:'k'.repeat(39),mime:'image/png',b64:'QUJD',buscar:async(u,o)=>{ corpo={u,o}; return resposta({legibilidade:1,componentes:[]})(); }});
   T('so para o Google, com a chave da pessoa',/^https:\/\/generativelanguage\.googleapis\.com\//.test(corpo.u)&&corpo.o.headers['x-goog-api-key']==='k'.repeat(39)&&JSON.parse(corpo.o.body).contents[0].parts[0].inline_data.data==='QUJD'); }
 // ---- conferencia: o que falta diz exatamente o que corrigir
 { const net=fix('od_diodos'); net.componentes=net.componentes.filter(c=>c.ref!=='R7'); const cf=S.confere(net); T('peca que falta: onde',cf.erros.some(e=>e.k==='caminho'&&/O1/.test(e.m)&&/T1|N2|O2/.test(e.m)),cf.erros.map(e=>e.m));
   const n1=fix('od_diodos'); n1.componentes=n1.componentes.filter(c=>c.ref!=='R8'); T('ligacao sem destino',S.confere(n1).erros.some(e=>e.k==='solto'&&/Z2/.test(e.m)&&/C6/.test(e.c)),S.confere(n1).erros.map(e=>e.m));
   const n2=fix('od_diodos'); n2.componentes.find(c=>c.ref==='R4').valor=''; const c2=S.confere(n2); T('valor que falta',c2.erros.some(e=>e.k==='valor'&&e.ref==='R4'));
   const n3=fix('od_diodos'); n3.componentes=n3.componentes.filter(c=>!c.nos.includes('OUT')); T('sem saida',S.confere(n3).erros.some(e=>e.k==='saida'));
   const n4=fix('od_diodos'); n4.componentes.find(c=>c.ref==='R4').conf=.4; T('duvida',S.confere(n4).duvidas.some(e=>e.k==='conf'&&e.ref==='R4')); n4.componentes.find(c=>c.ref==='R4').conferido=true; T('duvida conferida',S.confere(n4).ok); }
 // ---- portao: foto ilegivel ou sem receita fica bloqueado
 { const p=S.paraPortao(fix('od_diodos'),G.od_diodos,.4), R1=await P.avalia({nome:'x',esquema:p},{modelo:'lt',testar:false}); T('portao foto ilegivel',R1.estado==='bloqueado'&&R1.bloqueios.some(b=>b.k==='esquema-ilegivel'));
   const p2=Object.assign({},S.paraPortao(fix('od_diodos'),G.od_diodos,1)); delete p2.receita; const R2=await P.avalia({nome:'x',esquema:p2},{modelo:'lt',testar:false}); T('portao sem receita',R2.estado==='bloqueado'&&R2.bloqueios.some(b=>b.k==='esquema-sem-receita'));
   const p3=S.paraPortao(fix('od_diodos'),G.od_diodos,1); T('portao ligacoes',p3.ligacoes.length>20&&p3.componentes.every(c=>c.valor)); }
 // ---- circuito nao comprovado: diz, e so gera a aproximacao se a pessoa pedir
 { const net={alimentacao:9,componentes:[{ref:'C1',tipo:'C',valor:'100n',nos:['IN','A']},{ref:'U1',tipo:'U',modelo:'PT2399',nos:['A','B','C'],conferido:true},{ref:'R1',tipo:'R',valor:'10k',nos:['B','C']},{ref:'R2',tipo:'R',valor:'10k',nos:['A','VB']},{ref:'C2',tipo:'C',valor:'1u',nos:['C','D']},{ref:'P1',tipo:'P',valor:'B50k',funcao:'level',nome:'Level',curva:'B',nos:['GND','OUT','D']}]};
   const fm=S.familia(net); T('pt2399 nao comprovado',fm.id==='desconhecida'&&!fm.comprovado&&fm.naoRec.some(t=>/PT2399/.test(t)),fm.naoRec);
   let e=null; try{ await S.gera(net); }catch(x){ e=x; } T('pede escolha',e&&e.code==='naoComprovado'&&e.familia.naoRec.length>0);
   const g=await S.gera(net,{aproximar:true}); T('aproximacao declarada',!g.comprovado&&g.familia==='desconhecida'&&g.relatorio.aproximado.length>=2&&g.relatorio.simplificado.some(t=>t.includes('PT2399'))&&g.receita.ajustes.forma1===0&&g.receita.ajustes.forma2===0,g.relatorio); }
 // ---- a tela de conferencia monta sem erro e marca o duvidoso
 { global.window={ESQUEMA:S,CIRCUITO:K,EFEITO:E,VOLUME:VOL}; new Function('window',fs.readFileSync(R+'/src/engine/esquematela.js','utf8'))(global.window); const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
   const W=window.ESQUEMATELA({dlg:async()=>null,esc,toast:()=>{},ls:{get:(k,d)=>d,set(){}},pick:async()=>[],saveFile(){},modelo:'gp200',ia:{cfg:()=>'',ligaCfg(){}},db:null,instala:async()=>{},desfaz:''});
   const net=fix('dist_diodos'); net.componentes.find(c=>c.ref==='R4').conf=.5; W.M.net=net; const h=W.passoConferir(); T('tela conferir',/<tr class="warn">/.test(h)&&/id="esg" class="pri" disabled/.test(h)&&(h.match(/<tr/g)||[]).length===net.componentes.length+1);
   W.muda(net.componentes.findIndex(c=>c.ref==='R4'),'conferido',true); T('tela libera',/id="esg" class="pri">/.test(W.passoConferir())); }
 // ---- os dois programas: arquivos iguais e nas listas de montagem
 for(const f of ['circuito.js','esquema.js','esquematela.js','provedores.js']) T('igual nos dois '+f,fs.readFileSync(R+'/src/engine/'+f,'utf8')===fs.readFileSync(R+'/gp200/src/engine/'+f,'utf8'));
 const ps=fs.readFileSync(R+'/build.ps1','utf8'); for(const f of ['circuito.js','esquema.js','esquematela.js']){ T('build.ps1 '+f,ps.includes("'engine\\"+f+"'")); for(const d of ['src','gp200/src']) T(d+' index '+f,fs.readFileSync(R+'/'+d+'/index.html','utf8').includes('<script src="/'+f+'">')); }
 for(const n of Object.keys(acerto)) console.log('acerto '+n+': pecas '+acerto[n].pecas+'%, valores '+acerto[n].valores+'%, ligacoes '+acerto[n].ligacoes+'% (de '+acerto[n].total+')');
 for(const n of Object.keys(rel)) log(n,JSON.stringify(rel[n]));
 console.log('esquema: passou '+ok+', falhou '+ruim); process.exit(ruim?1:0); })().catch(e=>{ console.log('FALHA',e.stack); process.exit(1); });
