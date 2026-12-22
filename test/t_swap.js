const {Mock,P}=require('./mock.js');const C=require('../src/core.js'),U=require('../src/engine/gp200usb.js');const cat=new C.Catalog(require('../src/catalog.json'));
let pass=0,fail=0;const ck=(n,c,x)=>{if(c)pass++;else{fail++;if(fail<25)console.log('FALHA',n,x===undefined?'':JSON.stringify(x));}};
const fast=ms=>new Promise(r=>setTimeout(r,ms>=400?Math.min(ms,60):0));
async function mk(o={}){const m=new Mock(Object.assign({nams:3},o));const L=new U.MidiLink({sleep:fast,chunkDelay:0});L.attach(m.access());L.select(L.findGp200());await L.open();const p=new C.Pedal(cat,{sleep:fast,gap:0,selMs:0,extMs:0});await p.attach(L);p.namEmpty=i=>i>=3;await p.load();return {m,L,p};}
function same(m,p,tag){const d=C.parseData(Uint8Array.from(m.edit()));for(let k=0;k<11;k++){const a=p.p.blocks[k],b=d.blocks[k],s=m.state(k),x=cat.dec(k,b.id);ck(tag+' id '+k,a.id===b.id,[k,a.id.toString(16),b.id.toString(16)]);ck(tag+' map '+k,x&&s.map===x.f&&s.idx===x.i,[k,s.map,s.idx,x]);ck(tag+' on '+k,a.on===b.on,k);const md=x&&cat.model(x.f,x.i);if(md)for(const q of md.p)ck(tag+' par '+k+'.'+q.s,Math.abs(a.fl[q.s]-b.fl[q.s])<1e-3,[k,q.s,a.fl[q.s],b.fl[q.s]]);}ck(tag+' chain',d.chain.join()===p.p.chain.join());return d;}
module.exports={mk,same,ck,cat,C,U,P,res:()=>({pass,fail})};
if(require.main===module)(async()=>{const part=process.argv[2]||'a';const t0=Date.now();const {m,p}=await mk();ck('carregou',p.p.pc===0);same(m,p,'inicio');
  if(part==='a'||part==='b'){ // cada bloco x cada familia x primeiro/meio/ultimo/Vazio + parametro ; volta ao nativo
    const ks=(part==='a'?[0,1,2,3,4]:[6,7,8,9,10]);const why={};
    for(const k of ks){for(let f=0;f<12;f++){const n=cat.count(f);for(const i of [...new Set([0,n>>1,f===11?2:n-1,n])]){
        const r=await p.swap(k,f,i);why[r.ok?'ok':r.why]=(why[r.ok?'ok':r.why]||0)+1;ck('resposta',r.ok||r.why==='mem',[k,f,i,r]);const s=m.state(k);if(r.ok)ck('firmware tem o pedido',s.map===f&&s.idx===i,[k,f,i,s.map,s.idx]);
        const md=p.info(k).m;if(md&&md.p.length){const q=md.p[md.p.length-1],v=q.mn+(q.mx-q.mn)/2;ck('param aceito',p.setParam(k,q.s,v));await p.idle();ck('param chegou',Math.abs(m.state(k).par[q.s]-p.p.blocks[k].fl[q.s])<1e-3,[k,f,i,q.s,m.state(k).par[q.s],p.p.blocks[k].fl[q.s]]);}else ck('Vazio recusa param',p.setParam(k,0,1)===false);
        same(m,p,'troca '+[k,f,i]);}}
      // mesmo indice em outro tipo, trocado->trocado, volta
      for(const [f,i] of [[4,1],[9,1],[1,1],[7,1],[k,1<cat.count(k)?1:0],[8,cat.count(8)],[k,0]]){const r=await p.swap(k,f,i);ck('mesmo indice',r.ok||r.why==='mem',r);if(r.ok)ck('mesmo indice fw',m.state(k).map===f&&m.state(k).idx===i,[k,f,i,m.state(k).map,m.state(k).idx]);same(m,p,'mi '+[k,f,i]);}
      await p.load();}
    console.log('respostas',why);}
  if(part==='c'){ // bloco CAB: grava o preset
    let r=await p.swap(5,5,10);ck('cab nativo ao vivo',r.ok&&!r.saved,r);r=await p.swap(5,9,3);ck('pede permissao',!r.ok&&r.why==='save',r);const st0=Buffer.from(m.stored(0));
    const cnt={};for(let f=0;f<12;f++){const n=cat.count(f);for(const i of [...new Set([0,n>>1,f===11?2:n-1,n])]){r=await p.swap(5,f,i,{allowSave:true});cnt[r.ok?'ok':r.why]=(cnt[r.ok?'ok':r.why]||0)+1;ck('cab '+[f,i],r.ok||r.why==='mem',r);if(r.ok){ck('fw cab',m.state(5).map===f&&m.state(5).idx===i,[f,i,m.state(5).map,m.state(5).idx]);}
      const md=p.info(5).m;if(md){const q=md.p[0];p.setParam(5,q.s,q.mx);await p.idle();ck('cab param',Math.abs(m.state(5).par[q.s]-q.mx)<1e-3,[f,i]);}same(m,p,'cab '+[f,i]);}}
    console.log('cab',cnt);r=await p.swap(5,5,4,{allowSave:true});ck('volta a cab nativa',r.ok,r);
    // gravar em outro slot e reler
    await p.swap(8,9,2);p.setText('name','Teste ção');const w=await p.save(77);ck('save 77',w.ok,w.bad);const s=C.parseData(Uint8Array.from(m.stored(77)));ck('nome',s.name==='Teste cao',s.name);ck('bloco gravado',s.blocks[8].id===cat.enc(8,9,2));ck('ativo 77',m.cur()===77&&p.p.pc===77);same(m,p,'salvo');await p.select(3);same(m,p,'sel3');await p.select(77);same(m,p,'sel77');ck('persistiu',p.p.blocks[8].id===cat.enc(8,9,2));}
  if(part==='d'){ // recusas, avisos, perdas
    await p.swap(3,11,0);let r=await p.swap(2,11,1);ck('segundo NAM',!r.ok&&r.why==='nam2'&&r.at===3,r);p.namEmpty=null;const ne=p._namClash;p._namClash=()=>null;r=await p.swap(2,11,1);ck('segundo NAM (firmware)',!r.ok&&['mem','lost'].includes(r.why),r);same(m,p,'2nam');p._namClash=ne;p.namEmpty=i=>i>=3;
    r=await p.swap(3,3,5);r=await p.swap(2,11,1);ck('NAM mudou de bloco',r.ok,r);same(m,p,'mvnam');await p.load(0);
    let mem=null;const sn=cat.f[3].models.findIndex(q=>q.snap===0);for(const k of [0,1,2,4,6,7,8]){for(const f of [3,8]){r=await p.swap(k,f,f===3?sn:21);if(!r.ok){mem=r;same(m,p,'recusa '+[k,f]);}}}ck('memoria cheia aconteceu',mem&&mem.why==='mem',mem);
    await m.o.e.call(0xa2c0,[0]);await p.load(0);
    m.dropConf=1;r=await p.swap(7,7,9);ck('confirmacao perdida, relido',r.ok,r);same(m,p,'conf1');m.dropConf=9;r=await p.swap(7,9,1);m.dropConf=0;same(m,p,'conf9');
    m.panelSwap(8,cat.enc(8,8,4));await fast(5);await p.idle();await fast(5);await p.idle();same(m,p,'painel');ck('painel visto',p.p.blocks[8].id===cat.enc(8,8,4));
    m.loadPreset(12);for(let i=0;i<20;i++){await fast(1);}await p.idle();ck('troca de preset no pedal',p.p.pc===12,p.p.pc);same(m,p,'pc12');
    // cliques rapidos
    const js=[];for(let i=0;i<12;i++)js.push(p.swap(6+i%3,i%2?9:7,i%5));const rs=await Promise.all(js);await p.idle();same(m,p,'cliques');for(let i=0;i<60;i++)p.setParam(0,p.info(0).m.p[0].s,i);await p.idle();same(m,p,'knob');
    // desconexao no meio da gravacao
    await p.select(20);const b=Buffer.from(m.stored(20));m.dieAfter=m.nTx+3;let err=null;const old=p.L.x;try{const w=p.save(20,{});p.link.onchange=()=>p.detach();await w;}catch(e){err=e;}ck('erro claro',!!err,err&&err.message);console.log('desconexao:',err&&err.code,err&&err.message);ck('gravado intacto',b.equals(m.stored(20)));
    m.replug();const L2=new U.MidiLink({sleep:fast,chunkDelay:0});L2.attach(m.access());L2.select('out');await L2.open();await p.attach(L2);await p.load();same(m,p,'reconectou');
    // preset com codigo desconhecido / quebrado
    const raw=Uint8Array.from(m.stored(30));const dv=new DataView(raw.buffer);dv.setUint32(0x78+72*2+8,0xE9FF1234,true);dv.setUint32(0x78+72*4+8,0x77777777,true);dv.setFloat32(0x78+72*3+12,NaN,true);const q=C.parseData(raw);const out=C.buildData(q,cat);const od=new DataView(out.buffer);ck('NaN trocado',Number.isFinite(od.getFloat32(0x78+72*3+12,true)));ck('desconhecido nao quebra',cat.dec(2,0xE9FF1234)===null&&cat.dec(4,0x77777777)===null);
    let w;try{w=await p.save(31,{data:out});}catch(e){w=e;}console.log('codigo desconhecido gravado ->',w.ok,w.bad,w.message||'');await p.load();const dd=C.parseData(Uint8Array.from(m.edit()));console.log('  bloco 2/4 na pedaleira:',dd.blocks[2].id.toString(16),dd.blocks[4].id.toString(16));
    for(const bad of [new Uint8Array(10),raw.slice(0,1175)]){let x=0;try{C.parseData(bad);}catch(e){x=1;}ck('tamanho recusado',x);}const z=raw.slice();z[0x78+72*3+4]=200;let x=0;try{C.parseData(z);}catch(e){x=1;}ck('bloco 200 recusado',x);}
  ck('porteiro nao recusou nada',p.guard.refused.length===0,p.guard.refused.slice(0,3));ck('nada proibido enviado',m.badIn.length===0,m.badIn.slice(0,5));ck('firmware sem erro',m.errs.length===0,m.errs.slice(0,3));m.save();console.log('parte',part,JSON.stringify({pass,fail}),((Date.now()-t0)/1000).toFixed(1)+'s');process.exit(fail?1:0);})().catch(e=>{console.log('EXC',e);process.exit(2);});
