const {P25,t,fim,pronto,mod,limpo,cat}=require('./base.js');const N=64;const sig=b=>{const a=new Float32Array(N);for(let k=0;k<N;k++){const q=b*N+k;a[k]=.3*Math.sin(2*Math.PI*196*q/44100)*Math.exp(-(q%9000)/3000);}return a;};
const som=(P,L,n=60)=>{P.write(3,limpo(P,L));P.load(3);P.settle(80);return P.run(sig,n);},dif=(a,b)=>{let e=0;for(let i=0;i<a.L.length;i++)e=Math.max(e,Math.abs(a.L[i]-b.L[i]),Math.abs(a.R[i]-b.R[i]));return e;};
const [,,img,f,i]=process.argv;const A=new P25(img==='23'?{img:'../v23/f23.bin',cache:'c23.json'}:{});A.settle();const L=[[+f,mod(+f,+i)]];
const a=som(A,L);som(A,[]);const b=som(A,L);let c=null;if(img!=='23'){som(A,[]);A.poe(+f<<8|+i,pronto('Boca Aberta'));som(A,[]);som(A,L);som(A,[]);A.mx(7,{a:+f<<8|+i});c=som(A,L);}
console.log(img,cat[+f].models[+i].n,'duas vezes sem instalar:',dif(a,b),'depois de instalar e tirar:',c&&dif(b,c));
