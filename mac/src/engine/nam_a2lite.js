/* ==== validador/codificador NAM A2 Lite (12_1843175.js, sem alteracoes): exporta REXXELNamModels ==== */
/* NAM A2 Lite .nam validation and Goaltoday NAM1 bank encoding.
 * Format recovered from the supplied Custom_Firmware_0.6.3.html.
 * No GP-200 addresses or whole-firmware hashes are used here: the LT port owns
 * its relocated bank and container checksum. The engine consumes variant 1.
 */
(function(root) {
  'use strict';
  const CONFIG = {"layers":[{"input_size":1,"condition_size":1,"head":{"out_channels":1,"kernel_size":16,"bias":true},"channels":3,"kernel_sizes":[6,6,6,6,6,6,6,6,6,6,6,6,6,6,15,15,6,6,6,6,6,6,6],"dilations":[1,3,7,17,41,101,239,1,3,7,17,41,101,239,1,13,1,3,7,17,41,101,239],"activation":[{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01},{"type":"LeakyReLU","negative_slope":0.01}],"bottleneck":3,"head1x1":{"active":false,"out_channels":1,"groups":1},"layer1x1":{"active":true,"groups":1},"groups_input":1,"groups_input_mixin":1,"conv_pre_film":{"active":false,"shift":true,"groups":1},"conv_post_film":{"active":false,"shift":true,"groups":1},"input_mixin_pre_film":{"active":false,"shift":true,"groups":1},"input_mixin_post_film":{"active":false,"shift":true,"groups":1},"activation_pre_film":{"active":false,"shift":true,"groups":1},"activation_post_film":{"active":false,"shift":true,"groups":1},"layer1x1_post_film":{"active":false,"shift":true,"groups":1},"head1x1_post_film":{"active":false,"shift":true,"groups":1},"gating_mode":["none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none","none"],"secondary_activation":[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],"slimmable":null}],"head":null};
  const SLOTS = 32, RECORD_BYTES = 7552, WEIGHTS = 1871, DATA_END = 7548;
  const kernels = [...Array(14).fill(6),15,15,...Array(7).fill(6)];
  const ensure = (ok, message) => { if (!ok) throw new Error(message); };
  function equal(a,b) {
    if (a === b) return true;
    if (a === null || b === null || typeof a !== typeof b || typeof a !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const ka=Object.keys(a).sort(), kb=Object.keys(b).sort();
    return ka.length===kb.length && ka.every((k,i)=>k===kb[i] && equal(a[k],b[k]));
  }
  function f32(v,label) {
    ensure(typeof v==='number' && Number.isFinite(v),`${label}: se requiere un nÃºmero finito.`);
    const n=Math.fround(v); ensure(Number.isFinite(n),`${label}: fuera de rango float32.`); return n;
  }
  function validateLite(model) {
    ensure(model && typeof model==='object' && !Array.isArray(model),'El archivo no contiene un modelo NAM.');
    ensure(model.architecture==='WaveNet','Se requiere un NAM WaveNet A2 Lite.');
    ensure(model.sample_rate===48000,'Este motor admite modelos NAM de 48.000 Hz.');
    ensure(model.config && typeof model.config==='object' && !Array.isArray(model.config),'Falta la configuraciÃ³n NAM.');
    const cfg={...model.config}, scale=f32(cfg.head_scale,'head_scale'); delete cfg.head_scale;
    ensure(equal(cfg,CONFIG),'La arquitectura no coincide con A2 Lite: capas, canales, activaciones o conexiones.');
    ensure(scale>0,'head_scale debe ser positivo.');
    ensure(Array.isArray(model.weights) && model.weights.length===WEIGHTS,'A2 Lite requiere exactamente 1.871 pesos.');
    const weights=model.weights.map((v,i)=>f32(v,`Peso ${i}`));
    ensure(weights[1870]>0 && Math.abs(scale-weights[1870])<=1e-6*Math.max(Math.abs(scale),Math.abs(weights[1870])),'head_scale no coincide con el Ãºltimo peso.');
    return {weights, scale, model, submodelIndex:null};
  }
  function validate(model) {
    ensure(model && typeof model==='object' && !Array.isArray(model),'El archivo no contiene un modelo NAM.');
    if (model.architecture!=='SlimmableContainer') return validateLite(model);
    ensure(Array.isArray(model.config?.submodels),'El contenedor no contiene submodelos.');
    const matches=[];
    model.config.submodels.forEach((s,i)=>{ try { matches.push({...validateLite(s.model),submodelIndex:i}); } catch (_) {} });
    ensure(matches.length===1,matches.length?'El contenedor tiene mÃ¡s de un A2 Lite compatible.':'El contenedor no tiene un A2 Lite compatible a 48 kHz.');
    return matches[0];
  }
  function ordered(weights,variant=1) {
    ensure(Array.isArray(weights) && weights.length===WEIGHTS,'Cantidad incorrecta de pesos.');
    ensure(variant===0 || variant===1,'Variante de motor incorrecta.');
    const out=weights.slice(0,3); let at=3;
    for(const k of kernels) {
      if(variant===0) for(let t=0;t<k;t++) for(let o=0;o<3;o++) for(let i=0;i<3;i++) out.push(weights[at+(o*3+i)*k+t]);
      else for(let t=0;t<k;t++) for(let i=0;i<3;i++) for(let o=0;o<3;o++) out.push(weights[at+(o*3+i)*k+t]);
      at+=9*k;
      if(variant===0) out.push(...weights.slice(at,at+18));
      else { out.push(...weights.slice(at,at+6)); for(let i=0;i<3;i++) for(let o=0;o<3;o++) out.push(weights[at+6+o*3+i]); out.push(...weights.slice(at+15,at+18)); }
      at+=18;
    }
    if(variant===0) out.push(...weights.slice(at));
    else { for(let t=0;t<16;t++) for(let i=0;i<3;i++) out.push(weights[at+i*16+t]); out.push(...weights.slice(at+48)); }
    ensure(out.length===WEIGHTS,'Error al ordenar los pesos.'); return out;
  }
  function sourceOrder(weights,variant=1) {
    // An explicit permutation makes the inverse unambiguous and independently
    // testable with all 1,871 distinct index values.
    const permutation=ordered(Array.from({length:WEIGHTS},(_,i)=>i),variant), out=Array(WEIGHTS);
    ensure(weights.length===WEIGHTS,'Cantidad incorrecta de pesos.');
    permutation.forEach((original,packed)=>{out[original]=weights[packed];}); return out;
  }
  function bytesView(value) {
    if(value instanceof Uint8Array) return value;
    if(value instanceof ArrayBuffer) return new Uint8Array(value);
    ensure(false,'Se requiere un ArrayBuffer o Uint8Array.');
  }
  function slotIndex(slot) { ensure(Number.isInteger(slot) && slot>=0 && slot<SLOTS,'La posiciÃ³n NAM debe estar entre 0 y 31.'); }
  function validName(name) {
    ensure(typeof name==='string' && name.length>=1 && name.length<=16 && !/[^A-Za-z0-9 _-]/.test(name) && name.trim(),'El nombre debe tener entre 1 y 16 letras ASCII, nÃºmeros, espacios, guiones o guiones bajos.'); return name;
  }
  function crc32(value) {
    const bytes=bytesView(value); let c=0xffffffff;
    for(const x of bytes) { c^=x; for(let j=0;j<8;j++) c=(c>>>1)^((0-(c&1))&0xedb88320); } return (~c)>>>0;
  }
  function blank() { return new Uint8Array(RECORD_BYTES); }
  function parseRecord(value,slot) {
    slotIndex(slot); const bytes=bytesView(value); ensure(bytes.length===RECORD_BYTES,'TamaÃ±o incorrecto de registro NAM.');
    if(bytes.every(v=>v===0)) return null;
    const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    ensure(v.getUint32(0,true)===0x314d414e && v.getUint32(4,true)===slot && v.getUint32(12,true)===0x41324c31,'Registro NAM1 incompatible o posiciÃ³n incorrecta.');
    const raw=bytes.subarray(16,48), end=raw.indexOf(0);
    ensure(end>=1 && end<=16 && raw.subarray(end).every(v=>v===0),'Nombre NAM incorrecto.');
    const name=validName(String.fromCharCode(...raw.subarray(0,end)));
    ensure(bytes.subarray(48,64).every(v=>v===0) && bytes.subarray(DATA_END).every(v=>v===0),'VersiÃ³n de registro NAM desconocida.');
    const crc=crc32(bytes.subarray(64,DATA_END)); ensure(crc===v.getUint32(8,true),'CRC de los pesos NAM incorrecto.');
    for(let i=0;i<WEIGHTS;i++) ensure(Number.isFinite(v.getFloat32(64+4*i,true)),`Peso ${i} no finito.`);
    ensure(v.getFloat32(7544,true)>0,'head_scale debe ser positivo.');
    return {name,crc,slot,id:(0xea0b0000+slot)>>>0};
  }
  function create(slot,model,name) {
    slotIndex(slot); validName(name); const parsed=validate(model), weights=ordered(parsed.weights,1), bytes=blank(), view=new DataView(bytes.buffer);
    view.setUint32(4,slot,true); view.setUint32(12,0x41324c31,true);
    for(let i=0;i<name.length;i++) bytes[16+i]=name.charCodeAt(i);
    weights.forEach((w,i)=>view.setFloat32(64+4*i,w,true)); view.setUint32(8,crc32(bytes.subarray(64,DATA_END)),true); view.setUint32(0,0x314d414e,true);
    parseRecord(bytes,slot); return bytes;
  }
  function rename(record,slot,name) {
    ensure(parseRecord(record,slot),'Esta posiciÃ³n NAM estÃ¡ vacÃ­a.'); validName(name); const out=Uint8Array.from(bytesView(record)); out.fill(0,16,48);
    for(let i=0;i<name.length;i++) out[16+i]=name.charCodeAt(i); parseRecord(out,slot); return out;
  }
  function buildBank(records) {
    ensure(Array.isArray(records) && records.length===SLOTS,'El banco NAM debe contener 32 registros.'); const bank=new Uint8Array(SLOTS*RECORD_BYTES);
    records.forEach((record,slot)=>{parseRecord(record,slot);bank.set(bytesView(record),slot*RECORD_BYTES);}); return bank;
  }
  function splitBank(value) {
    const bytes=bytesView(value); ensure(bytes.length===SLOTS*RECORD_BYTES,'TamaÃ±o incorrecto de banco NAM.');
    return Array.from({length:SLOTS},(_,i)=>{const r=bytes.slice(i*RECORD_BYTES,(i+1)*RECORD_BYTES);parseRecord(r,i);return r;});
  }
  function unpackRecord(record,slot) {
    const info=parseRecord(record,slot); if(!info) return null; const bytes=bytesView(record), view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const weights=sourceOrder(Array.from({length:WEIGHTS},(_,i)=>view.getFloat32(64+4*i,true)),1);
    return {...info,model:{version:'0.7.0',architecture:'WaveNet',sample_rate:48000,config:{...JSON.parse(JSON.stringify(CONFIG)),head_scale:weights[1870]},weights}};
  }
  const api={config:CONFIG,slots:SLOTS,recordBytes:RECORD_BYTES,weightCount:WEIGHTS,contextBytes:92128,validate,ordered,sourceOrder,validName,crc32,blank,parseRecord,create,rename,buildBank,splitBank,unpackRecord};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  root.REXXELNamModels=api;
})(typeof globalThis!=='undefined'?globalThis:this);
