// 1) presets sem efeito nosso: som identico ao 2.3, com e sem efeito instalado  2) efeito nosso em outros blocos, dois juntos  3) tirar devolve o som de fabrica
const {P25,E,t,fim,pronto,mod,limpo,id,cat}=require('./base.js');const N=64;const sig=b=>{const a=new Float32Array(N);for(let k=0;k<N;k++){const q=b*N+k;a[k]=.3*Math.sin(2*Math.PI*196*q/44100)*Math.exp(-(q%9000)/3000);}return a;};
const som=(P,L,n=60)=>{P.write(3,limpo(P,L));P.load(3);P.settle(80);return P.run(sig,n);},ig=(a,b)=>Buffer.compare(Buffer.from(a.L.buffer),Buffer.from(b.L.buffer))===0&&Buffer.compare(Buffer.from(a.R.buffer),Buffer.from(b.R.buffer))===0,dif=(a,b)=>{let e=0;for(let i=0;i<a.L.length;i++)e=Math.max(e,Math.abs(a.L[i]-b.L[i]),Math.abs(a.R[i]-b.R[i]));return e;};
const parte=process.argv[2];const A=new P25({img:parte==='1'?'../v23/f23.bin':'f25.bin',cache:parte==='1'?'c23.json':'c25.json'}),B=new P25();A.settle();B.settle();
const pr=[[[8,mod(8,20)]],[[0,mod(0,8)],[2,mod(2,0)],[3,mod(3,0)],[5,mod(5,0)],[8,mod(8,0)],[9,mod(9,3)]],[[1,mod(1,0)],[7,mod(7,0)],[9,mod(9,12)]],[[2,mod(3,75)],[0,mod(9,1)]]];
if(parte==='1'){pr.forEach((L,n)=>{const a=som(A,L),b=som(B,L);t('igual ao 2.3 vazio '+n,ig(a,b),dif(a,b));});som(B,[]);t('poe',B.poe(8<<8|1,pronto('Fita Gasta')).status===0&&B.poe(0<<8|15,pronto('Robo')).status===0);pr.forEach((L,n)=>{const a=som(A,L),b=som(B,L);t('igual ao 2.3 com 2 instalados '+n,ig(a,b),dif(a,b));});}
else{const kn=n=>{const r=E.conferir(E.PRONTOS.find(p=>p.nome===n));return [...Array(13)].map((_,s)=>r.knobs[s]?r.knobs[s].valor:0);};const m=(f,i,n)=>({id:id(f,i),on:1,par:kn(n)});
 som(A,[]);const f0=som(A,[[0,mod(0,8)]]);som(A,[]);t('poe',A.poe(0<<8|8,pronto('Boca Aberta')).status===0);const no0=som(A,[[0,m(0,8,'Boca Aberta')]]);t('mudou o som',dif(no0,f0)>1e-3);
 for(const b of [2,4,7,10]){const x=som(A,[[b,m(0,8,'Boca Aberta')]]);t('no bloco '+b+' soa igual',ig(x,no0),dif(x,no0));}
 const st=A.state(10);t('bloco 10 com efeito nosso',st.map===0&&st.idx===8,st);
 const d=som(A,[[0,m(0,8,'Boca Aberta')],[7,m(0,8,'Boca Aberta')]]);t('dois ao mesmo tempo',dif(d,no0)>1e-4&&d.L.every(Number.isFinite));t('os dois carregados',A.state(0).loaded===8&&A.state(7).loaded===8);
 t('em uso: nao troca',A.poe(0<<8|8,pronto('Robo')).status===4);t('em uso: nao tira',A.mx(7,{a:8}).status===4);
 som(A,[]);t('tira',A.mx(7,{a:8}).status===0);const f1=som(A,[[0,mod(0,8)]]);t('som de fabrica de volta',ig(f0,f1),dif(f0,f1));
 // trocar por um de tamanho diferente logo depois
 som(A,[]);A.poe(8,pronto('Boca Aberta'));som(A,[[0,m(0,8,'Boca Aberta')]]);som(A,[]);t('troca por delay',A.poe(8,pronto('Fita Gasta')).status===0);const q=som(A,[[0,m(0,8,'Fita Gasta')]],30);t('toca o novo',A.state(0).loaded===8&&q.L.every(Number.isFinite));}
A.save();B.save();fim();
