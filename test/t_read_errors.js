const assert=require('node:assert/strict');
(async()=>{
 for(const base of ['../src','../gp200/src']){
  const {Pedal}=require(base+'/core'),p=Object.create(Pedal.prototype),alerts=[];
  Object.assign(p,{p:{pc:1},live:true,link:{},q:[],scn:{have:false},job:async(k,f)=>f(),emit:(k,t)=>alerts.push([k,t]),_scNow:async()=>{throw Error('USB')}});
  assert.equal(await p.scPoll(),false);await p.scPoll();
  assert.equal(alerts.length,1);assert.match(alerts[0][1],/USB/);
  const err=p._scNow;p._scNow=async()=>({have:false});await p.scPoll();p._scNow=err;await p.scPoll();assert.equal(alerts.length,2);
  if(p._scenes){p.has=()=>true;p._snap=err;await assert.rejects(p._scenes(),/USB/)}
  console.log(base,'falha, aviso único e recuperação OK');
 }
})();
