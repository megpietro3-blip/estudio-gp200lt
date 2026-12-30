// Conversao de presets do Helix (.hlx) para a pedaleira, nos dois catalogos, com arquivos montados aqui (nenhum preset de terceiros). uso: node test/t_helix.js
// Os textos para a pessoa mudam de idioma nas copias traduzidas: aqui so se confere codigos, numeros e nomes de modelos.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');let ok=0,bad=0;const t=(n,c,x)=>{c?ok++:(bad++,console.log('FALHA',n,x===undefined?'':JSON.stringify(x).slice(0,400)));};
const K=require('../src/engine/criar.js'),J=o=>new TextEncoder().encode(JSON.stringify(o));
const nm=s=>String(s).toLowerCase().replace(/\+/g,'plus').replace(/[^a-z0-9]/g,'');
t('os dois programas usam o mesmo conversor',fs.readFileSync(R+'/src/engine/helix.js','utf8')===fs.readFileSync(R+'/gp200/src/engine/helix.js','utf8'));
t('e o mesmo motor de timbres',fs.readFileSync(R+'/src/engine/timbre.js','utf8')===fs.readFileSync(R+'/gp200/src/engine/timbre.js','utf8'));
t('a tela carrega o conversor antes do criar.js',/helix\.js"><\/script><script src="\/criar\.js"/.test(fs.readFileSync(R+'/src/index.html','utf8')));
t('o programa do Windows leva o conversor',/engine\\helix\.js/.test(fs.readFileSync(R+'/build.ps1','utf8')));
// um .hlx do jeito que o HX Edit grava: dsp0/dsp1, blockN com @model/@enabled/@path/@position, snapshots, controller, footswitch
const B=(m,pos,o)=>Object.assign({'@model':m,'@enabled':true,'@path':0,'@position':pos,'@type':0},o||{});
const hlx=(dsp0,o)=>Object.assign({data:{device:2162689,meta:{name:'Big Lead',application:'HX Edit'},tone:Object.assign({dsp0,dsp1:{inputA:{'@model':'HD2_AppDSPFlow1Input',noiseGate:false},outputA:{'@model':'HD2_AppDSPFlowOutput'}}},o||{})},meta:{original:0},schema:'L6Preset',version:6});
const principal=()=>hlx({inputA:{'@model':'HD2_AppDSPFlow1Input',noiseGate:true,threshold:-48},split:{'@model':'HD2_AppDSPFlowSplitY','@position':0},join:{'@model':'HD2_AppDSPFlowJoin','@position':8},
  block0:B('HD2_DistScream808',0,{Drive:0.2,Tone:0.6,Level:0.8}),block1:B('HD2_AmpBritPlexiBrt',1,{'@type':1,Drive:0.7,Bass:0.4,Mid:0.6,Treble:0.55,Presence:0.5,ChVol:0.9,Master:1,Sag:0.5}),
  block2:B('HD2_Cab4x121960T75',2,{'@type':4,LowCut:80,HighCut:8000,'@cab':'cab0'}),block3:B('HD2_DelayTransistorTape',3,{'@type':7,'@enabled':false,'@trails':true,Time:0.507,Mix:0.28,Feedback:0.54,Level:0,TempoSync1:false}),
  block4:B('HD2_ReverbGlitz',4,{'@type':7,Mix:0.17,Decay:0.47,Predelay:0.01,Level:0}),cab0:{'@model':'HD2_Cab1x12CaliExt',LowCut:80}},
 {snapshot0:{'@name':'RIT','@valid':true,blocks:{dsp0:{block0:false,block1:true,block2:true,block3:false,block4:true}}},snapshot1:{'@name':'SOLO','@valid':true,blocks:{dsp0:{block0:true,block1:true,block2:true,block3:true,block4:true}}},snapshot2:{'@name':'X','@valid':false},
  controller:{dsp0:{block1:{ChVol:{'@controller':19,'@min':0,'@max':1},Drive:{'@controller':19,'@min':0,'@max':1}}}},footswitch:{dsp0:{block0:{'@fs_index':3,'@fs_enabled':false}}}});
const CODIGOS=new Set(['igual','aproximado','fora','extra']);
for(const [ap,dir,modelo] of [['lt','src','lt'],['gp','gp200/src','gp200']]){
 const H=require('../'+dir+'/engine/helix.js'),C=require('../'+dir+'/core.js'),cat=new C.Catalog(JSON.parse(fs.readFileSync(R+'/'+dir+'/catalog.json')));
 const conv=(j,o)=>H.converte(j,cat,Object.assign({modelo,C},o||{})),mod=r=>r.f===null?null:cat.model(r.f,r.i).n,de=(r,id)=>r.relatorio.find(z=>z.id===id);
 const abre=r=>C.parseData(C.fromPrst(r.prst).data),knob=(p,k,n)=>{const z=cat.dec(k,p.blocks[k].id),m=cat.model(z.f,z.i),q=m.p.find(q=>n instanceof RegExp?n.test(q.n):nm(q.n)===nm(n));return q?p.blocks[k].fl[q.s]:undefined;};
 const valido=p=>C.isPerm(p.chain)&&p.blocks.every((b,k)=>{const z=cat.dec(k,b.id);if(!z)return false;const m=cat.model(z.f,z.i);return !m||m.p.every(q=>b.fl[q.s]>=q.mn-1e-3&&b.fl[q.s]<=q.mx+1e-3);});
 t(ap+' a tabela serve neste catalogo',!H.faltam(cat).length,H.faltam(cat));
 // 1) cadeia comum: gate da entrada, drive, amp, caixa, delay desligado, reverb
 let r=conv(principal());
 t(ap+' nome do preset',r.nome==='Big Lead'&&abre(r).name==='Big Lead',r.nome);
 t(ap+' relatorio com codigos conhecidos',r.relatorio.every(z=>CODIGOS.has(z.status)&&typeof z.motivo==='string'&&z.motivo.length>3));
 t(ap+' contagem bate',['igual','aproximado','fora','extra'].every(k=>r.contagem[k]===r.relatorio.filter(z=>z.status===k).length),r.contagem);
 let z=de(r,'HD2_DistScream808');t(ap+' TS808 vira o Green OD, igual',z.status==='igual'&&z.f===2&&nm(mod(z))==='greenod'&&/808/.test(z.real),z);
 z=de(r,'HD2_AmpBritPlexiBrt');t(ap+' Plexi vira o UK SLP, igual',z.status==='igual'&&z.f===3&&nm(mod(z))==='ukslp'&&z.nome==='Brit Plexi Brt',z);
 z=de(r,'HD2_Cab4x121960T75');t(ap+' caixa 1960 T75 vira UK 75',z.status==='aproximado'&&z.f===5&&nm(mod(z))==='uk75',z);
 z=de(r,'HD2_DelayTransistorTape');t(ap+' delay convertido e desligado',z.f===8&&z.status==='aproximado'&&!z.ligado,z);
 z=de(r,'HD2_ReverbGlitz');t(ap+' reverb convertido',z.f===9&&z.status==='aproximado'&&z.ligado,z);
 z=r.relatorio.find(x=>x.id==='dsp0.inputA');t(ap+' gate da entrada vira NR',z&&z.f===4&&z.status==='aproximado',z);
 t(ap+' a caixa extra do bloco de caixa nao entra',!r.relatorio.some(x=>x.id==='HD2_Cab1x12CaliExt'));
 let p=abre(r);t(ap+' ordem do Helix',p.chain.slice(0,6).join()==='4,2,3,5,8,9',p.chain);t(ap+' preset valido',valido(p)&&!C.abGet(p));
 t(ap+' ligados e desligados',[2,3,4,5,9].every(k=>p.blocks[k].on)&&!p.blocks[8].on&&[0,1,6,7,10].every(k=>!p.blocks[k].on),p.blocks.map(b=>b.on));
 t(ap+' tempo em ms',knob(p,8,'Time')===507);t(ap+' mix e feedback em 0..100',knob(p,8,'Mix')===28&&knob(p,8,'Feedback')===54);t(ap+' trail do Helix',knob(p,8,'Trail')===1);
 t(ap+' amp: ganho e graves',knob(p,3,'Gain')===70&&knob(p,3,'Bass')===40&&knob(p,3,'Middle')===60&&knob(p,3,'Treble')===55&&knob(p,3,'Presence')===50);
 t(ap+' volume do amp com teto',knob(p,3,/^volume$/i)===75);t(ap+' drive',knob(p,2,'Gain')===20&&knob(p,2,'Tone')===60&&knob(p,2,/^volume$/i)===80);
 t(ap+' cortes da caixa em Hz',knob(p,5,'Low Cut')===80&&knob(p,5,'High Cut')===8000);t(ap+' pre delay em ms',knob(p,9,'Pre Delay')===10&&knob(p,9,'Mix')===17&&knob(p,9,'Decay')===47);
 t(ap+' gate: -48 dB fica no meio',knob(p,4,'Threshold')===50);
 t(ap+' snapshots contados, nao convertidos',r.snapshots.total===2&&r.snapshots.convertidos===false&&r.snapshots.lista.map(s=>s.muda).join()==='1,1',r.snapshots);
 t(ap+' controles contados',r.controles===3,r.controles);
 t(ap+' .prst do tamanho certo e com soma certa',r.prst.length===1224&&C.fromPrst(r.prst).sumOk);
 t(ap+' tambem le texto e bytes',conv(JSON.stringify(principal())).relatorio.length===r.relatorio.length&&conv(J(principal())).relatorio.length===r.relatorio.length);
 // 2) caminho paralelo: o que cabe entra em serie; o que nao cabe fica de fora
 r=conv(hlx({block0:B('HD2_AmpUSDeluxeNrm',0),block1:B('HD2_Cab1x12USDeluxe',1),block2:B('HD2_DelaySimpleDelay',2,{'@path':1,Time:0.3}),block3:B('HD2_AmpEssexA30',3,{'@path':1}),block4:B('HD2_ChorusTrinityChorus',0,{'@path':1})}));
 t(ap+' B: delay entra',de(r,'HD2_DelaySimpleDelay').status==='aproximado'&&de(r,'HD2_DelaySimpleDelay').codigo==='paralelo'&&de(r,'HD2_DelaySimpleDelay').f===8);
 t(ap+' B: segundo amp fica de fora',de(r,'HD2_AmpEssexA30').status==='fora'&&de(r,'HD2_AmpEssexA30').codigo==='caminhoB');
 t(ap+' B depois de A',(()=>{const ids=r.relatorio.map(x=>x.id);return ids.indexOf('HD2_Cab1x12USDeluxe')<ids.indexOf('HD2_ChorusTrinityChorus');})());
 t(ap+' Deluxe vira Dark DLX, igual',de(r,'HD2_AmpUSDeluxeNrm').status==='igual'&&nm(mod(de(r,'HD2_AmpUSDeluxeNrm')))==='darkdlx');
 p=abre(r);t(ap+' B: preset valido',valido(p)&&knob(p,8,'Time')===300);
 // 3) IR do usuario: nao vem no arquivo
 r=conv(hlx({block0:B('HD2_AmpCaliRectifire',0,{Drive:0.8}),block1:B('HD2_ImpulseResponse2048',1,{'@type':5,'@ir':3})}));
 z=de(r,'HD2_ImpulseResponse2048');t(ap+' IR vira a caixa do amp',z.status==='aproximado'&&z.codigo==='ir'&&z.f===5&&z.ligado,z);t(ap+' sem caixa extra',r.contagem.extra===0);
 r=conv(hlx({block0:B('HD2_AmpCaliRectifire',0),block1:B('HD2_Cab4x12CaliV30',1),block2:B('HD2_ImpulseResponse1024',2)}));
 t(ap+' IR com caixa ja posta fica de fora',de(r,'HD2_ImpulseResponse1024').status==='fora'&&de(r,'HD2_ImpulseResponse1024').codigo==='irExtra');t(ap+' Cali V30 igual',de(r,'HD2_Cab4x12CaliV30').status==='igual');
 // 4) amp+caixa num bloco so: a caixa vem de cab0
 r=conv(hlx({block0:B('HD2_AmpEssexA30',0,{'@type':3,'@cab':'cab0'}),cab0:{'@model':'HD2_Cab2x12SilverBell',LowCut:100,HighCut:6000}}));
 z=de(r,'HD2_Cab2x12SilverBell');t(ap+' amp+caixa traz a caixa',z&&z.f===5&&z.origem==='amp+cab'&&knob(abre(r),5,'High Cut')===6000,z);
 // 5) o que nao se conhece ou nao tem equivalente
 r=conv(hlx({block0:B('HD2_FooBarBaz',0),block1:B('HD2_AmpZzTopSecret',1,{Drive:0.9}),block2:B('HD2_Looper',2),block3:B('HD2_DistMegaphone',3),block4:B('HD2_FXLoopMono',4)}));
 t(ap+' desconhecido fica de fora',de(r,'HD2_FooBarBaz').status==='fora'&&de(r,'HD2_FooBarBaz').codigo==='desconhecido');
 z=de(r,'HD2_AmpZzTopSecret');t(ap+' amp desconhecido vira um amp de ganho alto',z.status==='aproximado'&&z.codigo==='tipo'&&z.f===3&&nm(mod(z))==='uk800',z);
 t(ap+' looper e loop de efeitos ficam de fora',de(r,'HD2_Looper').codigo==='utilidade'&&de(r,'HD2_FXLoopMono').codigo==='utilidade');t(ap+' sem equivalente',de(r,'HD2_DistMegaphone').codigo==='semEquivalente');
 // 6) sem amp: a pedaleira recebe amp e caixa desligados
 r=conv(hlx({block0:B('HD2_DistMinotaur',0,{Gain:0.3,Treble:0.5,Output:0.7})}));
 t(ap+' Klon vira Penesas, igual',de(r,'HD2_DistMinotaur').status==='igual'&&nm(mod(de(r,'HD2_DistMinotaur')))==='penesas');
 t(ap+' amp e caixa acrescentados',r.contagem.extra===2&&r.relatorio.filter(x=>x.status==='extra').map(x=>x.codigo).sort().join()==='semAmp,semCab');
 p=abre(r);t(ap+' acrescentados ficam desligados',!p.blocks[3].on&&!p.blocks[5].on&&p.blocks[2].on&&valido(p));t(ap+' output vira volume',knob(p,2,/^volume$/i)===70);
 // 7) limites: um bloco de cada tipo; um drive a mais vai para o PRE; com blocos livres cabe mais
 const tres=hlx({block0:B('HD2_DistScream808',0),block1:B('HD2_DistMinotaur',1),block2:B('HD2_DistTeemah',2),block3:B('HD2_AmpUSDoubleNrm',3),block4:B('HD2_AmpUSDeluxeNrm',4)});
 r=conv(tres);t(ap+' segundo drive no PRE',de(r,'HD2_DistMinotaur').f===0&&de(r,'HD2_DistMinotaur').status==='igual');t(ap+' terceiro drive fica de fora',de(r,'HD2_DistTeemah').status==='fora'&&de(r,'HD2_DistTeemah').codigo==='ocupado');
 t(ap+' segundo amp fica de fora',de(r,'HD2_AmpUSDeluxeNrm').codigo==='ocupado');t(ap+' preset valido nos limites',valido(abre(r)));
 r=conv(tres,{livre:true});z=de(r,'HD2_DistTeemah');p=abre(r);t(ap+' com blocos livres o terceiro entra',z.status==='igual'&&p.blocks.filter(b=>b.on).length===4&&valido(p),r.relatorio.map(x=>x.codigo));
 t(ap+' com blocos livres, ainda 1 amp',de(r,'HD2_AmpUSDeluxeNrm').status==='fora');
 r=conv(hlx({block0:B('HD2_DistHorizonDrive',0),block1:B('HD2_DistMinotaur',1),block2:B('HD2_DistSwedishChainsaw',2),block3:B('HD2_AmpUSDoubleNrm',3)}),{livre:true});
 t(ap+' no maximo 2 pesados',de(r,'HD2_DistSwedishChainsaw').status==='fora'&&de(r,'HD2_DistSwedishChainsaw').codigo==='processador',r.relatorio.map(x=>[x.id,x.codigo]));
 // 8) EQ: bandas pela frequencia
 r=conv(hlx({block0:B('HD2_AmpUSDoubleNrm',0),block1:B('HD2_EQCaliQGraphic',1,{'80Hz':6,'240Hz':-6,'750Hz':0,'2200Hz':3,'6600Hz':0,Level:0})}));
 p=abre(r);t(ap+' Cali Q vira Mess EQ',nm(mod(de(r,'HD2_EQCaliQGraphic')))==='messeq'&&knob(p,6,'80Hz')>0&&knob(p,6,'240Hz')<0&&knob(p,6,'750Hz')===0&&knob(p,6,'2.2kHz')>0);
 r=conv(hlx({block0:B('HD2_AmpUSDoubleNrm',0),block1:B('HD2_EQSimpleEQ',1,{Bass:-4,Mid:2,Treble:5})}));p=abre(r);t(ap+' EQ simples nas bandas certas',knob(p,6,'125Hz')<0&&knob(p,6,'800Hz')>0&&knob(p,6,'4kHz')>0&&valido(p));
 // 9) modulacao, wah, pitch, compressor, volume
 r=conv(hlx({block0:B('HD2_CompressorRedSqueeze',0),block1:B('HD2_WahChrome',1,{Position:0.3}),block2:B('HD2_AmpJazzRivet120',2),block3:B('HD2_TremoloOpticalTrem',3,{Speed:4,Intensity:0.6}),block4:B('HD2_VolPanVol',4),block5:B('HD2_ReverbPlate',5,{Decay:2.5,Mix:0.3})}));
 p=abre(r);t(ap+' compressor no PRE',de(r,'HD2_CompressorRedSqueeze').f===0);t(ap+' wah com a posicao',de(r,'HD2_WahChrome').f===1&&knob(p,1,'Position')===30);t(ap+' JC-120 igual',de(r,'HD2_AmpJazzRivet120').status==='igual');
 t(ap+' tremolo: Hz e profundidade',de(r,'HD2_TremoloOpticalTrem').f===7&&knob(p,7,'Rate')===4&&knob(p,7,'Depth')===60);t(ap+' volume no VOL',de(r,'HD2_VolPanVol').f===10);t(ap+' decay em segundos',knob(p,9,'Decay')===25);
 // 10) valores absurdos nunca saem da faixa
 const lixo=[NaN,-1e9,1e9,0,0.5,1,-0.5,'abc',true,null,1e400,-48],ids=['HD2_AmpBritPlexiNrm','HD2_DistKWB','HD2_DelayDualDelay','HD2_ReverbHall','HD2_ChorusChorus','HD2_GateNoiseGate','HD2_EQ10BandGraphic','HD2_PitchTwinHarmony','HD2_FilterMutantFilter','HD2_Cab4x12Greenback25','HD2_WahFassel','HD2_PreampCaliIVLead'];
 let s=3,q=0;const rnd=n=>(s=(s*1103515245+12345)&0x7fffffff,s>>8)%n;
 for(let i=0;i<300;i++){const d={};for(let k=0;k<1+rnd(10);k++){const b=B(ids[rnd(ids.length)],k,{'@path':rnd(4)?0:1,'@enabled':!!rnd(2)});for(const n of ['Drive','Gain','Bass','Mid','Treble','ChVol','Time','Mix','Feedback','Decay','Predelay','Speed','Depth','Threshold','Level','LowCut','HighCut','Position','80Hz','1kHz'])b[n]=lixo[rnd(lixo.length)];d['block'+k]=b;}
  try{const x=conv(hlx(d),{livre:!!(i&1)}),y=abre(x);if(!valido(y)||!y.blocks.some((b,k)=>cat.dec(k,b.id).f===3)||!x.relatorio.every(z=>CODIGOS.has(z.status)))q++;}catch(e){q++;if(q<3)console.log(e.stack);}}
 t(ap+' 300 sorteios viram presets validos',q===0,q);
 // erros
 let e=null;try{conv({data:{}});}catch(x){e=x;}t(ap+' recusa o que nao e Helix',!!e);e=null;try{conv(new TextEncoder().encode('{lixo'));}catch(x){e=x;}t(ap+' recusa JSON quebrado',!!e);
 t(ap+' nomes legiveis',H.nomeLegivel('HD2_AmpUSDeluxeNrm')==='US Deluxe Nrm'&&H.nomeLegivel('HD2_DistScream808')==='Scream 808'&&H.nomeLegivel('HD2_Cab4x121960T75')==='4x12 1960 T75');
}
// criar.js: um .hlx com blocos ja tem para onde ir
(async()=>{let r=await K.identifica('lead.hlx',J(principal()));t('identifica: destino hlx',r.tipo==='hlx'&&r.destino==='hlx',r);const c=K.confere(r,{modelo:'lt'});t('confere: abre como preset',c.ok&&c.kind==='hlx',c);
 r=await K.identifica('vazio.hlx',J(hlx({})));t('hlx sem blocos nao vai',r.tipo==='hlx'&&!r.destino,r);
 console.log('helix: passou '+ok+', falhou '+bad);process.exit(bad?1:0);})().catch(e=>{console.log('ERRO',e.stack);process.exit(1);});
