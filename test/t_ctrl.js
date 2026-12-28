// Os 8 CTRL nas chaves da GP-200LT, no firmware emulado: toque, segurar e duas juntas ligam os blocos certos, o segundo toque desliga, e as outras funcoes ficam como eram.
// uso: EMU=<core.js do emulador> LTBIN=<2.10.bin> [LT27=<2.7.bin>] node t_ctrl.js
const path=require('path'),os=require('os');process.env.P2F=String(0x22D15);const {Emu}=require(process.env.EMU);const S=0x2025f53c,O=0x20160000,EV=0x20161000;let ok=0,bad=0;
const T=(n,c,x)=>{if(c)ok++;else{bad++;console.log('FALHA',n,x===undefined?'':JSON.stringify(x));}};
const abre=f=>{const e=new Emu(f,{caches:[path.join(os.tmpdir(),'t_ctrl_cache.json')]});e.hooks.set(0x16020,(E,R)=>{R[0]=0;});return e;};
const prep=(e,cod,modo)=>{const v=e.vm;for(let i=0;i<8;i++){v.W32(S+0x5c0+4*i,1<<i|1<<(i+3));v.W8(S+0x5b8+i,0);}v.W32(S+0x270,0);v.W8(S+0x2c,modo);for(let k=0;k<60;k++)v.W8(S+0x2d+k,cod);for(let i=0;i<256;i+=4)v.W32(O+i,0);};
// um evento passa primeiro pelas cenas e, se elas nao ficarem com ele, pela rotina das chaves. A tabela da pedaleira (0x800e04d8) so entrega a ela os tipos 3 (soltar), 4 (segurar) e 5 (continua segurando).
const evento=(e,ev,tipo)=>{const v=e.vm;v.W8(EV,2);v.W8(EV+1,ev);v.W16(EV+2,tipo);if(e.call(0x80189880,[EV,1],{max:3e6}))return;if(tipo>=3&&tipo<=5)e.call(0x80025c08,[O,EV],{max:3e6});};
const pisa=(e,ev,seq)=>{const v=e.vm;for(const x of seq)evento(e,ev,x);return {on:[0,1,2,3,4,5,6,7].filter(i=>v.L8(S+0x5b8+i)).join(),bl:v.L32(S+0x270)>>>0};};
const novo=abre(process.env.LTBIN),velho=process.env.LT27&&abre(process.env.LT27);
const cod=i=>i<4?i+1:i+19,GESTOS=[['toque',[16,17,18,19],[1,3]],['segurar',[16,17,18,19],[1,4,5,5,5,6]],['duas juntas',[0x90,0x91,0x92],[3]]];
for(let modo=0;modo<3;modo++)for(const [n,evs,tipo] of GESTOS)for(let i=0;i<8;i++)for(const ev of evs){const m=(1<<i|1<<(i+3))>>>0,nome='CTRL '+(i+1)+' '+n+' 0x'+ev.toString(16)+' modo '+modo;
 prep(novo,cod(i),modo);let r=pisa(novo,ev,tipo);T(nome+' liga',r.on===String(i)&&r.bl===m,r);r=pisa(novo,ev,tipo);T(nome+' desliga',r.on===''&&r.bl===0,r);
 if(velho){prep(velho,cod(i),modo);r=pisa(velho,ev,tipo);T(nome+' na 2.7',i<4?r.on===String(i):r.on==='',r);}}
for(const c of [0,22,27,28,29,30,31,35,60,127])for(const [n,evs,tipo] of GESTOS){prep(novo,c,1);const r=pisa(novo,evs[0],tipo);T('funcao '+c+' '+n+' nao mexe nos CTRL',r.on===''&&r.bl===0,r);}
novo.save(path.join(os.tmpdir(),'t_ctrl_cache.json'));console.log('ctrl: passou '+ok+', falhou '+bad);process.exit(bad?1:0);
