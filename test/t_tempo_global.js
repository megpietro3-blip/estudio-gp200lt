// Tempo global (firmware 2.18 da LT): o pedido que sai do programa e a leitura da resposta. Nada aqui fala com pedaleira.
'use strict';
const PN=require('../src/engine/painel.js');
let ok=0,ko=0;const t=(n,c,x)=>{if(c)ok++;else{ko++;console.log('FALHOU',n,x===undefined?'':JSON.stringify(x));}};
const v=PN.tempo(7,true);t('pedido liga',v.length===16&&v[0]===5&&v[1]===4&&v[2]===7&&v[12]===1&&[...v].every((c,i)=>[0,1,2,12].includes(i)||!c),[...v]);
t('pedido desliga',PN.tempo(7,false)[12]===0);
t('pode sair na LT',PN.pode('lt',PN.tempo(1,true))&&PN.pode('lt',PN.tempo(1,false)));
t('nao sai na GP-200 comum (ela nao tem)',!PN.pode('gp',PN.tempo(1,true)));
const ruim=PN.tempo(1,true);ruim[12]=2;t('valor fora recusado',!PN.pode('lt',ruim));
const lixo=PN.tempo(1,true);lixo[9]=1;t('byte a mais recusado',!PN.pode('lt',lixo));
// resposta: [5,op,tag,estado, cor x4, 0,tempo,0,0, palco,0,0,0]
const r=Uint8Array.from([5,4,9,0, 1,2,3,8, 0,1,0,0, 1,0,0,0]);const a=PN.resposta('lt',r,4,9);
t('le tempo ligado',a&&a.tempo===true&&a.palco===true&&a.cor.join()==='1,2,3,8',a);
r[9]=0;t('le tempo desligado',PN.resposta('lt',r,4,9).tempo===false);
t('outro pedido nao e este',PN.resposta('lt',r,4,8)===undefined);
const g=Uint8Array.from([5,0,3,0, 1,2,3,4,5,6,7,8, 0,0,0,0]);t('na comum o byte 10 e cor, nao tempo',PN.resposta('gp',g,0,3).tempo===false);
t('tela so com versao',/2\.18/.test(PN.htmlTempo(null,'2.18'))&&/data-tempo="1"/.test(PN.htmlTempo(true,'2.18'))&&/value="1" selected/.test(PN.htmlTempo(true,'2.18'))&&!/selected/.test(PN.htmlTempo(false,'2.18')));
console.log('tempo global:',ok,'ok,',ko,'falhas');if(ko)process.exitCode=1;
