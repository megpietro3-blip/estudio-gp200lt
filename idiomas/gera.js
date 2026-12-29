// gera a versao em ingles ou espanhol a partir da fonte em portugues.
// uso: node --expose-internals idiomas/gera.js en|es <pasta de saida> [--falta arquivo.txt]
// So troca textos entre aspas e textos de HTML que estao no dicionario; o resto do codigo sai igual, byte por byte.
const A=require('internal/deps/acorn/acorn/dist/acorn'),fs=require('fs'),path=require('path'),P=require('./pedacos.js'),R=path.join(__dirname,'..');
const L=process.argv[2],I={en:0,es:1}[L],DEST=process.argv[3]; if(I===undefined||!DEST) throw Error('uso: gera.js en|es pasta');
const le=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r/g,'').split('\n').filter(x=>x&&x[0]!=='#');
const G=new Map(), F=new Map();
for(const [k,v] of Object.entries(JSON.parse(fs.readFileSync(path.join(__dirname,'frases.json'),'utf8')))) G.set(k,v[I]);
for(const f of ['curtas.txt','paginas.txt']) if(fs.existsSync(path.join(__dirname,f))) for(const l of le(f)){ const p=l.split('|'); if(p.length!==3) throw Error(f+': '+l); G.set(p[0],p[1+I]); }
for(const l of le('porarquivo.txt')){ const p=l.split('|'); if(p.length!==4) throw Error('porarquivo: '+l); if(!F.has(p[0])) F.set(p[0],new Map()); F.get(p[0]).set(p[1],p[2+I]); }
const usadas=new Set(), falta=new Map(), resto=new Map();
const PT=/[ãõáàâéêíóôúçÁÉÍÓÚÇÃÕ]|(^|\s)(de|do|da|dos|das|um|uma|para|com|sem|em|no|na|os|as|que|por|mais|ao|se|foi|esta|este|seu|sua|ou|pelo|pela|pedaleira|efeito|chave)(\s|$)/;
function acha(k0,arq,todo){ const m=/^[\s>]*/.exec(k0)[0], k=k0.slice(m.length), l=F.get(arq); let v;
  if(l){ if(!todo&&l.has('*'+k)) v=l.get('*'+k); else if(l.has(k)) v=l.get(k); }
  if(v===undefined&&G.has(k)) v=G.get(k);
  if(v===undefined){ if(!/^(motor3d|catalog|t_|zz|lib|mock|sim|pre|cenasmock|uibase)/.test(arq)) resto.set(k,arq); if(PT.test(k)){ if(!falta.has(k)) falta.set(k,new Set()); falta.get(k).add(arq); } return k0; } usadas.add(k); return m+v; }
const texto=(s,arq)=>P(s,k=>acha(k,arq,k===s));
const NOMESC={'\n':'\\n','\r':'\\r','\t':'\\t','\u00a0':'\\u00a0','\u2028':'\\u2028','\u2029':'\\u2029'};
const aspas=(v,q)=>v.replace(/\\/g,'\\\\').replace(/[\n\r\t\u00a0\u2028\u2029]/g,c=>NOMESC[c]).split(q).join('\\'+q);
const aspas2=v=>"'"+aspas(v,"'")+"'";
const crase=v=>v.replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$\{/g,'\\${');
function js(s,arq){ let o='',i=0; for(const t of A.tokenizer(s,{ecmaVersion:'latest',sourceType:'script',allowHashBang:true})){ const c=t.type.label; if(arq==='equip3d.js'&&c==='name'&&/^[A-Z]/.test(t.value)&&s[t.end]===':'&&G.has(t.value)){ o+=s.slice(i,t.start)+aspas2(G.get(t.value)); i=t.end; continue; } if(c!=='string'&&c!=='template') continue; const v=t.value; if(typeof v!=='string'||!/[A-Za-zÀ-ú]{2}/.test(v)) continue; const n=texto(v,arq); if(n===v) continue; o+=s.slice(i,t.start)+(c==='string'?s[t.start]+aspas(n,s[t.start])+s[t.start]:crase(n)); i=t.end; } return o+s.slice(i); }
function html(s,arq){ return s.split(/(<script[^>]*>[\s\S]*?<\/script>|<style[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->)/).map((p,i)=>{ if(!(i%2)) return p&&texto(p,arq); const m=/^(<script[^>]*>)([\s\S]*)(<\/script>)$/.exec(p); return m&&m[2].trim()&&!/type="(?!text\/javascript)/.test(m[1])?m[1]+js(m[2],arq)+m[3]:p; }).join(''); }
/** trocas.txt: arquivo|de|en|es, para o que nao e texto solto (virgula decimal, enderecos, nomes). Cada troca tem de achar o texto. */
const TR=le('trocas.txt').map(l=>l.split('¦')); for(const t of TR) if(t.length!==4) throw Error('trocas: '+t.join('¦').slice(0,120));
const feitas=TR.map(()=>0);
const passa=(rel,s)=>{ TR.forEach((t,i)=>{ const a=t[0]; if(!(a==='*'||rel===a||a.startsWith('**/')&&rel.endsWith(a.slice(2)))) return; const n=s.split(t[1]).length-1; if(n){ feitas[i]+=n; s=s.split(t[1]).join(t[2+I]); } }); return s; };
/** testes: as expressoes que procuram um texto na tela procuram o texto traduzido */
const TT=le('testes.txt').map(l=>l.split('|')).filter(p=>{ if(p.length<3) throw Error('testes: '+p); return 1; }).map(p=>{ const q=p.length===3?p:(()=>{ const t=p.join('|'), m=/^((?:\([^)]*\)|[^|(])*)\|((?:\([^)]*\)|[^|(])*)\|(.*)$/.exec(t); return m.slice(1); })(); return [q[0],q[1+I]]; }).sort((a,b)=>b[0].length-a[0].length);
const troca1=x=>{ let o=''; for(let i=0;i<x.length;){ const t=TT.find(q=>x.startsWith(q[0],i)&&!(/^[a-z]{1,5}$/.test(q[0])&&(/[a-zà-ú]/i.test(x[i-1]||'')||/[a-zà-ú]/i.test(x[i+q[0].length]||'')))); if(t){ o+=t[1]; i+=t[0].length; } else o+=x[i++]; } return o; };
const regras=s=>s.replace(/(textContent===')([^'`\n]+)(')/g,(m,a,b,c)=>a+(G.get(b)||b)+c).replace(/(\/)((?:[^\/\\\n`]|\\.){3,90})(\/[a-z]*\.test)/g,(m,a,b,c)=>a+troca1(b)+c).replace(/(,\/)((?:[^\/\\\n`]|\\.){3,90})(\/\))/g,(m,a,b,c)=>a+troca1(b)+c).replace(/(\.match\(\/)((?:[^\/\\\n]|\\.)+)(\/)/g,(m,a,b,c)=>a+troca1(b)+c);
const TODOS=require('child_process').execFileSync('git',['ls-files','-co','--exclude-standard'],{cwd:R,encoding:'utf8',maxBuffer:1e8}).split('\n').filter(f=>f&&!/^(idiomas|docs\/versoes|docs\/prints|dist|dist22)\//.test(f)&&fs.existsSync(path.join(R,f)));
const alem=path.join(__dirname,L);
const nome=f=>TR.reduce((x,t)=>t[0]==='*'?x.split(t[1]).join(t[2+I]):x,f); // arquivo citado com nome traduzido tambem muda de nome
for(const f of TODOS){ const nf=nome(f), to=path.join(DEST,nf); fs.mkdirSync(path.dirname(to),{recursive:true}); const over=path.join(alem,nf); if(fs.existsSync(over)){ fs.copyFileSync(over,to); continue; }
  if(!/\.(js|mjs|html|css|cs|sh|py|ps1|yml|md)$/.test(f)){ fs.copyFileSync(path.join(R,f),to); continue; }
  let s=passa(f,fs.readFileSync(path.join(R,f),'utf8')); if(/(^|\/)test\//.test(f)) s=regras(s); const b=path.basename(f);
  if(/^(gp200\/)?(src|test)\/.*\.js$/.test(f)&&!/motor3d/.test(f)) s=js(s,b); else if(/^(src|gp200\/src|firmware)\/.*\.html$/.test(f)) s=html(s,b);
  fs.writeFileSync(to,s); }
(function extra(d){ if(fs.existsSync(d)) for(const n of fs.readdirSync(d)){ const p=path.join(d,n); if(fs.statSync(p).isDirectory()) extra(p); else { const to=path.join(DEST,path.relative(alem,p)); if(!fs.existsSync(to)){ fs.mkdirSync(path.dirname(to),{recursive:true}); fs.copyFileSync(p,to); } } } })(alem);
const x=process.argv.indexOf('--falta'); const fl=[...falta].filter(([,a])=>[...a].some(q=>!/^(t_|zz|lib|mock|sim|pre|cenasmock|uibase)/.test(q))); if(x>0) fs.writeFileSync(process.argv[x+1],fl.map(([k,a])=>[...a].join(',')+'|'+k.replace(/\n/g,'\\n')).join('\n'));
const y=process.argv.indexOf('--resto'); if(y>0) fs.writeFileSync(process.argv[y+1],[...resto].map(([k,a])=>a+'|'+k.replace(/\n/g,'\\n').slice(0,90)).join('\n'));
console.log(L,'arquivos',TODOS.length,'textos usados',usadas.size,'sem traducao',fl.length); feitas.forEach((n,i)=>{ if(!n) console.log('  troca sem efeito:',TR[i][0],TR[i][1].slice(0,80)); });
