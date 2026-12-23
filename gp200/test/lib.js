const C=require('../src/core.js'),fs=require('fs'),M=require('./sim.js');const U=C.U;
const T={ok:0,bad:[]};const t=(n,c,x)=>{if(c)T.ok++;else{T.bad.push(n);console.log('FALHA',n,x!==undefined?JSON.stringify(x).slice(0,400):'');}};
const mkCat=()=>new C.Catalog(JSON.parse(fs.readFileSync(__dirname+'/../src/catalog.json')));
async function boot(o={},po={}){await M.load();const m=new M.Sim(o),cat=mkCat(),ped=new C.Pedal(cat,Object.assign({gap:2,selMs:4,fragMs:0,stMs:4,extMs:60},po)),l=new U.MidiLink({loose:true}),acc=m.access(o.port||'GP-200');l.attach(acc);const io=C.findPorts(acc);l.out=io.out;l.inp=io.inp;await l.open();await ped.attach(l);await ped.load();return {m,cat,ped,l};}
const liveOf=m=>{const b=new Uint8Array(1176);b.set([0,0,4,0,0,0,m.cur,0]);b.set(m.live,8);return b;};
const same=(ped,b)=>{const a=ped.p,z=C.parseData(b);return C.sig(a)===C.sig(z);};
const done=()=>{console.log('passou '+T.ok+', falhou '+T.bad.length);process.exit(T.bad.length?1:0);};
module.exports={C,U,M,t,T,boot,liveOf,same,done,mkCat,sleep:ms=>new Promise(r=>setTimeout(r,ms))};
