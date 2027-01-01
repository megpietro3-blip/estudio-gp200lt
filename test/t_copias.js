// Presets substituidos: o nucleo avisa antes de gravar e o cofre guarda sem repetir, com limite. Banco de mentira, sem MIDI.
const path=require('path'),fs=require('fs'),R=path.join(__dirname,'..');let ok=0,ruim=0;const t=(n,c,x)=>{if(c)ok++;else{ruim++;console.log('FALHOU',n,x===undefined?'':JSON.stringify(x));}};
// so o que o cofre usa do IndexedDB
const M=new Map();let quebra=false;const pede=(v,t)=>{const q={result:v};return q;};
global.IDBKeyRange={bound:(a,b)=>({a,b})};
const store={get:k=>pede(M.get(k)),put:(v,k)=>{M.set(k,v);return pede(k);},delete:k=>{M.delete(k);return pede();},getAllKeys:()=>pede([...M.keys()].sort()),getAll:r=>pede([...M.keys()].sort().filter(k=>k>=r.a&&k<=r.b).map(k=>M.get(k)))};
const dbx={transaction(){if(quebra)throw Error('sem banco');const t={objectStore:()=>store};setTimeout(()=>t.oncomplete(),0);return t;}};
const idb={open(){const q={result:dbx};setTimeout(()=>q.onsuccess(),0);return q;}};
(async()=>{for(const d of ['src','gp200/src']){M.clear();quebra=false;const src=fs.readFileSync(path.join(R,'common/engine/pacote.js'),'utf8'),win={};
  // carrega como na janela do programa
  new Function('module','self','window','indexedDB','File',src)(undefined,win,win,idb,class{});const P=win.PACOTE;t(d+' carrega',!!(P&&P.copias));if(!P||!P.copias)continue;
  const D=n=>new Uint8Array(1168).fill(n&255);let T=1e12;
  await P.copias.poe(4,D(1),T);await P.copias.poe(4,D(2),T+900);let L=await P.copias.lista();t(d+' troca com duas gravacoes: vale a primeira',L.length===1&&L[0].data[0]===1&&L[0].pc===4,L.length);
  await P.copias.poe(4,D(3),T+60000);await P.copias.poe(14,D(9),T+61000);L=await P.copias.lista();t(d+' mais nova primeiro',L.map(a=>a.data[0]).join()==='9,3,1',L.map(a=>a.data[0]));
  await P.copias.poe(4,D(3),T+90000);L=await P.copias.lista();t(d+' igual a ultima nao repete',L.length===3,L.length);
  const fonte=D(5);const z=P.copias.poe(7,fonte,T+95000);fonte.fill(0);await z;L=await P.copias.lista();t(d+' guarda copia, nao a referencia',L[0].data[0]===5,L[0].data[0]);
  M.set('ir:3:Caixa',{arq:'x.wav',dados:D(1)});for(let i=0;i<320;i++)await P.copias.poe(i%256,Uint8Array.from([i&255,i>>8,7]),T+1e6+i*6000);L=await P.copias.lista();t(d+' limite de 300',L.length===300,L.length);t(d+' as mais novas ficam',L[0].data[0]===(319&255)&&L[0].data[1]===1,[...L[0].data]);t(d+' arquivos guardados nao somem',M.has('ir:3:Caixa'));
  quebra=true;let e=0;await P.copias.poe(1,D(8),T+9e9).catch(()=>e++);t(d+' banco com defeito nao atrapalha a gravacao',e===0);
  const core=fs.readFileSync(path.join(R,d,'core.js'),'utf8');t(d+' todo desfazer passa pela copia',!/this\.undo\[pc\]=await/.test(core)&&(core.match(/this\._antes\(/g)||[]).length>=2);
  const app=fs.readFileSync(path.join(R,d,'app.js'),'utf8');t(d+' tela ligada',/ped\.on\('antes'/.test(app)&&/PAC\.antigos\(\)/.test(app));}
 console.log(ok+' certos, '+ruim+' errados');process.exit(ruim?1:0);})().catch(e=>{console.log(e.stack);process.exit(2);});
