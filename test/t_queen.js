const assert=require('node:assert/strict');
(async()=>{
for(const dir of ['src','gp200/src']){
 const C=require('../'+dir+'/core'),T=require('../common/engine/timbre'),E=require('../common/engine/efeito'),cat=new C.Catalog(require('../'+dir+'/catalog.json'));
 const pedido='Solo de Bohemian Rhapsody', t=T.local(cat,pedido);
 assert.equal(t.blocos.some(b=>b.f===8||b.f===9),false);
 assert.ok(t.blocos.some(b=>b.f===3&&/Foxy 30/.test(b.m.n)));
 const p=C.parseData(C.fromPrst(T.branco()).data);
 T.montar(cat,p,t,true); assert.equal(C.parseData(C.buildData(p,cat)).pvol,25);
 const raw={nome:'Queen Solo',blocos:[{tipo:'AMP',modelo:'Foxy 30N',ajustes:'Volume=99'},{tipo:'EQ',modelo:'Guitar EQ 1',ajustes:'Level=1'},{tipo:'DLY',modelo:'Pure',ajustes:''},{tipo:'RVB',modelo:'Hall',ajustes:''}]};
 const tone=s=>T.respeita(cat,T.conferir(cat,raw,s),s);
 const b=tone(pedido).blocos;
 assert.equal(b.find(x=>x.f===6).fl[b.find(x=>x.f===6).m.p.find(q=>/^Volume$/.test(q.n)).s],50);
 assert.ok(!b.some(x=>x.f>=8));
 assert.ok(!tone('solo sem delay nem reverb').blocos.some(x=>x.f>=8));
 assert.ok(tone(pedido+' com delay').blocos.some(x=>x.f===8));
 assert.ok(!tone(pedido+' com delay').blocos.some(x=>x.f===9));
 assert.ok(tone('solo ambient com reverb').blocos.some(x=>x.f===9));
 assert.equal((await E.local('drive com sustain')).motor,'pedal');
 assert.equal((await E.local('fuzz rasgado com oitava acima')).nome,'Fuzz Oitavado');
 let chamadas=0;
 const busca=async()=>{chamadas++;return {ok:true,json:async()=>({texto:JSON.stringify(E.PRONTOS.find(p=>p.nome==='Cola'))})}};
 const drive=await E.pedir({pedido:'drive com timbre do Brian May',servidor:'https://s.test',buscar:busca});
 assert.equal(chamadas,2); assert.ok(drive.pecas.some(p=>p.t==='distorcao')); assert.ok(drive.pecas.some(p=>p.t==='compressor')); assert.ok(drive.avisos.some(a=>/drive/i.test(a)));
 assert.ok(E.montar(drive).length>1040);
 // Teste sem MIDI: preset cheio, recusa, escolha de outro bloco e cancelamento.
 const app=require('fs').readFileSync(require('path').join(__dirname,'..',dir,'app.js'),'utf8');
 const trecho=app.slice(app.indexOf('async function fxUsa('),app.indexOf('const FX=EFEITOTELA'));
 const trocas=[], escolhas=[0,1,null], preset={pc:1,chain:[0,1],blocks:[{id:7,on:false},{id:8,on:false}]};
 const ped={p:preset,mx:true,info:k=>({none:false,d:{f:k,i:8},m:{n:'Original'}}),setBypass:k=>{preset.blocks[k].on=true}};
 const ctx={ped,cat,free:()=>true,allowed:()=>true,MODS:['PRE','WAH'],esc:x=>x,pick1:()=>{},ask:async()=>true,dlg:async()=>escolhas.shift(),
   change:async k=>{trocas.push(k);return k===0?{ok:false,why:'mem'}:{ok:true}}};
 const usar=require('vm').runInNewContext(trecho+';fxUsa',ctx);
 await usar(2,1); await usar(2,1);
 assert.deepEqual(trocas,[0,1]); assert.equal(preset.blocks[0].on,false); assert.equal(preset.blocks[1].on,true);
 const fonte=require('fs').readFileSync(require('path').join(__dirname,'..',dir,'engine','efeitotela.js'),'utf8');
 const inst=fonte.slice(fonte.indexOf('async function instala('),fonte.indexOf('function pesados('));
 const IN=dir==='src'?require('../common/engine/instala.js').LT:require('../common/engine/instala.js');
 const bytes=E.montar(drive), info=E.ler(bytes), vagas=IN.lugares(drive.motor,info.ocupa);
 const escolha=vagas[1], emUso=vagas[0];let gravado,backup;
 const x={ped:{isLive:true,fx:true,p:{blocks:[{}]},info:()=>({d:emUso})},lugares:dir==='src'?IN:null,
   ocupado:()=>false,toast:msg=>{throw Error(msg)},ls:{set:(k,v)=>{backup=v}},
   dlg:async o=>{if(!o.collect)return null;assert.ok(!o.html.includes('value="'+emUso.k+'"'));return o.collect({querySelector:()=>({value:escolha.k,checked:true})})},
   grava:async(k,b,o)=>{assert.equal(o.receita,drive); assert.equal(o.onde,escolha.k);assert.equal(k,escolha.k);gravado=b;return null}};
 const instalar=require('vm').runInNewContext(inst+';instala',{x,E,IN,own:()=>[],esc:s=>s,nomeLugar:v=>v.k});
 await instalar(drive.nome,bytes,drive.motor,drive);
 assert.equal(backup.nome,drive.nome);assert.deepEqual(gravado,bytes);
 assert.ok(E.ler(gravado).ocupa<=escolha.cabe);
 let n=0;
 const google=async(u,x)=>{
   const body=JSON.parse(x.body); n++;
   if(body.tools) return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'Vox AC30 reference'}]},groundingMetadata:{groundingChunks:[{web:{title:'Studio',uri:'https://example.org'}}]}}]})};
   assert.ok(body.contents[0].parts[0].text.includes('Vox AC30 reference'));
   return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(raw)}]}}]})};
 };
 const pesquisado=await T.pedir({cat,pedido,chave:'teste',pesquisar:true,buscar:google});
 assert.equal(n,2); assert.ok(pesquisado.avisos.some(a=>a.includes('Studio')));
 console.log(dir,'OK');
}
})().catch(e=>{console.error(e);process.exitCode=1});
