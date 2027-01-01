// Criar/Importar: leitura de arquivos pelo conteudo, TONE3000 (com um servidor de mentira) e conferencia antes de gravar. uso: node t_criar.js
const K=require('../common/engine/criar.js'),PAC=require('../common/engine/pacote.js'),E=require('../common/engine/efeito.js'),{webcrypto}=require('crypto');
let ok=0,bad=0;const t=(n,c,x)=>{if(c)ok++;else{bad++;console.log('FALHA',n,x===undefined?'':JSON.stringify(x).slice(0,300));}};
const J=o=>new TextEncoder().encode(JSON.stringify(o));
const wav=(rate,frames,ch=1,bits=24)=>{const al=ch*bits/8,b=Buffer.alloc(44+frames*al);b.write('RIFF',0);b.writeUInt32LE(36+frames*al,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(ch,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*al,28);b.writeUInt16LE(al,32);b.writeUInt16LE(bits,34);b.write('data',36);b.writeUInt32LE(frames*al,40);b[44]=1;return new Uint8Array(b);};
const lite={architecture:'WaveNet',config:{},weights:new Array(1871).fill(0.01),sample_rate:48000,metadata:{gear_make:'Fender',gear_model:'Twin',gear_type:'amp',modeled_by:'Ana',loudness:-18.25}};
(async()=>{
 // blocos: todos os tipos pedidos, cada um com rota e familia
 const ids=K.BLOCOS.map(b=>b.id);for(const id of ['amp','cab','dist','drive','fuzz','boost','comp','eq','gate','wah','mod','delay','reverb','pitch','synth','vol','combo'])t('bloco '+id,ids.includes(id));
 t('todo bloco tem rota e familia',K.BLOCOS.every(b=>b.rotas.length&&b.f.length&&b.f.every(f=>f>=0&&f<=11)));
 t('bloco com NAM tem filtro do TONE3000',K.BLOCOS.filter(b=>b.rotas.includes('nam')).every(b=>b.gears&&b.formato==='nam'));
 // NAM
 let r=await K.identifica('twin.nam',J(lite));t('nam lite',r.tipo==='nam'&&r.destino==='nam'&&r.nam.lite&&r.blocos[0]==='amp',r);t('nam resumo',/Fender Twin/.test(r.resumo)&&/Ana/.test(r.resumo)&&/-18[,.][23]/.test(r.resumo),r.resumo);
 r=await K.identifica('x.json',J({...lite,metadata:{gear_type:'amp_cab'}}));t('nam com caixa avisa',r.destino==='nam'&&r.avisos.length===1&&/CAB/.test(r.avisos[0]),r);
 r=await K.identifica('x.nam',J({...lite,metadata:{gear_type:'pedal'}}));t('nam de pedal sugere drive',r.blocos[0]==='drive',r.blocos);
 r=await K.identifica('x.nam',J({...lite,weights:new Array(13000).fill(0)}));t('nam standard recusado',r.tipo==='nam'&&!r.destino&&/A2 Lite/.test(r.erro),r);
 r=await K.identifica('x.nam',J({...lite,sample_rate:44100}));t('nam 44.1 recusado',/48 kHz/.test(r.erro||''),r);
 r=await K.identifica('x.nam',J({architecture:'SlimmableContainer',config:{submodels:[{model:{...lite}},{model:{architecture:'WaveNet',weights:[1,2]}}]}}));t('nam A2 com lite dentro',r.destino==='nam',r);
 // WAV
 r=await K.identifica('cab.wav',wav(48000,1000,2));t('ir curto',r.tipo==='ir'&&r.destino==='ir'&&r.avisos.length===2&&r.avisos.some(a=>/44[,.]1/.test(a)),r);
 r=await K.identifica('cab.wav',wav(44100,4410));t('ir longo avisa 23 ms',r.destino==='ir'&&r.avisos.some(a=>/23 ms/.test(a)),r);
 r=await K.identifica('musica.wav',wav(44100,44100*5));t('audio longo nao vai direto',r.tipo==='audio'&&!r.destino,r);
 r=await K.identifica('sem extensao',wav(44100,500));t('pelo conteudo, nao pela extensao',r.tipo==='ir',r);
 // .prst, .fxlab, .vfx
 const pr=new Uint8Array(1224);pr.set([84,83,82,80]);r=await K.identifica('a.prst',pr);t('prst',r.destino==='prst',r);
 const fx=E.montar(E.conferir(E.PRONTOS[0]));r=await K.identifica('a.bin',fx);t('fxlab',r.destino==='efeito',r);
 r=await K.identifica('a.vfx',J({format:'vfx',version:1,builds:[]}));t('vfx',r.destino==='efeito',r);
 // Helix e AIDA-X: le e explica
 const hlx={data:{meta:{name:'Lead'},tone:{dsp0:{block0:{'@model':'HD2_DistScream808'},block1:{'@model':'HD2_AmpUSDeluxeNrm'}},dsp1:{},snapshot0:{},snapshot1:{}}},meta:{},version:6};
 r=await K.identifica('lead.hlx',J(hlx));t('hlx',r.tipo==='hlx'&&r.hlx.blocos.length===2&&r.hlx.snaps===2&&/Lead/.test(r.resumo),r);
 r=await K.identifica('m.aidax',J({model_data:{model:'SimpleRNN',hidden_size:16,sample_rate:48000},state_dict:{}}));t('aidax',r.tipo==='aidax'&&!r.destino&&/SimpleRNN/.test(r.resumo),r);
 r=await K.identifica('x.json',J({a:1}));t('json estranho',r.tipo==='json'&&r.erro,r);r=await K.identifica('x.exe',new Uint8Array([77,90,1,2,3]));t('desconhecido',r.erro&&/exe/.test(r.erro),r);
 r=await K.identifica('v',new Uint8Array(0));t('vazio',r.erro,r);
 // ZIP: lista e separa o que serve
 const z=PAC.zip([['cabs/v30.wav',wav(44100,800)],['leia.txt',new TextEncoder().encode('oi')],['amps/twin.nam',J(lite)]]);r=await K.identifica('pack.zip',z,{unzip:PAC.unzip});
 t('zip lista',r.tipo==='zip'&&r.itens.length===3&&r.itens.filter(i=>i.destino).length===2&&/: 2\./.test(r.resumo)&&/: 1\./.test(r.resumo),r.resumo);
 const pz=PAC.monta({aparelho:'lt',nome:'X',prst:pr,arquivos:[],proprios:[],cenas:null});r=await K.identifica('p.zip',pz,{unzip:PAC.unzip});t('preset completo',r.destino==='pacote',r);
 // o importador do programa decide: o que ele recusa nao fica pronto, e um A2 com a Lite dentro entra
 r=await K.identifica('x.nam',J(lite),{namPick:()=>{throw Error('recusado');}});t('importador recusa',r.destino===null&&r.erro==='recusado',r);
 r=await K.identifica('a2.nam',J({...lite,weights:[1,2,3]}),{namPick:()=>({})});t('importador aceita A2 com Lite dentro',r.destino==='nam',r);
 // conferencia
 const nam=await K.identifica('twin.nam',J(lite)),S={nam:['A','',...new Array(30).fill('X')],ir:new Array(20).fill('')};
 let c=K.confere(nam,{bloco:'amp',slots:S});t('nam vai para o primeiro livre',c.ok&&c.kind==='nam'&&c.slot===1&&!c.substitui&&c.onde==='NAM 2',c);
 c=K.confere(nam,{bloco:'amp',slots:S,slot:0});t('substituir mostra o nome',c.substitui==='A',c);
 c=K.confere(nam,{bloco:'amp',slots:{nam:new Array(32).fill('X')}});t('cheio pede escolha',c.slot===null&&c.avisos.some(a=>/\b32\b/.test(a)),c);
 c=K.confere(nam,{bloco:'reverb',slots:S});t('nam em reverb avisa',c.avisos.some(a=>a.includes(K.bloco('reverb').nome)),c);c=K.confere(nam,{bloco:'amp',slots:S,namNoPreset:true});t('1 NAM por preset',c.avisos.some(a=>/1 NAM/.test(a)),c);
 const ir=await K.identifica('c.wav',wav(44100,800));c=K.confere(ir,{bloco:'cab',slots:S});t('ir no slot 1',c.kind==='ir'&&c.slot===0,c);c=K.confere(ir,{bloco:'delay',slots:S});t('ir fora da caixa avisa',c.avisos.some(a=>/CAB/.test(a)),c);
 c=K.confere(await K.identifica('m.aidax',J({model_data:{},state_dict:{}})),{});t('aidax nao grava',!c.ok,c);c=K.confere({...nam,erro:'x'},{});t('erro passa',!c.ok&&c.erro==='x');
 c=K.confere({destino:'efeito',alvo:'gp200',avisos:[]},{modelo:'lt'});t('efeito da outra pedaleira recusado',!c.ok&&!!c.erro&&c.erro!==K.confere({destino:'efeito',alvo:'lt',avisos:[]},{modelo:'lt'}).erro,c);
 // TONE3000
 const T=K.T3K;t('link do tom',T.linkTom('https://www.tone3000.com/tones/fender-twin-reverb-4821')==='4821'&&T.linkTom('https://tone3000.com/tones/123')==='123');
 t('link de outro site nao serve',T.linkTom('https://evil.com/tones/123')===null&&T.linkTom('http://www.tone3000.com/tones/1')===null&&T.linkTom('https://www.tone3000.com.evil.com/tones/1')===null&&T.linkTom('lixo')===null);
 const pk=await T.pkce(webcrypto);t('pkce',pk.verifier.length===43&&pk.challenge.length===43&&!/[+/=]/.test(pk.challenge+pk.verifier));
 const h=require('crypto').createHash('sha256').update(pk.verifier).digest('base64url');t('pkce S256 confere',h===pk.challenge);
 let u=T.autoriza({chave:'t3k_pub_abc',volta:'http://127.0.0.1:5000/t3k/volta',challenge:pk.challenge,state:pk.state,prompt:'select_tone',bl:'amp'});const q=new URL(u).searchParams;
 t('autoriza',u.indexOf('https://www.tone3000.com/api/v1/oauth/authorize?')===0&&q.get('client_id')==='t3k_pub_abc'&&q.get('code_challenge_method')==='S256'&&q.get('response_type')==='code'&&q.get('gears')==='amp_amp-cab'&&q.get('architecture')==='2'&&q.get('prompt')==='select_tone',u);
 t('sem chave recusa',(()=>{try{T.autoriza({chave:'',volta:'x',challenge:'a',state:'b'});return false;}catch(e){return /TONE3000/.test(e.message);}})());t('chave secreta recusada',(()=>{try{T.autoriza({chave:'t3k_cs_x',volta:'x',challenge:'a',state:'b'});return false;}catch(e){return true;}})());
 t('busca no site',T.buscaSite('twin','cab')==='https://www.tone3000.com/search?query=twin&gears=cab&format=ir');
 const log=[];const fake=async(url,o={})=>{log.push([url,o]);const R=(st,j,bin)=>({ok:st<300,status:st,json:async()=>j,arrayBuffer:async()=>bin||new ArrayBuffer(0)});
  if(/oauth\/token$/.test(url)){const b=new URLSearchParams(o.body);return b.get('code')==='bom'||b.get('grant_type')==='refresh_token'?R(200,{access_token:'A1',refresh_token:'R1',expires_in:3600,token_type:'bearer'}):R(400,{error:'invalid_grant'});}
  if(o.headers&&o.headers.Authorization!=='Bearer A1') return R(401,{error:'unauthorized'});
  if(/tones\/search/.test(url)) return /query=lento/.test(url)?R(429,{}):R(200,{data:[{id:7,title:'Twin Clean',user:{username:'ana',display_name:'Ana'},license:'cc-by',gear:'amp',format:'nam',sizes:['lite'],url:'https://www.tone3000.com/tones/twin-clean-7',a2_models_count:2}],total:1,total_pages:1});
  if(/models\?tone_id=7/.test(url)) return R(200,{data:[{id:1,name:'Twin std',size:'standard',architecture_version:2,model_url:'https://www.tone3000.com/api/v1/models/1/download'},{id:2,name:'Twin lite',size:'lite',architecture_version:2,model_url:'https://www.tone3000.com/api/v1/models/2/download'},{id:3,name:'velho',size:'lite',architecture_version:1,model_url:'https://www.tone3000.com/x'},{id:4,name:'sem url'}]});
  if(/models\/2\/download/.test(url)) return R(200,{},J(lite).buffer);return R(404,{});};
 const tk=await T.token(fake,{chave:'t3k_pub_abc',code:'bom',verifier:pk.verifier,volta:'http://127.0.0.1:5000/t3k/volta'});t('token',tk.access==='A1'&&tk.refresh==='R1'&&tk.vence>Date.now(),tk);
 const tb=new URLSearchParams(log[0][1].body);t('token manda o verifier',tb.get('code_verifier')===pk.verifier&&tb.get('grant_type')==='authorization_code'&&log[0][1].method==='POST');
 try{await T.token(fake,{chave:'t3k_pub_abc',code:'ruim',verifier:'x',volta:'y'});t('token ruim',false);}catch(e){t('token ruim explica',e.status===400&&/invalid_grant/.test(e.message),e.message);}
 const rn=await T.token(fake,{chave:'t3k_pub_abc',refresh:'R0'});t('renova',rn.access==='A1');
 const bs=await T.busca(fake,'A1',{texto:'twin',bl:'amp'});const bu=new URL(log[log.length-1][0]).searchParams;t('busca filtra pelo bloco',bu.get('gears')==='amp_amp-cab'&&bu.get('format')==='nam'&&bu.get('architecture')==='2'&&bu.get('sizes')==='lite',[...bu]);
 t('busca devolve autor e licenca',bs.lista[0].autor==='Ana'&&/CC BY/.test(bs.lista[0].licencaTexto)&&bs.lista[0].url==='https://www.tone3000.com/tones/twin-clean-7',bs);
 try{await T.busca(fake,'A1',{texto:'lento',bl:'amp'});t('429',false);}catch(e){t('429 pede para esperar',e.status===429&&/TONE3000/.test(e.message));}
 try{await T.busca(fake,'X',{texto:'a',bl:'amp'});t('401',false);}catch(e){t('401 pede login',e.status===401&&/TONE3000/.test(e.message));}
 const ms=await T.modelos(fake,'A1',7,'nam');t('modelos: so A2 Lite serve',ms.length===3&&ms.filter(m=>m.serve).map(m=>m.id).join()==='2',ms);
 const d=await T.baixa(fake,'A1',ms.find(m=>m.serve));t('baixa',d.nome==='download'&&d.dados.length>1000);r=await K.identifica(d.nome,d.dados);t('baixado vira NAM',r.destino==='nam');
 console.log('criar: passou '+ok+', falhou '+bad);process.exit(bad?1:0);
})().catch(e=>{console.log('ERRO',e.stack);process.exit(1);});
