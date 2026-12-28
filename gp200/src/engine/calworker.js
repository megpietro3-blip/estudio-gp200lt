/* calworker.js - calibra os knobs do NAM a partir da propria captura (KNOBS.md). Roda em Worker para nao travar a tela.
   A rede e a conta de referencia do A2 Lite (gp200_nam_knobs/src/net.js), sempre a partir do silencio. */
(function(root){'use strict';
const K=[...Array(14).fill(6),15,15,...Array(7).fill(6)],D=[1,3,7,17,41,101,239,1,3,7,17,41,101,239,1,13,1,3,7,17,41,101,239];
const RF=K.reduce((s,k,i)=>s+(k-1)*D[i],0)+15+1;
function parse(w){ if(!w||w.length!==1871) throw Error('não é A2 Lite'); let p=0; const t=n=>{ const a=Float64Array.from(w.slice(p,p+n)); p+=n; return a; }, re=t(3), L=[]; for(const k of K) L.push({w:t(9*k),b:t(3),m:t(3),l:t(9),lb:t(3)}); const h=t(48), hb=t(1)[0], s=t(1)[0]; return {re,L,h,hb,s}; }
function run(n,x){ const P=RF-1, N=x.length+P, z3=()=>[0,1,2].map(()=>new Float32Array(N)); const u=z3(), H=z3(), z=z3(), X=new Float32Array(N); X.set(x,P); for(let c=0;c<3;c++){ const r=n.re[c], a=u[c]; for(let i=0;i<N;i++) a[i]=r*X[i]; }
  for(let li=0;li<K.length;li++){ const {w,b,m,l,lb}=n.L[li], k=K[li], d=D[li], [u0,u1,u2]=u;
    for(let o=0;o<3;o++){ const zo=z[o], bb=b[o], mm=m[o]; for(let i=0;i<N;i++) zo[i]=bb+mm*X[i];
      for(let t=0;t<k;t++){ const s=(k-1-t)*d, a=w[o*3*k+t], q=w[(o*3+1)*k+t], e=w[(o*3+2)*k+t]; for(let i=s;i<N;i++) zo[i]+=a*u0[i-s]+q*u1[i-s]+e*u2[i-s]; }
      const h=H[o]; for(let i=0;i<N;i++){ const y=zo[i], r=y>0?y:0.01*y; zo[i]=r; h[i]+=r; } }
    const [z0,z1,z2]=z; for(let o=0;o<3;o++){ const a=l[o*3], q=l[o*3+1], e=l[o*3+2], bb=lb[o], uo=u[o]; for(let i=0;i<N;i++) uo[i]+=a*z0[i]+q*z1[i]+e*z2[i]+bb; } }
  const y=new Float32Array(x.length); for(let c=0;c<3;c++) for(let t=0;t<16;t++){ const w=n.h[c*16+t]*n.s, s=15-t, h=H[c]; for(let i=0;i<y.length;i++) y[i]+=w*h[i+P-s]; } const o=n.hb*n.s; for(let i=0;i<y.length;i++) y[i]+=o; return y; }
const calib=(w,KN,tick)=>{ const n=parse(w), c=KN.calibrate(x=>run(n,x),{tick}); return {ceil:c.ceil,voice:c.voice,drive:Array.from(c.drive),makeup:Array.from(c.makeup)}; };
if(typeof module!=='undefined'&&module.exports) module.exports={parse,run,calib,RF};
else if(typeof importScripts==='function'){ if(!root.KnobsV2) importScripts('/kmodel.js'); root.onmessage=e=>{ try{ const cal=calib(e.data,root.KnobsV2,f=>root.postMessage({f})); root.postMessage({cal}); }catch(x){ root.postMessage({err:x.message}); } }; }
})(typeof self!=='undefined'?self:this);
