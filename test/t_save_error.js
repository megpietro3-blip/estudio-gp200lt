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
})();
