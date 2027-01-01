const assert=require('node:assert/strict'),{Pedal}=require('../src/core');
(async()=>{
 const p=Object.create(Pedal.prototype);
 Object.assign(p,{link:{},gen:1,live:false,p:{pc:1},_load:async()=>{p.live=true;return p.p={pc:2}}});
 await assert.rejects(p._saveError(Error('ack'),1,p.p),e=>e.message.startsWith('ack.'));
 assert.equal(p.isLive,true);assert.equal(p.p.pc,2);
 p.live=false;p._load=async()=>{throw Error('USB')};
 await assert.rejects(p._saveError(Error('ack'),1),/USB/);
 assert.equal(p.isLive,false);
 await assert.rejects(p._saveError(Error('ack'),0),e=>e.message==='ack');
 console.log('LT: releitura, erro USB e troca de conexão OK');
 const {Pedal:GP,fromPrst}=require('../gp200/src/core');
 const tpl=Buffer.from(require('node:fs').readFileSync(__dirname+'/../common/template.txt','utf8').trim(),'base64');
 const data=fromPrst(tpl).data,gp=Object.create(GP.prototype);
 Object.assign(gp,{link:{},gen:1,live:false,p:{pc:1},job:async(_,f)=>f(),_need(){},
   _write:async()=>{throw Error('ack')},_load:async()=>{gp.live=true;return gp.p={pc:2}}});
 await assert.rejects(gp.save(1,{data}),e=>e.message.startsWith('ack.'));
 assert.equal(gp.isLive,true);assert.equal(gp.p.pc,2);
 gp.live=false;gp._load=async()=>{throw Error('USB')};
 await assert.rejects(gp.save(1,{data}),/USB/);
 assert.equal(gp.isLive,false);
 console.log('GP-200: releitura e erro USB OK');
})();
