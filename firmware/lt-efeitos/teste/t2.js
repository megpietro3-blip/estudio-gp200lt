// som que sai do firmware (emulado) x motor no computador, com o mesmo sinal que entrou no efeito
const {P25,E,t,fim,pronto,mod,limpo,id}=require('./base.js');const [,,nome,ff,ii,bb,nb]=process.argv;const f=+ff,i=+ii,bl=+bb,N=64,NB=+(nb||200);
(async()=>{const r=E.conferir(E.PRONTOS.find(p=>p.nome===nome)),u=E.montar(r);const P=new P25();P.settle();P.write(3,limpo(P,[]));P.load(3);P.settle(80);const kn=r.knobs.map(k=>k.valor);
 t('instala',P.poe(f<<8|i,u).status===0);const par=[...Array(13)].map((_,s)=>kn[s]??0);
 const sig=b=>{const a=new Float32Array(N);for(let k=0;k<N;k++){const q=b*N+k,e=(q%11025)/11025;a[k]=.35*Math.exp(-5*e)*(Math.sin(2*Math.PI*196*q/44100)+.4*Math.sin(2*Math.PI*587*q/44100));}return a;};
 // ganho de saida medido sem efeito
 let A=[];const irq=P.irq.bind(P);P.irq=x=>{const n=irq(x);if(P.pre&&P.post)A.push([P.pre,P.post]);return n;};P.run(sig,30);let g=0,z=0;for(const [a,b] of A.slice(10))for(let k=0;k<128;k++){g+=a[k]*b[k];z+=a[k]*a[k];}g/=z;let ge=0;for(const [a,b] of A.slice(10))for(let k=0;k<128;k++)ge=Math.max(ge,Math.abs(a[k]*g-b[k]));
 P.write(4,limpo(P,[[bl,{id:id(f,i),on:1,par}]]));A=[];let m0;P.load(4);const s0=A.length;P.settle(80);const s1=A.length;const m=P.run(sig,NB);const x=new Float32Array(A.length*128),y=new Float32Array(A.length*128);A.forEach(([a,b],n)=>{x.set(a,128*n);y.set(b,128*n);});
 let best=[9];for(let k0=0;k0<=s1;k0++){const w0=await E.tocar(r,x.subarray(128*k0),{knobs:kn,bpm:120}),w=w0.y||w0;let e=0;for(let k=128*(s1-k0);k<w.length;k++)e=Math.max(e,Math.abs(w[k]*g-y[128*k0+k]));if(e<best[0])best=[e,k0];}
 let muda=0,p=0;for(let k=128*s1;k<y.length;k++){muda=Math.max(muda,Math.abs(y[k]-x[k]*g));p=Math.max(p,Math.abs(y[k]));}
 console.log(nome,'bloco',bl,'ganho',g.toFixed(4),'sobra sem efeito',ge.toExponential(1),'| pico',p.toFixed(3),'muda',muda.toFixed(3),'| erro',best[0].toExponential(2),'no inicio',best[1],'de',s1,'| instr',m.max,JSON.stringify(P.state(bl)));
 t('som sai',p>.01&&Number.isFinite(p));t('o efeito age',muda>1e-3,muda);t('igual ao computador',best[0]<2e-3,best);P.save();fim();})().catch(e=>{console.log(e.stack.slice(0,700));process.exit(1);});
