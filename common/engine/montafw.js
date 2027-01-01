/* montafw.js - monta o nosso firmware a partir do oficial V1.8.0 da Valeton, no computador da pessoa. So gera o arquivo: nunca envia nada a pedaleira. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.MONTAFW=f(); })(typeof self!=='undefined'?self:this,function(){'use strict';
const CRC=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0;});
const crc=b=>{let c=~0;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return ~c>>>0;};
function aplicar(S,P){const v=new DataView(P.buffer,P.byteOffset,P.length),E=P.length;if(String.fromCharCode(...P.subarray(0,4))!=='BPS1'||crc(P.subarray(0,E-4))!==v.getUint32(E-4,true))throw Error('A página está danificada. Baixe de novo.');
 let p=4;const g=()=>{let r=0,s=1;for(;;){const x=P[p++];r+=(x&127)*s;if(x&128)return r;s*=128;r+=s;}};const a=g(),n=g(),z=g();p+=z;if(S.length!==a||crc(S)!==v.getUint32(E-12,true))throw Error('Arquivo de origem errado.');
 const o=new Uint8Array(n);let q=0,so=0,to=0;while(p<E-12){const x=g(),m=x&3,l=Math.floor(x/4)+1;if(m===0)o.set(S.subarray(q,q+l),q);else if(m===1){o.set(P.subarray(p,p+l),q);p+=l;}else{let r=g();r=r&1?-(r>>>1):r>>>1;if(m===2){so+=r;o.set(S.subarray(so,so+l),q);so+=l;}else{to+=r;for(let i=0;i<l;i++)o[q+i]=o[to++];}}q+=l;}
 if(q!==n||crc(o)!==v.getUint32(E-8,true))throw Error('O resultado não confere. Nada foi gerado.');return o;}
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const de64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function montar(S,D){const h=await sha(S),b=D.bases[h];if(h===D.alvo)throw Error('Este já é o nosso firmware. Não precisa montar de novo.');if(!b)throw Error(D.modelo==='GP-200'?'Este não é o firmware oficial V1.8.0 da GP-200 comum. Baixe de novo no site da Valeton. Firmware da GP-200LT, da JR ou já modificado não serve.':'Este não é o firmware oficial V1.8.0 da GP-200LT. Baixe de novo no site da Valeton. Firmware da GP-200 comum ou da JR não serve.');const o=aplicar(S,de64(b));if(await sha(o)!==D.alvo)throw Error('O resultado não confere. Nada foi gerado.');return o;}
return {montar,sha,aplicar};
});
