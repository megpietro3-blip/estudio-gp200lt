// Copia de um som: som de teste, medida, motor da pedaleira e receitas estragadas. uso: node test/t_copia.js
const C=require('../common/engine/copia.js'),E=require('../common/engine/efeito.js'),I=require('../common/engine/instala.js'),V=require('../common/engine/vfx.js');let ok=0,bad=0;const t=(n,c,x)=>{if(c)ok++;else{bad++;console.log('FALHOU',n,x===undefined?'':x);}};
const tocar=(r,x)=>E.tocar(E.conferir(r),x),duplo=x=>{const o=new Float32Array(2*x.length);for(let i=0;i<x.length;i++)o[2*i]=o[2*i+1]=x[i];return o;},volta=async(r,atraso)=>{const y=await tocar(r,duplo(C.sinal())),m=new Float32Array(y.length/2+atraso);for(let i=0;i<y.length/2;i++)m[i+atraso]=.5*(y[2*i]+y[2*i+1]);return m;};
(async()=>{const x=C.sinal();t('som de teste',x.length===Math.round(C.DUR*44100)&&x.every(v=>Math.abs(v)<=1));const w=C.wav();t('wav',(w.length||w.byteLength||w.size)>x.length*3);
 // distorcao simples, com atraso
 const y=new Float32Array(x.length+211);let p=0;for(let i=0;i<x.length;i++){p+=.4*(Math.tanh(6*x[i])-p);y[i+211]=.5*p;}const c=await C.copia(y,{tocar});t('distorcao: nota',c.nota>=90,c.nota);t('distorcao: atraso',Math.abs(c.atraso-211)<=45,c.atraso);t('tamanhos',c.pre.length===25&&c.cur.length===61&&c.pos.length===57);
 const r=E.conferir({nome:'Teste Copia',motor:'copia',dados:{pre:c.pre,cur:c.cur,pos:c.pos},knobs:[]});await E.nivelar(r);t('cinco knobs',r.knobs.length===5);
 const f=E.montar(r),l=f&&(f.bytes||f),b=l instanceof Uint8Array?l:new Uint8Array(l),z=E.ler(b);t('pacote',z.nome==='Teste Copia'&&z.knobs.length===5,z.nome);t('cabe em 8 KB',z.ocupa<=8192,z.ocupa);t('ha lugar na GP-200',I.lugares('copia',z.ocupa).length>5);t('ha lugar na LT',I.LT.lugares('copia',z.ocupa).length>5);
 const a=C.fatia(x,'prova'),g=await tocar(r,duplo(a)),h=C.roda({pre:c.pre,k:c.cur,c:c.pos},a);let d=0,e=0;const lv=Math.pow(10,r.knobs[3].valor/20);for(let i=2000;i<a.length;i++){d+=(g[2*i]-h[i]*lv)**2;e+=(h[i]*lv)**2;}t('motor igual a conta',d/e<1e-3,d/e);
 const cur=E.conferir(E.curto(r));t('guardar e abrir',JSON.stringify(cur.dados)===JSON.stringify(r.dados));
 // receitas estragadas nunca explodem
 for(const m of [{},{dados:{}},{dados:{pre:c.pre,cur:c.cur,pos:c.pos.slice(1)}},{dados:{pre:c.pre.map(()=>NaN),cur:c.cur,pos:c.pos}},{dados:{pre:c.pre.map(String),cur:c.cur,pos:c.pos}}]){let er=0;try{E.conferir({nome:'X',motor:'copia',...m});}catch(_){er=1;}t('recusa incompleta',er);}
 let s=7;const R=()=>(s=s*16807%2147483647)/2147483647*2-1;for(let q=0;q<3;q++){const k=E.conferir({nome:'Louco',motor:'copia',dados:{pre:c.pre.map(()=>R()*1e9),cur:c.cur.map(()=>R()*1e9),pos:c.pos.map(()=>R()*1e9)}}),o=await tocar(k,duplo(a.subarray(0,44100)));t('nunca sai infinito',o.every(Number.isFinite));}
 // tempo e movimento: usa os motores que ja existem
 const P=n=>E.PRONTOS.find(p=>p.nome===n);for(const [n,q,min] of [['Vai e Volta','eco',85],['Placa de Solo','reverb',80],['Balanco','tremolo',90]]){const k=await C.copia(await volta(P(n),137),{tocar});t(n+': '+q,k.oque===q&&k.nota>=min,k.oque+' '+k.nota);t(n+': receita vale',!!E.montar(E.conferir(k.receita)));}
 for(const [n,v] of [['mudo',new Float32Array(x.length)],['curto',x.slice(0,44100*20)]]){let er=0;try{await C.copia(v,{tocar});}catch(_){er=1;}t('recusa audio '+n,er);}
 console.log('copia: '+ok+' ok, '+bad+' falhas');process.exit(bad?1:0);})();
