// a GP-200LT so pode ser escolhida pelo nome LT; GP-200 comum e JR sao recusadas com aviso.  uso: node t_porta.js
const C=require('../src/core.js');let ok=0,bad=0;const acc=(...n)=>({outputs:new Map(n.map((x,k)=>[k,{id:x+'#'+k,name:x}]))});
const f=(...n)=>{try{return C.findLT(acc(...n));}catch(e){return e.code||String(e);}},t=(n,a,b)=>{if(a===b)ok++;else{bad++;console.log('FALHA',n,a);}};
t('nome no Windows',f('Microsoft GS','GP-200LT [0]'),'GP-200LT [0]#1');t('nome completo',f('Valeton GP-200LT Subdevice','Valeton GP-200LT'),'Valeton GP-200LT#1');t('no Mac',f('IAC','GP-200LT'),'GP-200LT#1');
t('comum',f('GP-200'),'model');t('comum no Windows',f('Valeton GP-200'),'model');t('JR',f('GP-200JR'),'model');t('duas ligadas',f('GP-200','GP-200LT'),'GP-200LT#1');t('nenhuma',f('Outro'),'noport');t('vazio',f(),'noport');
console.log('passou '+ok+', falhou '+bad);process.exit(bad?1:0);
