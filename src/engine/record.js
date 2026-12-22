/* 256-byte calibration block stored at 0x1E00 of an 8 KB NAM slot (same offset inside the 0x2000-byte USB body). Shared with the PC app. */
(function(root){'use strict';const OFF=0x1E00,MAGIC=0x324C434B,VER=2;
const T=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0;});
const crc=b=>{let c=0xFFFFFFFF;for(const v of b)c=T[(c^v)&255]^(c>>>8);return ~c>>>0;};
function encode(cal,recordCrc){const u=new Uint8Array(256),v=new DataView(u.buffer);v.setUint32(0,MAGIC,true);v.setUint32(4,recordCrc>>>0,true);v.setUint32(12,VER,true);v.setFloat32(16,cal.ceil,true);v.setFloat32(20,cal.voice,true);
 for(let i=0;i<21;i++){v.setFloat32(0x20+4*i,cal.drive[i],true);v.setFloat32(0x74+4*i,cal.makeup[i],true);}v.setUint32(8,crc(u.subarray(16)),true);return u;}
/** body: the 0x2000-byte USB body whose first 0x1D80 bytes are the normal record */
function attach(body,cal){if(body.length!==0x2000)throw Error('body must be 0x2000 bytes');const c=new DataView(body.buffer,body.byteOffset).getUint32(8,true);body.set(encode(cal,c),OFF);return body;}
const api={OFF,MAGIC,VER,encode,attach,crc};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KnobsV2Record=api;})(typeof self!=='undefined'?self:this);
