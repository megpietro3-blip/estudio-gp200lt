/* nam_cal.js - guarda a calibracao do Ganho e do Volume dentro da propria captura (GP-200).
   Usa o bit menos significativo dos 736 primeiros pesos: muda cada peso em no maximo 1 parte em 16 milhoes, o registro continua valido
   em qualquer firmware, e o nosso firmware le a calibracao dali. 46 palavras de 16 bits, bit 0 primeiro:
   0 marca | 1..21 ganho antes da rede | 22..42 volume depois (log2 do fator x 2048, com sinal) | 43 corte de graves x 1000 | 44,45 conferencia */
(function(root){'use strict';
const TAG=0x4B47, N=46, W=64, T=Uint32Array.from({length:256},(_,n)=>{ for(let k=0;k<8;k++) n=n&1?0xEDB88320^(n>>>1):n>>>1; return n>>>0; });
const crc32=b=>{ let c=0xFFFFFFFF; for(const v of b) c=T[(c^v)&255]^(c>>>8); return ~c>>>0; };
const hash=h=>{ let s=0x5A17; for(let i=0;i<44;i++) s=(Math.imul(s,33)+h[i])>>>0; return s; };
const q=v=>{ const r=Math.round(Math.log2(v)*2048); if(!Number.isFinite(r)||r<-32768||r>32767) throw Error('calibração fora da faixa'); return r&0xFFFF; };
function pack(cal){ const h=new Uint16Array(N); h[0]=TAG; for(let i=0;i<21;i++){ h[1+i]=q(cal.drive[i]); h[22+i]=q(cal.makeup[i]); } h[43]=Math.min(1500,Math.max(0,Math.round(cal.voice*1000))); if(h[11]||h[32]) throw Error('calibração sem 0 dB no 50'); const s=hash(h); h[44]=s&0xFFFF; h[45]=s>>>16; return h; }
function unpack(h){ if(h[0]!==TAG||h[11]||h[32]||h[43]>1500||((h[44]|h[45]<<16)>>>0)!==hash(h)) return null; const c=i=>Math.fround(2**((h[i]<<16>>16)/2048)), r=a=>Array.from({length:21},(_,i)=>c(a+i)); return {ceil:1,voice:h[43]/1000,drive:r(1),makeup:r(22)}; }
/** rec: registro de 7552 bytes. Devolve uma copia com a calibracao e o CRC dos pesos refeito. */
function attach(rec,cal){ if(rec.length!==7552) throw Error('registro de NAM inválido'); const r=Uint8Array.from(rec), h=pack(cal); for(let i=0;i<16*N;i++) r[W+4*i]=r[W+4*i]&254|(h[i>>4]>>(i&15)&1); new DataView(r.buffer).setUint32(8,crc32(r.subarray(W,7548)),true); return r; }
function read(r){ const h=new Uint16Array(N); for(let i=0;i<16*N;i++) h[i>>4]|=(r[W+4*i]&1)<<(i&15); return unpack(h); }
const api={TAG,N,pack,unpack,attach,read,crc32}; if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.NamCal=api;
})(typeof self!=='undefined'?self:this);
