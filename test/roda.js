// Testes que rodam so com o que esta neste repositorio (sem pedaleira, sem firmware, sem navegador). O GitHub roda isto a cada envio e antes de publicar.
// uso, na raiz: node test/roda.js
const {spawn}=require('child_process'),path=require('path'),fs=require('fs');
// Node 26 no Windows: t_noite termina as 23 verificacoes mas pode travar ao encerrar o compilador WASM de fundo. A flag vale so para esse teste, nao para o app.
const L=['t_prova.js','t_copias.js','t_guard.js','t_porta.js','t_prst.js','t_envio.js','t_pacote.js','t_pedais.js','t_noite.js','t_escuta.js','t_timbre.js','t_efeito.js','t_vfx.js','t_criar.js','t_banda.js','t_ia.js','t_helix.js','t_copia.js','t_portao.js','t_esquema.js','t_provedores.js','t_equip3d.js','t_abertura.js','t_tempo_global.js','t_ordem.js','t_avisos.js','t_conexao.js','t_limite.js','t_servidor.mjs'];
let ruim=0,i=0;const roda=t=>new Promise(r=>{const p=spawn(process.execPath,[...(t==='t_noite.js'&&process.platform==='win32'&&Number(process.versions.node.split('.')[0])===26?['--no-wasm-tier-up']:[]),path.join(__dirname,t)],{cwd:__dirname});let o='';const T=setTimeout(()=>p.kill(),180000);p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>o+=d);p.on('error',e=>o+=e.message);p.on('close',(c,signal)=>{clearTimeout(T);if(c!==0)ruim++;const l=o.trim().split('\n');console.log((c===0?'certo  ':'FALHOU ')+t+'  '+l[l.length-1].slice(0,120));if(c!==0)console.log('exit='+c+' signal='+signal+'\n'+l.slice(-25).join('\n'));r();});});
const fila=async()=>{while(i<L.length)await roda(L[i++]);};
for(const t of L)if(!fs.existsSync(path.join(__dirname,t))){console.log('falta o arquivo '+t);process.exit(2);}
Promise.all([0,1,2].map(fila)).then(()=>{console.log(ruim?ruim+' de '+L.length+' com erro':'todos os '+L.length+' passaram');process.exit(ruim?1:0);});
