// t_carga.js - carga real do processador e pedais pausados (firmware 2.18 da GP-200, mensagem 0x1003 versao 3)
const {t,boot,done,sleep}=require('./lib.js');
process.on('unhandledRejection',e=>{console.log('REJEITADO',e.stack);process.exit(3);});
(async()=>{
 // firmware 2.18: bits 24 a 28 das capacidades
 let {m,ped}=await boot({flags:0x1F201FFF});
 t('2.18 tem protecao',ped.temProtecao&&ped.temMedidor);
 ped.dspPoll();await ped.idle();await sleep(20);
 t('pergunta a carga',m.cargas===1,m.cargas);t('carga lida',ped.dsp&&Math.abs(ped.dsp.last-300000/870748)<1e-6,ped.dsp);t('nada pausado',ped.dsp&&ped.dsp.paused.length===0);
 // pedaleira pausou o reverb e um bloco desligado: o programa so mostra o que esta ligado
 const liga=k=>ped.p.blocks[k].on;let on=-1,off=-1;for(let k=0;k<10;k++){if(liga(k)&&on<0)on=k;if(!liga(k)&&off<0)off=k;}
 m.carga={pausa:(on>=0?1<<on:0)|(off>=0?1<<off:0),ultimo:850000,pico:900000,custo:[1,2,3,4,5,6,7,8,9,10,11]};
 let ev=null;ped.on('dsp',d=>{ev=d;});ped.dspPoll();await ped.idle();await sleep(20);
 t('evento dsp',!!ev);t('pausado so o ligado',ev&&ev.paused.join()===(on>=0?String(on):''),[ev&&ev.paused,on,off]);t('pico',ev&&Math.abs(ev.peak-900000/870748)<1e-6);t('custo do bloco',ev&&Math.abs(ev.block[10]-11/870748)<1e-9);
 t('sem erro no simulador',!m.bad.length,m.bad.slice(0,3));t('porteiro deixou',!ped.guard.refused.length,ped.guard.refused.slice(0,3));
 // firmware 2.13 (sem o bit 28): o programa nao pergunta
 ({m,ped}=await boot({flags:0x0F201FFF}));t('2.13 sem protecao',!ped.temProtecao&&ped.temMedidor);ped.dspPoll();await ped.idle();await sleep(20);t('2.13 nao pergunta',!m.cargas&&!ped.dsp,m.cargas);t('2.13 sem erro',!m.bad.length,m.bad.slice(0,3));
 // firmware original: nada
 ({m,ped}=await boot({stock:1,flags:0,peq:false}));ped.dspPoll();await ped.idle();t('original nao pergunta',!m.cargas&&!ped.dsp);t('original sem erro',!m.bad.length,m.bad.slice(0,3));
 // o porteiro recusa versoes erradas
 const G=require('../src/guard.js'),g=new G.Guard(require('./lib.js').mkCat()),rec=v=>{const b=new Uint8Array(4+v.length);b[0]=3;b[1]=0x10;b[2]=v.length;b.set(v,4);return b;};
 const ok=v=>{try{g._msg(0x11,rec(v));return true;}catch(e){return false;}};
 t('porteiro: versao 3',ok([3,0,0,0]));t('porteiro: versao 3 com lixo',!ok([3,1,0,0]));t('porteiro: versao 2',!ok([2,0,0,0]));
 done();})().catch(e=>{console.log('ERRO',e.stack);process.exit(2);});
