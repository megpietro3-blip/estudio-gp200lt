/* volume.js - volume que o ouvido percebe (ITU-R BS.1770) e uma guitarra de teste. Sem DOM. Igual nos dois programas. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.VOLUME=f(); })(typeof self!=='undefined'?self:this,function(){
'use strict';
/** Os dois filtros da norma para qualquer taxa de amostragem. */
function filtros(sr){ const a=(f,G,Q)=>{ const K=Math.tan(Math.PI*f/sr), V=10**(G/20), B=V**.4996667741545416, d=1+K/Q+K*K; return [(V+B*K/Q+K*K)/d,2*(K*K-V)/d,(V-B*K/Q+K*K)/d,2*(K*K-1)/d,(1-K/Q+K*K)/d]; }, b=(f,Q)=>{ const K=Math.tan(Math.PI*f/sr), d=1+K/Q+K*K; return [1,-2,1,2*(K*K-1)/d,(1-K/Q+K*K)/d]; }; return [a(1681.974450955533,3.999843853973347,.7071752369554196),b(38.13547087602444,.5003270373238773)]; }
function passa([b0,b1,b2,a1,a2],x){ const y=new Float32Array(x.length); let z1=0,z2=0; for(let i=0;i<x.length;i++){ const v=x[i], o=b0*v+z1; z1=b1*v-a1*o+z2; z2=b2*v-a2*o; y[i]=o; } return y; }
/** canais: lista de Float32Array. Devolve {total (LUFS com portas), forte (maior trecho de 0,4 s), pico (dBFS)}. -Infinity = silencio. */
function mede(canais,sr){ const F=filtros(sr), P=canais.map(c=>passa(F[1],passa(F[0],c))), n=canais[0].length, J=Math.min(n,Math.round(sr*.4)), h=Math.max(1,Math.round(sr*.1)), E=[]; let pico=0; for(const c of canais) for(let i=0;i<n;i++){ const v=Math.abs(c[i]); if(v>pico) pico=v; }
  for(let i=0;i+J<=n;i+=h){ let e=0; for(const p of P) for(let j=i;j<i+J;j++) e+=p[j]*p[j]; E.push(e/J); } const L=e=>e>0?-.691+10*Math.log10(e):-Infinity, med=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0, g1=E.filter(e=>L(e)>-70), g2=g1.filter(e=>L(e)>L(med(g1))-10); return {total:L(med(g2)),forte:L(E.reduce((m,e)=>Math.max(m,e),0)),pico:pico>0?20*Math.log10(pico):-Infinity}; }
const separa=x=>{ const n=x.length>>1, a=new Float32Array(n), b=new Float32Array(n); for(let i=0;i<n;i++){ a[i]=x[2*i]; b[i]=x[2*i+1]; } return [a,b]; };
/** Guitarra sintetica sempre igual: notas soltas fracas e fortes, um acorde e uma parte abafada. Mono. */
function guitarra(sr,seg){ const N=Math.round(sr*(seg||6)), y=new Float32Array(N); let s=12345; const R=()=>(s=(Math.imul(s,1103515245)+12345)&0x7fffffff)/0x40000000-1;
  const corda=(t,f,a,dur,abafa)=>{ const D=sr/f, n=Math.floor(D-.5), fr=D-.5-n, b=new Float32Array(n+2); let lp=0; for(let i=0;i<=n+1;i++){ lp+=.55*(R()-lp); b[i]=lp; } for(let i=n+1,p=Math.max(1,Math.round(n*.13));i>=p;i--) b[i]-=.9*b[i-p]; const g=abafa?.9:Math.pow(.001,1/(f*3.2)); let k=0,u=0; const a0=Math.round(t*sr), M=Math.round(dur*sr); for(let i=0;i<M&&a0+i<N;i++){ const L=n+1, i1=(k+1)%L, i2=(k+2)%L, v=b[k]*(1-fr)+b[i1]*fr, w=g*(.5*v+.5*u); u=v; y[a0+i]+=a*v*Math.min(1,(M-i)/200); b[k]=w; k=i1; } };
  const T=[[0,110,.5,1],[.5,146.83,.7,.9],[1,196,.9,.9],[1.5,246.94,1,.9]]; for(let c=0;c*6<N/sr;c++){ const z=c*6; for(const [t,f,a,d] of T) corda(z+t,f,a,d); for(const f of [82.41,123.47,164.81,207.65,246.94,329.63]) corda(z+2.1,f,.45,1.7); for(let i=0;i<8;i++) corda(z+3.9+i*.13,82.41,1,.12,true); corda(z+5,440,1,1); }
  let m=0; for(const v of y) m=Math.max(m,Math.abs(v)); for(let i=0;i<N;i++) y[i]*=.4/m; return y; }
return {mede,separa,guitarra,filtros};
});
