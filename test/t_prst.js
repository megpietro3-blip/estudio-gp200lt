// .prst exportado: cabecalho, conteudo e soma. Nao precisa de firmware. uso: node t_prst.js
const C=require('../src/core.js'),fs=require('fs'),cat=new C.Catalog(require('../src/catalog.json'));let f=0,n=0;const ck=(t,c)=>{n++;if(!c){f++;console.log('FALHA',t);}};
const tpl=Uint8Array.from(Buffer.from(fs.readFileSync(__dirname+'/../common/template.txt','utf8').trim(),'base64')),file=C.fromPrst(tpl).data;
const usb=Uint8Array.from(file);usb.set([0,0,4,0,1,0,5,0],0);   // como a pedaleira responde
for(const [k,d] of [['arquivo',file],['pedaleira',usb]]){const p=C.parseData(d);p.name='TESTE';p.tempo=133;const o=C.toPrst(C.buildData(p,cat),tpl),v=new DataView(o.buffer),r=C.fromPrst(o),q=C.parseData(r.data);
  ck(k+' tamanho',o.length===1224);ck(k+' cabecalho igual ao modelo',Buffer.compare(o.slice(0,48),tpl.slice(0,48))===0);ck(k+' MRAP',Buffer.from(o.slice(40,44)).toString()==='MRAP'&&v.getUint32(44,true)===1172);
  ck(k+' final igual ao modelo',Buffer.compare(o.slice(1216,1222),tpl.slice(1216,1222))===0);ck(k+' soma',r.sumOk);ck(k+' conteudo',q.name==='TESTE'&&q.tempo===133&&JSON.stringify(q.blocks)===JSON.stringify(C.parseData(C.buildData(p,cat)).blocks)&&JSON.stringify(q.chain)===JSON.stringify(p.chain));}
console.log(n-f+'/'+n);process.exit(f?1:0);
