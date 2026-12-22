/* Knobs v2 reference model + automatic per-capture calibration. Pure JS, no dependencies; runs in Node and in the PC app.
 * The firmware implements exactly this signal path at 44.1 kHz with float32; the calibration runs it at 48 kHz, the network rate. */
(function(root){'use strict';
const BLK=64, GRID=21;                       // calibration curves: one point every 5 knob units
const P={ // ---- constants shared with the firmware generator (exported to JSON by gen/export.js) ----
 voice:[['ls',200,0.7071,-18],['pk',1100,0.5,8]],
 eq:[['ls',210,0.55,15,11],['pk',650,0.5,12,9],['pk',2300,0.45,13,10],['hs',5200,0.65,14,14]], // Bass Middle Treble Presence: f0,Q,dB at 0,dB at 100
 ceilTau:0.12, quiet0:0.0003162278, quiet1:0.0017782794,  // drive ceiling release; extra drive fades out between -55 and -70 dBFS peak
 guard:1.5, guardTau:0.25, dcHz:4, volHi:20*Math.log10(2)};
function bq(kind,f0,Q,db,fs){const A=10**(db/40),w=2*Math.PI*f0/fs,c=Math.cos(w),s=Math.sin(w),al=s/2/Q,q=2*Math.sqrt(A)*al;let b,a;
 if(kind==='pk'){b=[1+al*A,-2*c,1-al*A];a=[1+al/A,-2*c,1-al/A];}
 else if(kind==='ls'){b=[A*((A+1)-(A-1)*c+q),2*A*((A-1)-(A+1)*c),A*((A+1)-(A-1)*c-q)];a=[(A+1)+(A-1)*c+q,-2*((A-1)+(A+1)*c),(A+1)+(A-1)*c-q];}
 else{b=[A*((A+1)+(A-1)*c+q),-2*A*((A-1)+(A+1)*c),A*((A+1)+(A-1)*c-q)];a=[(A+1)-(A-1)*c+q,2*((A-1)-(A+1)*c),(A+1)-(A-1)*c-q];}
 const z=a[0];return [b[0]/z,b[1]/z,b[2]/z,a[1]/z,a[2]/z];}
function run(k,x){let s1=0,s2=0;const y=new Float32Array(x.length);for(let i=0;i<x.length;i++){const v=x[i],o=k[0]*v+s1;s1=k[1]*v-k[3]*o+s2;s2=k[2]*v-k[4]*o;y[i]=o;}return y;}
const lin=d=>10**(d/20),dB=v=>20*Math.log10(Math.max(v,1e-12));
const at=(t,k)=>{const p=k/5,i=Math.min(GRID-2,Math.floor(p)),f=p-i;return t[i]+f*(t[i+1]-t[i]);};
const vol=(k)=>volTable[Math.min(100,k)|0]+(k%1)*(volTable[Math.min(100,(k|0)+1)]-volTable[Math.min(100,k)|0]);
let volTable=[];
function setVol(){volTable=Array.from({length:101},(_,k)=>k===50?1:k===0?0:k/50);}setVol();   // the stock amps' own law: linear amplitude
/** gain knob part before the network, steady knob value */
function pre(x,kG,cal,fs){const p=kG>50?cal.voice*(kG-50)/50:0;let u=x;if(p>0)for(const [t,f,Q,d] of P.voice)u=run(bq(t,f,Q,d*p,fs),u);
 const D=at(cal.drive,kG),y=new Float32Array(x.length);let env=0,g=null;const r=Math.exp(-BLK/fs/P.ceilTau);
 for(let b=0;b<x.length;b+=BLK){const e=Math.min(x.length,b+BLK);let t=D;if(D>1){let q=0;for(let i=b;i<e;i++)q=Math.max(q,Math.abs(u[i]));env=Math.max(q,env*r);t=Math.min(D,Math.max(1,cal.ceil/Math.max(env,1e-9)));const z=Math.min(1,Math.max(0,(env-P.quiet0)/(P.quiet1-P.quiet0)));t=1+(t-1)*z;}
  if(g===null)g=t;const d=(t-g)/(e-b);for(let i=b;i<e;i++){g+=d;y[i]=u[i]*g;}g=t;}
 return y;}
/** makeup, tone, presence, volume, guard; raw = network output */
function post(raw,k,cal,fs,info={}){const G=at(cal.makeup,k[0])*vol(k[1]);let y=Float32Array.from(raw);const w=Math.min(1,.1*Math.max(...[0,2,3,4,5].map(i=>Math.abs(k[i]-50)))),A=1-Math.exp(-2*Math.PI*P.dcHz/fs);
 if(w>0){let m=0,q=0;for(let i=0;i<y.length;i++){m+=A*(y[i]-m);if(i<BLK)q=w*(i+1)/BLK;y[i]-=q*m;}} // the capture's own signal-dependent offset
for(let j=0;j<4;j++){const v=k[2+j];if(v===50)continue;const [t,f,Q,lo,hi]=P.eq[j];y=run(bq(t,f,Q,(v<50?lo:hi)*(v-50)/50,fs),y);}
 if(k.every(v=>v===50))return Float32Array.from(raw);const o=new Float32Array(raw.length),r=Math.exp(-BLK/fs/P.guardTau);let er=0,ey=0,g=null;info.min=1;
 for(let b=0;b<o.length;b+=BLK){const e=Math.min(o.length,b+BLK);let a=0,c=0;for(let i=b;i<e;i++){a=Math.max(a,Math.abs(raw[i]));c=Math.max(c,Math.abs(y[i])*G);}er=Math.max(a,er*r);ey=Math.max(c,ey*r);const T=Math.max(P.guard,er),t=G*Math.min(1,T/Math.max(ey,1e-9));info.min=Math.min(info.min,t/Math.max(G,1e-9));
  if(g===null)g=t;const n=t<g&&T<ey?16:e-b,d=(t-g)/n;for(let i=b;i<e;i++){if(i-b<n)g+=d;o[i]=y[i]*g;}g=t;}
 return o;}
// ------------------------------------------------------------------ measurement
function kweight(x,fs){const f0=1681.974450955533,Q=0.7071752369554196,K=Math.tan(Math.PI*f0/fs),V=10**(3.999843853973347/20),Vb=V**0.4996667741545416,a0=1+K/Q+K*K,L=Math.tan(Math.PI*38.13547087602444/fs),R=0.5003270373238773,c0=1+L/R+L*L;
 return run([1,-2,1,2*(L*L-1)/c0,(1-L/R+L*L)/c0],run([(V+Vb*K/Q+K*K)/a0,2*(K*K-V)/a0,(V-Vb*K/Q+K*K)/a0,2*(K*K-1)/a0,(1-K/Q+K*K)/a0],x));}
function loud(x,fs){let m=0;for(const v of x)m+=v;m/=x.length;const y=kweight(Float32Array.from(x,v=>v-m),fs),B=Math.round(.4*fs),H=B>>2,p=[];for(let s=0;s+B<=y.length;s+=H){let e=0;for(let i=s;i<s+B;i++)e+=y[i]*y[i];p.push(e/B);}const L=e=>10*Math.log10(e+1e-20)-.691,A=a=>a.reduce((s,v)=>s+v,0)/a.length;const t=L(A(p))-10,q=p.filter(e=>L(e)>t);return L(A(q));}
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t;}}for(let s=2;s<=n;s<<=1){const w=-2*Math.PI/s;for(let k=0;k<s/2;k++){const c=Math.cos(w*k),z=Math.sin(w*k);for(let i=k;i<n;i+=s){const j=i+s/2,a=re[j]*c-im[j]*z,b=re[j]*z+im[j]*c;re[j]=re[i]-a;im[j]=im[i]-b;re[i]+=a;im[i]+=b;}}}}
const FC=Array.from({length:23},(_,i)=>63*2**(i/3));const AW=FC.map(f=>{const q=f*f;return 20*Math.log10(12194**2*q*q/((q+20.6**2)*Math.sqrt((q+107.7**2)*(q+737.9**2))*(q+12194**2)))+2;});
function feat(x,fs){const N=4096,E=new Float64Array(N/2),re=new Float64Array(N),im=new Float64Array(N);let m=0,pk=0;for(const v of x)m+=v;m/=x.length;
 for(let s=0;s+N<=x.length;s+=N/2){for(let i=0;i<N;i++){re[i]=(x[s+i]-m)*(.5-.5*Math.cos(2*Math.PI*i/N));im[i]=0;}fft(re,im);for(let i=1;i<N/2;i++)E[i]+=re[i]**2+im[i]**2;}
 const sp=FC.map((f,j)=>{const a=f*2**(-1/6)*N/fs,b=f*2**(1/6)*N/fs;let e=0;for(let i=Math.max(1,Math.floor(a));i<=Math.ceil(b);i++)e+=E[i]*Math.max(0,Math.min(i+.5,b)-Math.max(i-.5,a));return 10*Math.log10(e+1e-20)+AW[j];});
 const M=Math.round(fs/100),l=[];for(let s=0;s+M<=x.length;s+=M){let e=0;for(let i=s;i<s+M;i++)e+=(x[i]-m)**2;l.push(10*Math.log10(e/M+1e-12));}l.sort((a,b)=>a-b);const q=[];for(let p=.3;p<.99;p+=.1)q.push(l[Math.floor(p*(l.length-1))]);const c=q.reduce((a,b)=>a+b)/q.length;
 for(const v of x)pk=Math.max(pk,Math.abs(v-m));return {sp,dy:q.map(v=>v-c),L:loud(x,fs),pk};}
/** tonal + dynamic difference in dB, loudness removed */
function dist(a,b){const l=a.sp.map((v,i)=>Math.max(v,b.sp[i])),mx=Math.max(...l),w=l.map(v=>10**((v-mx)*.03)),W=w.reduce((s,v)=>s+v,0);const d=a.sp.map((v,i)=>b.sp[i]-v),m=d.reduce((s,v,i)=>s+v*w[i],0)/W;const s=d.reduce((s,v,i)=>s+w[i]*(v-m)**2,0)/W;const y=a.dy.reduce((s,v,i)=>s+(v-b.dy[i])**2,0)/a.dy.length;return Math.sqrt(s+.25*y);}
// ------------------------------------------------------------------ calibration
// deterministic synthetic dry guitar (plucked strings: open and muted power chords, single notes, chord), 48 kHz, peak about -8 dBFS
function testSignal(fs=48000,sec=3.2){let s=20261222;const r=()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};const x=new Float32Array(Math.round(sec*fs));
 const pl=(t,f,a,dur,br)=>{const n0=Math.round(t*fs),Pd=fs/f,N=Math.floor(Pd-.5),fr=Pd-.5-N,b=new Float64Array(N+1);let l=0,m=0;for(let i=0;i<=N;i++){l+=br*(2*r()-1-l);b[i]=l;m+=l;}m/=N+1;for(let i=0;i<=N;i++)b[i]-=m;const dec=.001**(1/(dur*f));let p=0,y1=0,ap=0;const c=(1-fr)/(1+fr);
  for(let i=0;i<fs*dur*1.2&&n0+i<x.length;i++){const v=b[p],z=dec*.5*(v+y1);y1=v;const o=c*z+ap;ap=z-c*o;b[p]=o;p=(p+1)%(N+1);x[n0+i]+=a*v*Math.min(1,i/24);}};
 const h=m=>440*2**((m-69)/12);let t=.02;for(const [ch,du,br,st] of [[[40,47,52],.7,.6,.55],[[40,47],.12,.3,.13],[[40,47],.12,.3,.13],[[43,50],.12,.3,.13],[[45,52,57],.6,.6,.5],[[64],.5,.7,.22],[[67],.5,.7,.22],[[71],.6,.7,.3],[[40,47,52,56,59,64],1.4,.5,.9]]){ch.forEach((m,i)=>pl(t+i*.007,h(m),.55,du,br));t+=st;}
 // coloured to the band balance of recorded dry guitar, then levelled gently so its density matches real playing
 let e=x;for(const [k,f,q,d] of TSEQ)e=run(bq(k,f,q,d,fs),e);let v=0;const rl=Math.exp(-1/(.12*fs));e=e.map(z=>{v=Math.max(Math.abs(z),v*rl);return z/Math.sqrt(v*v+.02*.02)**.5;});
 let p=0;for(const z of e)p=Math.max(p,Math.abs(z));return e.map(z=>z*.41/p);}
const TSEQ=[['ls',260,.6,11],['hs',1500,.6,-10],['hs',3200,.7,-12],['pk',90,.8,3]];
const O={minDb:-60,step:6,upDb:18,ceil:1.0,upMax:3.5,upMin:3,voiceMax:1.5,dropSat:4,dropClean:4,riseSat:2,riseClean:1.5,toneFull:3,peakMax:1.2,makeupMax:32};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const itp=(xs,ys,x)=>{if(x<=xs[0])return ys[0];for(let i=1;i<xs.length;i++)if(x<=xs[i])return ys[i-1]+(ys[i]-ys[i-1])*(x-xs[i-1])/Math.max(1e-9,xs[i]-xs[i-1]);return ys[ys.length-1];};
/** net(x)->y at fs (48 kHz). Returns the curves the firmware interpolates. tick(fraction) optional. */
function calibrate(net,{x=testSignal(),fs=48000,tick=()=>{},opt=O}={}){
 const zero=net(new Float32Array(256)),dc=zero[255];/* the pedal's engine removes this idle offset itself */if(!Number.isFinite(dc)||Math.abs(dc)>1)throw Error('captura instavel em silencio');
 const f0=feat(net(x),fs);if(!(f0.L>-80&&f0.pk<20))throw Error('captura muda ou com nivel fora do normal');
 // 1. down: lower the drive until the capture answers linearly (or the range ends); s = accumulated audible change
 const X=[0],S=[0],L=[f0.L],Q=[f0.pk];let last=f0;
 for(let d=-opt.step;d>=opt.minDb;d-=opt.step){const f=feat(net(x.map(v=>v*lin(d))),fs);if(!Number.isFinite(f.L))break;const e=dist(last,f),sl=(last.L-f.L)/opt.step;if(sl>1.35||f0.L-f.L>opt.makeupMax)break; // the capture collapses below here (no training data): stay above
  X.push(-d);S.push(S[S.length-1]+e);L.push(f.L);Q.push(f.pk);last=f;tick(.05-.6*d/60);if(sl>.9&&e<.35)break;}
 const tone=S[S.length-1],clean=clamp(1-(tone-.5)/opt.toneFull,0,1); // 1 = capture has no drive to remove
 const drop=opt.dropSat+(opt.dropClean-opt.dropSat)*clean;
 const n1=X.length-1,L0=d=>d<=X[n1]?itp(X,L,d):L[n1]-(d-X[n1])*clamp((L[n1-1]-L[n1])/opt.step,0,1.35);
 const drive=new Array(GRID),mk=new Array(GRID);drive[10]=0;mk[10]=0;
 for(let i=0;i<10;i++){const t=(10-i)/10;const d=itp(S,X,tone*t);drive[i]=-d;const pk=itp(X,Q,d);
  // loudness lost, as the mean of normal and soft playing (8 dB softer = the same curve 8 dB further down)
  const l=f0.L-.5*(L0(0)-L0(d)+L0(8)-L0(8+d));let m=f0.L-drop*t-l;m=Math.min(m,dB(Math.max(opt.peakMax,f0.pk)/pk),opt.makeupMax);mk[i]=m;}
 for(let i=9;i>=0;i--)if(i<9)mk[i]=Math.max(mk[i],mk[i+1]-3); // no sudden steps
 // 2. up: extra drive (peak-limited to the range the network was trained on) + tightening filter; amount reduced on captures that change a lot
 const cal={drive:null,makeup:null,voice:1,ceil:opt.ceil};const mkd=(v,db)=>({drive:Array(GRID).fill(lin(db)),makeup:[],voice:v,ceil:opt.ceil});
 const up=(k,v)=>feat(net(pre(x,k,{...mkd(v,opt.upDb*(k-50)/50)},fs)),fs);
 let f=up(100,1),e=dist(f0,f);tick(.7);if(e>opt.upMax){const v2=.4,g=up(100,v2),e2=dist(f0,g);const v=clamp(e2>=opt.upMax?.25:v2+(1-v2)*(opt.upMax-e2)/(e-e2),.25,1);cal.voice=v;f=up(100,v);}
 else if(e<opt.upMin){const g=up(100,opt.voiceMax),e2=dist(f0,g);if(e2>e){cal.voice=e2<=opt.upMin?opt.voiceMax:1+(opt.voiceMax-1)*(opt.upMin-e)/(e2-e);f=up(100,cal.voice);}}tick(.8);
 // loudness rise as the mean of normal and soft playing (0.4 x): the peak ceiling holds back only the loud part
 const soft=x.map(v=>.4*v),gL=k=>{const c={...mkd(cal.voice,opt.upDb*(k-50)/50)};return loud(net(pre(soft,k,c,fs)),fs);},s0=gL(50);
 const kk=[50,60,75,100],lu=[f0.L];for(const k of [60,75]){lu.push(f0.L+.5*(up(k,cal.voice).L-f0.L+gL(k)-s0));tick(k===60?.87:.94);}lu.push(f0.L+.5*(f.L-f0.L+gL(100)-s0));
 const grow=clamp((L[0]-L[Math.min(1,L.length-1)])/opt.step,0,1),rise=opt.riseSat+(opt.riseClean-opt.riseSat)*grow;
 for(let i=11;i<GRID;i++){const k=5*i;drive[i]=opt.upDb*(k-50)/50;mk[i]=clamp(f0.L+rise*(k-50)/50-itp(kk,lu,k),-24,12);}
 cal.drive=drive.map(lin);cal.makeup=mk.map(lin);cal.drive[10]=cal.makeup[10]=1;tick(1);
 cal.info={L:f0.L,pk:f0.pk,tone,clean,drop,minDrive:drive[0],upDist:dist(f0,f),rise};return cal;}
const api={TSEQ,P,BLK,GRID,bq,run,lin,dB,at,vol,setVol,pre,post,feat,dist,loud,testSignal,calibrate,O,FC,clamp,itp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.KnobsV2=api;
})(typeof self!=='undefined'?self:this);
