const {C,U,M,t,boot,liveOf,same,done,mkCat,sleep}=require('./lib.js');
process.on('unhandledRejection',e=>{console.log('REJEITADO',e.stack);process.exit(3);});
(async()=>{
 let {m,cat,ped,l}=await boot();const clean=n=>{t(n+': sim sem erro',!m.bad.length,m.bad.slice(0,3));t(n+': guarda sem recusa',!ped.guard.refused.length,ped.guard.refused.slice(0,3));m.bad.length=0;ped.guard.refused.length=0;};
 t('leu',!!ped.p&&ped.isLive,ped.p&&ped.p.name);t('igual',same(ped,liveOf(m)));t('mx',ped.mx&&ped.abOk&&ped.has('namw')&&cat.peq);clean('conexao');
 // codigos de modelo: nosso catalogo x cliente da especificacao
 {let n=0,b=0;for(let k=0;k<11;k++)for(let f=0;f<12;f++)for(let i=0;i<=cat.count(f);i++){const id=cat.enc(k,f,i)>>>0,w=m.who(k,id),d=cat.dec(k,id);n++;let e;try{e=m.res.encode(k,f,i);}catch(x){e=-1;}if(e!==id||!w||w.f!==f||w.i!==i||!d||d.f!==f||d.i!==i||!!d.none!==!!w.none){if(b++<3)console.log(k,f,i,id.toString(16),e.toString(16),w&&[w.f,w.i],d);}else if(!d.none){const p=cat.model(f,i).p;for(const q of p){const z=w.p.find(y=>y.index===q.s);if(!z&&!(k===10&&q.s>=13))b++;}}}t('codigos '+n,b===0,b);}
 // troca de tudo por tudo (amostra) e parametros
 let sw=0;for(let k=0;k<11;k++)for(let f=0;f<12;f++){const i=f===11?k:(k*7+f)%cat.count(f);const r=await ped.swap(k,f,i);if(!r.ok&&r.why!=='nam2'){t('troca '+k+' '+f+' '+i,false,r);continue;}sw++;if(r.ok&&!same(ped,liveOf(m)))t('troca igual '+k+' '+f+' '+i,false,[ped.p.blocks[k],C.parseData(liveOf(m)).blocks[k]]);if(r.ok){const mm=ped.info(k).m;for(const q of mm.p.slice(0,3)){ped.setParam(k,q.s,q.mx);}await ped.idle();}const n=await ped.swap(k,f,cat.count(f));t('vazio '+k+' '+f,n.ok,n);}
 t('trocas',sw===132,sw);await ped.idle();t('igual depois de trocas',same(ped,liveOf(m)));clean('trocas');
 // numeros, textos, cadeia
 for(const [a,b] of [['pvol',77],['tempo',133],['style',9],['send',11],['ret',12],['mode',1],['pan',-55]])ped.setNum(a,b);ped.setText('name','Ola Mundo');ped.setText('author','eu');ped.setText('note','um texto de quarenta letras aqui dentro ok');await ped.idle();t('numeros',same(ped,liveOf(m)),[ped.p.pvol,C.parseData(liveOf(m)).pvol]);t('nome',C.parseData(liveOf(m)).name==='Ola Mundo');
 ped.setChain([3,0,1,2,4,5,6,7,8,9,10],2,7);await ped.idle();t('cadeia',same(ped,liveOf(m)));clean('numeros');
 // EXP, acesso rapido, CTRL
 await ped.swap(0,2,1);const pr=ped.info(0).m.p[0];ped.setExp(1,0,pr.s,10,90);ped.setExp(4,0xFF,0);ped.setQuick(0,0,pr.s);ped.setQuick(1,11,0);ped.setQuick(2,12,0);ped.setCtrlBlocks(2,0x0F);ped.setCtrl(3,1,5);await ped.idle();await sleep(20);{const z=C.parseData(liveOf(m));t('exp',z.exp[1].mod===0&&z.exp[1].par===pr.s&&z.exp[1].min===10&&z.exp[1].max===90,z.exp[1]);t('quick',z.quick[0].mod===0&&z.quick[1].mod===11&&z.quick[2].mod===12,z.quick);t('ctrl',(z.ctrl[2].mask&0x7FF)===0x0F&&z.ctrl[3].mask===5,z.ctrl);t('tudo igual',same(ped,liveOf(m)));}clean('controles');
 // A/B
 t('liga ab',ped.setAB(C.abStart(ped.p)));await ped.idle();let a=C.abGet(C.parseData(liveOf(m)));t('ab na pedaleira',!!a,a);for(let g=0;g<4;g++)for(const k of [2,7,5]){const r=C.abMove(ped.p,ped.ab(),k,g,0);t('move '+k+' '+g,ped.setAB(r.st,r.chain));await ped.idle();t('igual ab '+k+' '+g,same(ped,liveOf(m)));}
 for(const x of [{blend:0},{blend:100},{blend:37.5},{align:-32},{align:32},{invert:1},{panA:-100},{panB:100}]){t('ab '+JSON.stringify(x),ped.setAB(Object.assign({},ped.ab(),x)));await ped.idle();const z=C.abGet(C.parseData(liveOf(m)));for(const q in x)t('ab valor '+q,z[q]===x[q],z);}
 t('blend 101 recusado',!ped.setAB(Object.assign({},ped.ab(),{blend:101})));t('igual fim ab',same(ped,liveOf(m)));clean('ab');
 // salvar no mesmo slot = STORE, preserva scenes; em outro = troca completa
 const abs=JSON.stringify(ped.ab()),pc=ped.p.pc;let r=await ped.save(pc);t('store',r.ok&&m.stores===1&&!m.replaces,r);t('guardado',C.sig(C.parseData(await (async()=>{const b=new Uint8Array(1176);b.set([1,0,4,0,1,0,pc,0]);b.set(m.slots[pc],8);return b;})()))===C.sig(ped.p));
 r=await ped.save(200);t('salvar em 200',r.ok&&m.replaces===1&&m.cur===200,[r,m.cur,m.replaces]);t('ab junto',JSON.stringify(ped.ab())===abs,ped.ab());t('igual 200',same(ped,liveOf(m)));clean('salvar');
 r=await ped.save(0);t('salvar em 0',r.ok&&m.cur===0,r);clean('salvar 0');
 await ped.select(5);t('scenes vistas',(await ped.scenes()).bank,await ped.scenes());await ped.select(6);t('sem scenes',!(await ped.scenes()).bank);clean('scenes');
 // desligar o A/B
 await ped.select(200);t('desliga',ped.setAB(null));await ped.idle();t('desligado',!C.abGet(C.parseData(liveOf(m)))&&same(ped,liveOf(m)));clean('desliga');
 // ajustes
 await ped.readGlobals();for(const id in C.G.SET){const [lo,hi]=C.G.SET[id];for(const v of [lo,hi]){try{await ped.setGlobal(+id,v);}catch(e){t('ajuste '+id+' '+v,false,e.message);}t('valor '+id,ped.glob.g[id]===v,ped.glob.g[id]);}}
 for(const id in C.G.EQ){const [lo,hi]=C.G.EQ[id];for(const v of [lo,hi]){try{await ped.setEq(+id,v);}catch(e){t('eq '+id+' '+v,false,e.message);}}}
 for(let k=0;k<3;k++)for(const s of C.G.SLOTS)await ped.setFs(k,s,(s+k*3)%27);t('chaves',ped.glob.fs[2][19]===(19+6)%27,ped.glob.fs);
 const g1=JSON.parse(JSON.stringify(ped.glob));await ped.setGlobal(1,3);await ped.setEq(8,440);await ped.setFs(1,3,2);const rr=await ped.restoreGlobals(g1);await ped.readGlobals();t('volta ajustes',JSON.stringify(ped.glob.g)===JSON.stringify(g1.g)&&JSON.stringify(ped.glob.fs)===JSON.stringify(g1.fs),rr);
 for(const [a,b] of [['pat',99],['vol',33],['bpm',200],['play',1]])ped.setDrum(a,b);await ped.idle();const d=await ped.readDrum();t('bateria',d.pat===99&&d.vol===33&&d.bpm===200&&!!d.play,d);clean('ajustes');
 // arquivos
 {const f=C.toPrst(C.buildData(ped.p,cat),ped.fmt);t('prst tamanho',f.length===1224);const V=new DataView(f.buffer);t('prst marcas',Buffer.from(f.slice(0,4)).toString()==='TSRP'&&Buffer.from(f.slice(40,44)).toString()==='MRAP'&&V.getUint32(44,true)===1172&&V.getUint32(36,true)===1172,[V.getUint32(36,true),V.getUint32(44,true)]);t('prst volta',C.sig(C.parseData(C.fromPrst(f).data))===C.sig(ped.p));}
 // mudanca feita na pedaleira
 ped.dirty=false;M.dv(m.at(m.live,2)).setUint16(4,42,true);await ped.poll();t('poll ve mudanca',ped.p.pvol===42,ped.p.pvol);m.select(9);await sleep(200);await ped.idle();t('troca no pe',ped.p.pc===9,ped.p.pc);clean('poll');
 console.log('mensagens',m.log.length);
 // portas
 const ports=(...n)=>{const o=new Map(),i=new Map();n.forEach((x,k)=>{o.set(k,{id:'o'+k,name:x});i.set(k,{id:'i'+k,name:x});});return {inputs:i,outputs:o};};const fp=(...n)=>{try{const r=C.findPorts(ports(...n));return r.out.name;}catch(e){return e.code;}};
 t('porta lt',fp('GP-200LT')==='model',fp('GP-200LT'));t('porta jr',fp('GP-200JR')==='model');t('porta mac',fp('Outro','GP-200')==='GP-200');t('nenhuma',!/GP/.test(fp('Outro')),fp('Outro'));console.log(fp('GP-200','GP-200'),fp('GP-200','GP-200LT'));
 done();})().catch(e=>{console.log('ERRO',e.stack);process.exit(2);});
