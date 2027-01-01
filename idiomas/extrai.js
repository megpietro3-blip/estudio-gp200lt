// lista os textos em portugues dos programas. uso: node --expose-internals idiomas/extrai.js
const A=require('internal/deps/acorn/acorn/dist/acorn'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const js=[];for(const d of ['common/engine','src','src/engine','gp200/src','gp200/src/engine'])for(const f of fs.readdirSync(path.join(R,d)))if(/\.js$/.test(f))js.push(d+'/'+f);
const M=new Map();const add=(s,f)=>{if(!M.has(s))M.set(s,new Set());M.get(s).add(f);};
for(const f of js){const src=fs.readFileSync(path.join(R,f),'utf8');try{for(const t of A.tokenizer(src,{ecmaVersion:'latest',sourceType:'script',allowHashBang:true})){if((t.type.label==='string'||t.type.label==='template')&&/[A-Za-zÀ-ú]{2}/.test(t.value||''))add(t.value,f.replace('gp200/','G/').replace('src/',''));}}catch(e){console.error(f,e.message);}}
module.exports=M;
if(require.main===module){const L=[...M];console.log('total',L.length,'chars',L.reduce((a,[s])=>a+s.length,0));fs.writeFileSync(process.argv[2]||'todos.json',JSON.stringify(L.map(([s,f])=>[s,[...f]]),null,0));}
