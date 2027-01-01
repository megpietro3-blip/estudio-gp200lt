// Envio de efeito proprio: cada pedido cabe em um quadro (a pedaleira le 512 bytes de USB por vez) e uma resposta perdida nao estraga a gravacao. Sem MIDI.
'use strict';
const R=__dirname+'/../src/engine/',U=require(R+'gp200usb.js'),IN=require('../common/engine/instala.js'),E=require('../common/engine/efeito.js'),fs=require('fs');
let ok=0,bad=0;const t=(n,c,x='')=>{if(c)ok++;else{bad++;console.log('ERRO',n,x);}};
const crc32=(u,c=~0)=>{for(const x of u){c^=x;for(let k=0;k<8;k++)c=c>>>1^(0xEDB88320&-(c&1));}return ~c>>>0;};
const usb=fr=>fr.reduce((s,f)=>s+4*Math.ceil(f.length/3),0);
const B=fs.readFileSync(require.resolve('../common/engine/instala.js'),'utf8').match(/BLOCO=(\d+), BLOCO_LT=(\d+)/);t('tamanhos no codigo',!!B);
t('LT: um quadro',U.encodeRecords(0x11,[{type:0x1003,value:new Uint8Array(16+ +B[2])}]).length===1);t('GP-200: um quadro',U.encodeRecords(0x11,[{type:0x1009,value:new Uint8Array(32+ +B[1])}]).length===1);
t('cabe em uma leitura',usb(U.encodeRecords(0x11,[{type:0x1003,value:new Uint8Array(16+ +B[2])}]))<=512&&usb(U.encodeRecords(0x11,[{type:0x1009,value:new Uint8Array(32+ +B[1])}]))<=512);
t('NAM na GP-200: um quadro',/const c=Math\.min\(this\.mx\.chunk,128\)/.test(fs.readFileSync(__dirname+'/../gp200/src/core.js','utf8')));
for(const f of ['src/core.js','gp200/src/core.js'])t('pausa entre quadros em '+f,/_sendAll\(fr\)\{[^\n]*fragMs===undefined\?25:/.test(fs.readFileSync(__dirname+'/../'+f,'utf8')));
// pedaleira de mentira que perde o que passar de um quadro
const u=new Uint8Array(3000).map((_,i)=>i*7),z0=E.ler;E.ler=()=>({ocupa:3000,nome:'Teste',knobs:[]});
const pedal=(lt,perde)=>{const c={},S={};return {c,mx:async(...a)=>{const op=lt?a[0]:a[1],x=(lt?a[1]:a[2])||{},p=x.payload||new Uint8Array(0);c[op]=(c[op]||0)+1;
  if(U.encodeRecords(0x11,[{type:0x1003,value:new Uint8Array((lt?16:32)+p.length)}]).length>1)return null;let r={status:0,r:x.r||0,a:x.a||0,b:x.b||0,p:new Uint8Array(0)};
  if(op===9)r=lt?{...r,r:27,a:IN.LT.PERFIL,b:IN.LT.NV}:{...r,a:IN.PERFIL,b:IN.NV};else if(op===0)r.a=IN.MAX;else if(op===1){S.t=(S.t||0)+1;S.b=[];r.b=S.t;}else if(op===2){if(x.b!==S.t||x.a!==S.b.length)r.status=2;else{S.b.push(...p);r.a=S.b.length;}}
  else if(op===3){r.a=S.b.length;r.r=crc32(S.b);S.ok=1;}else if(op===6){if(!S.ok)r.status=2;S.g=S.b.slice();}else if(op===8)return null;return perde&&perde(op,c[op])?null:r;},S};};
(async()=>{for(const lt of [true,false]){const I=lt?IN.LT:IN,k=lt?I.VAGAS[0].k:109,n=lt?'LT':'GP-200',run=async f=>{const P=pedal(lt,f);let e=null,l=0;try{await I.grava(P.mx,k,u,crc32,()=>l++);}catch(x){e=x;}return {P,e,l};};
  let r=await run();t(n+': chegou inteiro',r.P.S.g&&r.P.S.g.length===3000&&r.P.S.g.every((x,i)=>x===u[i])&&r.P.c[6]===1&&r.l===1);
  r=await run((o,q)=>o===2&&q===5);t(n+': resposta perdida, recomeca e grava uma vez',r.P.S.g&&r.P.S.g.length===3000&&r.P.c[1]===2&&r.P.c[6]===1&&r.l===2);
  r=await run(o=>o===2);t(n+': sem resposta, para sem gravar',r.e&&r.e.code==='timeout'&&/3 tentativas/.test(r.e.message)&&!r.P.c[6]&&!r.P.S.g,r.e&&r.e.message);}
 E.ler=z0;console.log('passou '+ok+', falhou '+bad);process.exit(bad?1:0);})();
