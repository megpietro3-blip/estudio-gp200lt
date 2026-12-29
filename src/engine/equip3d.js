/* equip3d.js - os nossos equipamentos em 3D: pedais, amps, caixas e unidades. Desenho proprio: lembra o tipo de aparelho, sem marca, logo ou arte de ninguem.
   f: 0 PRE, 1 WAH, 2 DST, 3 AMP, 4 NR, 5 CAB, 6 EQ, 7 MOD, 8 DLY, 9 RVB, 10 VOL, 11 NAM. Medidas em milimetros. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(require('./motor3d.js')); else root.EQUIP3D=f(root.MOTOR3D); })(typeof self!=='undefined'?self:this,function(G){
'use strict';
const {M,T,E,RX,RY,RZ,ret,circ,livre,ergue,caixa,torno,cano,plano,rampa}=G, PI=Math.PI;
const hash=s=>{ let h=2166136261; for(const c of String(s)) h=Math.imul(h^c.codePointAt(0),16777619)>>>0; h^=h>>>13; return h>>>0; };
const pc=(k,f,m,g,o,semSombra)=>({k,f,m,g,o,semSombra});
const cx=(w,h,d,r,b,m,g,o)=>pc('cx'+[w,h,d,r,b],()=>caixa(w,h,d,r,b),m,g,o);
// ---------------------------------------------------------------- materiais
const pinta=(c,v=1.7,br=0)=>({t:'pinta',c,r:.42,v,q:[0,0,0,br],e:2}), metal=(c,r=.28)=>({t:'metal',c,r,m:1}), escov=(c,r=.38)=>({t:'metal',c,r,m:1,q:[0,0,1,0],e:1.6}), fosco=(c,r=.7)=>({t:'liso',c,r}), plast=(c,r=.33)=>({t:'liso',c,r}), martel=c=>({t:'martelado',c,r:.36,m:.45,b:.35,e:.34});
const CROMO=metal('#d9dce0',.13), NIQ=metal('#b9b6b0',.26), OURO=metal('#e0b454',.24), PRETO=plast('#17171a'), BORR={t:'borracha',c:'#1b1b1d',r:.85,b:.5,e:.22};
const claro=c=>{ const [r,g,b]=G.lin(c); return .21*r+.72*g+.07*b>.2; };
// ---------------------------------------------------------------- letras e desenhos impressos
const FT={reta:'800 {}px "Segoe UI","Helvetica Neue",Arial,sans-serif',serif:'italic 700 {}px Georgia,"Times New Roman",serif',larga:'900 {}px "Arial Black",Impact,sans-serif',maq:'700 {}px Consolas,Menlo,monospace',mao:'italic 700 {}px "Segoe Script","Brush Script MT",cursive',fina:'600 {}px "Segoe UI","Helvetica Neue",Arial,sans-serif'};
function escreve(c,s,x,y,w,mx,ft,cor,al){ c.font=FT[ft].replace('{}',100); const t=Math.min(mx,w/Math.max(.5,c.measureText(s).width/100)); c.font=FT[ft].replace('{}',t.toFixed(1)); c.fillStyle=cor; c.textAlign=al||'center'; c.textBaseline='middle'; c.fillText(s,x,y); }
const texto=(s,w,h,cor,ft='reta',g)=>pc('pl'+[w,h],()=>plano(w,h),{t:'papel',r:.5,x:{k:'tx'+[s,w,h,cor,ft],w:Math.min(1024,Math.round(w*6)),h:Math.min(1024,Math.round(h*6)),f:(c,W,H)=>escreve(c,s,W/2,H*.53,W*.96,H*.86,ft,cor)}},g,2,1);
const ln=(c,P,w)=>{ c.lineWidth=w; c.beginPath(); P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])); c.stroke(); };
/** Estampas: tudo riscado aqui. c ja vem com cor. */
const ARTE={ nada(){},
  onda(c,w,h,s){ for(let k=0;k<4;k++){ const P=[]; for(let i=0;i<=60;i++) P.push([w*i/60,h*(.5+.32*Math.sin(i/60*PI*4+k*.5+s)*(1-k*.2))]); c.globalAlpha=1-k*.23; ln(c,P,w*.018); } },
  raios(c,w,h){ for(let i=0;i<28;i++){ const a=i/28*2*PI; c.beginPath(); c.moveTo(w/2,h/2); c.lineTo(w/2+w*Math.cos(a),h/2+w*Math.sin(a)); c.lineTo(w/2+w*Math.cos(a+.11),h/2+w*Math.sin(a+.11)); c.globalAlpha=.5; c.fill(); } },
  listras(c,w,h){ for(let i=0;i<3;i++) c.fillRect(0,h*(.3+i*.17),w,h*(.1-i*.028)); }, faixas(c,w,h){ for(let i=-4;i<9;i+=2){ c.beginPath(); c.moveTo(i*w/7,h); c.lineTo((i+1)*w/7,h); c.lineTo((i+4)*w/7,0); c.lineTo((i+3)*w/7,0); c.fill(); } },
  xadrez(c,w,h){ const n=8,q=w/n; for(let y=0;y*q<h;y++) for(let x=0;x<n;x++) if((x+y)%2) c.fillRect(x*q,y*q,q,q); },
  estrelas(c,w,h,s){ for(let i=0;i<46;i++){ const a=hash('e'+i+s),x=a%997/997*w,y=(a>>>10)%991/991*h,r=w*(.004+(a>>>20)%9/900); c.globalAlpha=.4+(i%5)*.15; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); if(i%9===0){ ln(c,[[x-r*4,y],[x+r*4,y]],r*.5); ln(c,[[x,y-r*4],[x,y+r*4]],r*.5); } } },
  montanha(c,w,h,s){ for(let k=0;k<3;k++){ c.globalAlpha=.35+k*.3; c.beginPath(); c.moveTo(0,h); for(let i=0;i<=8;i++) c.lineTo(w*i/8,h*(.3+k*.2+(i%2?.0:.2)+(hash('m'+i+k+s)%100)/900)); c.lineTo(w,h); c.fill(); } },
  aneis(c,w,h){ for(let i=1;i<8;i++){ c.globalAlpha=1-i*.11; c.lineWidth=w*.014; c.beginPath(); c.arc(w/2,h/2,i*Math.min(w,h)*.068,0,7); c.stroke(); } },
  sol(c,w,h){ const R=Math.min(w,h)*.2; c.beginPath(); c.arc(w/2,h/2,R,0,7); c.fill(); for(let i=0;i<16;i++){ const a=i/16*2*PI,q=i%2?1.6:2.1; ln(c,[[w/2+R*1.25*Math.cos(a),h/2+R*1.25*Math.sin(a)],[w/2+R*q*Math.cos(a),h/2+R*q*Math.sin(a)]],w*.022); } },
  mola(c,w,h){ for(let k=0;k<3;k++){ const P=[]; for(let i=0;i<=220;i++){ const t=i/220; P.push([w*(.05+.9*t)+w*.018*Math.cos(t*PI*44),h*(.28+k*.22)+h*.075*Math.sin(t*PI*44)]); } ln(c,P,w*.009); } },
  raio(c,w,h){ c.beginPath(); [[.56,.06],[.28,.56],[.47,.56],[.40,.95],[.74,.4],[.54,.4],[.66,.06]].forEach((p,i)=>c[i?'lineTo':'moveTo'](w*(.5+(p[0]-.5)*h/w*.8),h*p[1])); c.fill(); },
  dente(c,w,h){ for(let k=0;k<3;k++){ c.globalAlpha=1-k*.3; const P=[]; for(let i=0;i<=12;i++) P.push([w*i/12,h*(.38+k*.13+(i%2?-.17:.12))]); ln(c,P,w*.02); } },
  bolhas(c,w,h,s){ for(let i=0;i<22;i++){ const a=hash('b'+i+s); c.globalAlpha=.25+(a%60)/90; c.beginPath(); c.arc(a%997/997*w,(a>>>10)%991/991*h,w*(.015+(a>>>20)%10/130),0,7); i%2?c.fill():(c.lineWidth=w*.01,c.stroke()); } },
  ecos(c,w,h){ for(let i=0;i<7;i++){ c.globalAlpha=1-i*.135; const z=h*(.36-i*.043); c.fillRect(w*(.08+i*.13),h/2-z,w*.055,z*2); } },
  arcos(c,w,h){ for(let i=0;i<7;i++){ c.globalAlpha=1-i*.12; c.lineWidth=w*.02; c.beginPath(); c.arc(w/2,h*.95,w*(.08+i*.07),PI,2*PI); c.stroke(); } },
  pixels(c,w,h,s){ const q=w/12; for(let x=0;x<12;x++){ const n=1+hash('p'+x+s)%Math.max(2,Math.floor(h/q)); for(let y=0;y<n;y++){ c.globalAlpha=1-y*.08; c.fillRect(x*q+1,h-(y+1)*q+1,q-2,q-2); } } },
  flocos(c,w,h){ for(const [x,y,r] of [[.3,.4,.2],[.7,.3,.13],[.66,.72,.18]]) for(let i=0;i<6;i++){ const a=i*PI/3,X=x*w,Y=y*h,R=r*w; ln(c,[[X,Y],[X+R*Math.cos(a),Y+R*Math.sin(a)]],w*.012); for(const s of [-.5,.5]) ln(c,[[X+R*.6*Math.cos(a),Y+R*.6*Math.sin(a)],[X+R*.9*Math.cos(a+s*.6),Y+R*.9*Math.sin(a+s*.6)]],w*.01); } },
  rede(c,w,h){ const L=[3,5,5,3,1],Q=L.map((n,i)=>Array.from({length:n},(_,j)=>[w*(.1+.8*i/4),h*(j+1)/(n+1)])); c.globalAlpha=.45; for(let i=0;i<4;i++) for(const a of Q[i]) for(const b of Q[i+1]) ln(c,[a,b],w*.005); c.globalAlpha=1; for(const p of Q.flat()){ c.beginPath(); c.arc(p[0],p[1],w*.017,0,7); c.fill(); } } };
const arte=(nome,w,h,cor,s,g,al=1)=>pc('pl'+[w,h],()=>plano(w,h),{t:'papel',r:.5,x:{k:'ar'+[nome,w,h,cor,s,al],w:Math.round(Math.min(768,w*5)),h:Math.round(Math.min(768,h*5)),f:(c,W,H)=>{ const b=document.createElement('canvas'); b.width=W; b.height=H; const q=b.getContext('2d'); q.fillStyle=q.strokeStyle=cor; q.lineJoin=q.lineCap='round'; ARTE[nome](q,W,H,hash(s)%7); c.globalAlpha=al; c.drawImage(b,0,0); }}},g,1,1);
// ---------------------------------------------------------------- pecas comuns
const marca=L=>{ const p=L[L.length-1]; p.z=1; (L.K=L.K||[]).push(p); };
const giro=v=>RZ(-(-135+270*Math.min(1,Math.max(0,v)))*PI/180);
/** Knob em (x,y,z), raio R, valor 0 a 1. */
function knob(L,tp,x,y,z,R,v,cor){ const g=M(T(x,y,z),giro(v),E(R/10)), risco=(c,y0,y1,z0,w=1.3)=>L.push(cx(w,y1-y0,.5,.4,.2,fosco(c,.5),M(g,T(0,(y0+y1)/2,z0)))); const t=(k,P,m,es,s)=>L.push(pc('kn'+k,()=>torno(P,s||44,es),m,g));
  if(tp==='galinha'){ const c=cor||'#17171a'; t('g0',[[9.4,0],[9.4,1.4],[8.6,2],[0,2]],plast(c)); L.push(pc('kng',()=>ergue(livre([[0,13.4],[-2.2,9.2],[-3.4,4],[-3.7,-3],[-2.6,-8.6],[0,-9.6],[2.6,-8.6],[3.7,-3],[3.4,4],[2.2,9.2]]),11,1.6,1.2),plast(c),M(g,T(0,0,1.6)))); risco(claro(c)?'#2a2320':'#f6f1e6',4,12,12.4,1.1); }
  else if(tp==='saia'){ t('s0',[[13,0],[13,.8],[9,3.6],[8,4.2,1],[7.2,12,1],[6.6,12.7],[0,12.7]],plast(cor||'#141416'),[24,.05]); t('s1',[[5.6,12.7],[5.4,13.2],[0,13.2]],escov('#cfd2d6')); risco('#f4f1ea',8.8,12.4,3.1,1); }
  else if(tp==='ouro'){ t('o0',[[10,0],[10,1.2],[9,2,1],[8.6,10.6,1],[8.2,11.4],[0,11.4]],plast('#121214'),[30,.035]); t('o1',[[7.6,11.4],[7.4,12.2],[0,12.2]],{t:'disco',c:'#e6bd62',r:.3,m:1,q:[7.6,60,0,0]}); risco('#121214',2.5,7.2,12,1.1); }
  else if(tp==='cromo'){ t('c0',[[9.4,0],[9.4,.8],[8.8,1.2,1],[8.6,12,1],[7.9,13],[0,13]],metal(cor||'#c9ccd1',.24),[36,.05]); risco('#15151a',2.6,7.6,12.9,1.3); }
  else if(tp==='hex'){ L.push(pc('knh',()=>ergue(circ(9.6,7),4,.8,.6),plast(cor||'#17171a'),g)); t('h1',[[7.4,4,1],[7,12,1],[6.3,12.8],[0,12.8]],plast(cor||'#17171a'),[14,.09]); risco(cor&&claro(cor)?'#1b1b1e':'#ffffff',1.4,9.2,12.7,1.4); }
  else if(tp==='liso'){ t('l0',[[9.6,0],[9.3,9.5],[8,12],[5,13],[0,13.3]],plast(cor||'#efe8d6',.25)); risco(cor&&!claro(cor)?'#f6f1e6':'#26221f',3,9,12.4,1.4); }
  else { t('p0',[[10.4,0],[10.4,1.6],[9.4,2.6],[8.6,3,1],[7.8,12.4,1],[7,13.2],[0,13.2]],plast(cor||'#161618'),[18,.09]); risco(cor&&claro(cor)?'#1b1b1e':'#f6f3ea',1.6,9.8,13,1.5); } marca(L); }
function chave(L,x,y,z,R=6.2){ const g=M(T(x,y,z),E(R/6.2)); L.push(pc('po',()=>ergue(circ(8,6),3,.6),NIQ,g),pc('pi',()=>torno([[5.7,3],[5.7,8],[5.9,9.2],[5.9,12],[5,13.4],[2.6,14.2],[0,14.4]],40),CROMO,g)); }
const brilho=pc('pl2,2',()=>plano(2,2),{t:'brilho',x:{k:'halo',w:64,h:64,f:c=>{ const g=c.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,.75)'); g.addColorStop(.3,'rgba(255,255,255,.22)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,64,64); }}},null,8,1);
const HALO={}; function led(L,x,y,z,R,on,cor='#ff3b30'){ const g=M(T(x,y,z),E(R)); L.push(pc('la',()=>torno([[1.5,0],[1.5,.35],[1.15,.7],[1.05,.5]],28),CROMO,g),pc('le',()=>torno([[1,0],[1,.7],[.8,1.2],[.42,1.5],[0,1.6]],24),on?{t:'luz',c:cor,r:.2,v:2.4}:{t:'liso',c:'#3a1512',r:.15},g)); if(on){ const m=HALO[cor]||(HALO[cor]={t:'brilho',v:.95,x:{k:'halo'+cor,w:64,h:64,f:c=>{ const q=c.createRadialGradient(32,32,0,32,32,32); q.addColorStop(0,cor+'cc'); q.addColorStop(.25,cor+'50'); q.addColorStop(1,cor+'00'); c.fillStyle=q; c.fillRect(0,0,64,64); }}}); L.push(pc('pl2,2',()=>plano(2,2),m,M(T(x,y,z+1.7*R),E(R*4.6)),9,1)); } }
const paraf=(L,x,y,z,R=2.6)=>{ const g=M(T(x,y,z),RZ((x*7+y*3)%3),E(R)); L.push(pc('pf',()=>torno([[1,0],[1,.25],[.75,.5],[0,.6]],20),NIQ,g),cx(1.4,.22,.05,.02,.01,fosco('#1a1918'),M(g,T(0,0,.58)))); };
const jack=(L,x,y,z,l,R=5.4)=>L.push(pc('jk',()=>torno([[1.25,0],[1.25,.5],[1,.55],[1,1.2],[.62,1.2],[.62,.6],[0,.6]],28),NIQ,M(T(x,y,z),RY(l*PI/2),E(R))));
const alav=(L,x,y,z,v,h)=>{ L.push(pc('al0',()=>ergue(circ(4.4,6),2,.5),NIQ,T(x,y,z)),pc('al1',()=>torno([[1.2,0],[1.5,8],[1.9,11],[1.2,12.4],[0,12.8]],20),CROMO,M(T(x,y,z+1.5),h?RY((v-.5)*.9):RX(-(v-.5)*.9)))); };
const sombra=(w,h,b,al,g)=>pc('pl'+[w+4*b,h+4*b],()=>plano(w+4*b,h+4*b),{t:'sombra',al,p:[w/2,h/2,0,0],q:[Math.min(w,h)*.12,b*2,0,0]},g,-5,1);
/** Distribui n controles numa area: devolve [[x,y]...] e o raio que cabe. */
function grade(n,w,h,mx,tri){ if(n<1) return {R:mx,P:[]}; let me=null; for(let c=1;c<=Math.min(n,6);c++){ const l=Math.ceil(n/c), R=Math.min(w/c*.40,h/l*.42,mx); if(!me||R>me.R+.01) me={c,l,R}; } const P=[]; let k=0; for(let y=0;y<me.l;y++){ let q=Math.min(me.c,n-k); if(tri&&n===3&&me.l===1){ return {R:me.R,P:[[-w/3,h*.14],[w/3,h*.14],[0,-h*.24]]}; } if(me.l>1) q=Math.min(q,Math.ceil((n-k)/(me.l-y))); for(let x=0;x<q;x++) P.push([w/q*(x+.5)-w/2,h/2-h/me.l*(y+.5)]); k+=q; } return {R:me.R,P}; }

// ---------------------------------------------------------------- pedais: formato | cor | tinta | knob:cor | estampa | letra
const PD={};
const poe=(t)=>t.trim().split('\n').forEach(l=>{ const [n,s,c,i,k,a,ft]=l.split('|').map(x=>x.trim()); PD[n]={s,c,i,k:(k||'padrao').split(':'),a:a||'nada',ft:ft||'reta'}; });
poe(`COMP|b|#a3232b|#f6efe2|hex|nada|serif
COMP4|c|#2f6f9f|#f3f6f8|padrao|nada|reta
S-Comp|m|#d9d3c4|#26231f|cromo|aneis|reta
Micro Boost|b|#e6e1d5|#26231f|hex|nada|serif
AC Boost|m|#c99a2e|#2a1d10|padrao|sol|serif
B-Boost|m|#8f3c22|#f5e3c6|liso:#efe3c8|onda|serif
P-Boost|m|#2f7d73|#eafaf4|padrao|raios|larga
14 Boost|b|#b9bcc0|#7a1f22|cromo|estrelas|mao
FAT BB|m|#b4552b|#fbe9cf|galinha:#efe3c8|listras|larga
Boost|b|#c9ccd0|#1d3f7a|padrao|raio|larga
OD 9|t|#3f8f57|#f2f7ee|padrao|nada|reta
Yellow OD|b|#e0b21d|#2a2413|hex|nada|larga
Penesas|l|#b98d3c|#3a2412|liso:#6b1f1a|montanha|serif
Super OD|c|#e3bd2b|#2b2512|padrao|nada|reta
Blues OD|c|#2b57a6|#eef3fb|padrao|nada|reta
AC Refiner|b|#7a4a26|#f3e2c4|liso|aneis|serif
AC Sim|c|#9b6a3a|#fff1d8|padrao|nada|serif
T-Wah|g|#c4c7ca|#7a2320|padrao|onda|larga
A-WAH|m|#5a3b8c|#f0e6ff|cromo|onda|reta
Step Filter|l|#23272e|#ffb347|cromo|pixels|maq
OCTA|c|#6b4a32|#f6e7cf|padrao|nada|reta
Pitch|m|#26344f|#8fd3ff|cromo|dente|maq
P-Bend|m|#7d2a52|#ffd9ea|cromo|arcos|reta
Harmonizer 1|l|#1f4d5c|#d8f5ff|cromo|onda|reta
Harmonizer 2|l|#4a2b5e|#f2dcff|cromo|onda|reta
Harmony 1|l|#1f4d5c|#d8f5ff|cromo|onda|reta
Harmony 2|l|#4a2b5e|#f2dcff|cromo|onda|reta
Ring Mod|m|#2b2d31|#ff6f4e|galinha:#efe3c8|aneis|maq
Saturate|m|#8c2d1f|#ffe3b8|saia|raios|larga
Auto Swell|m|#3d6f8f|#eaf6ff|liso|montanha|mao
Hold|b|#38556b|#e6f4ff|liso|aneis|reta
Freeze|m|#a9cfe0|#16384a|cromo|flocos|reta
Green OD|t|#4f9a5d|#f4f8ea|padrao|nada|reta
Swarm|m|#d58a24|#2b1a08|padrao|bolhas|larga
Scream OD|m|#256b43|#d9ffdf|cromo|dente|larga
Force|m|#e9e4d6|#2c2a26|padrao|nada|larga
Tube|m|#6a3a22|#ffd8a0|galinha:#efe3c8|raios|serif
Blues Master|g|#26282c|#d8d2c2|ouro|nada|serif
Master OD|g|#1d1d20|#e0b454|ouro|listras|larga
TaiChi OD|m|#5b2d83|#f7dcff|liso|sol|mao
Timmy OD|m|#8fa6b8|#14202b|padrao|nada|mao
Precise OD|b|#17181b|#e9edf0|cromo|faixas|maq
Empire OD|m|#5e2440|#f3cf82|ouro|sol|serif
Lazaro|g|#c3c6c8|#a3211f|padrao|nada|larga
Red Haze|r|#b3211f|#f7e9d8|padrao|nada|larga
Sora Fuzz|g|#8f9698|#1a1b1d|galinha|raios|larga
Plustortion|b|#d9a514|#231d0c|hex|nada|serif
SM Dist|c|#d9691c|#24170c|padrao|nada|reta
Darktale|m|#1a1a1c|#eceae4|padrao|nada|larga
Chief|g|#1b1b1d|#e8e3d4|ouro|nada|serif
Master Dist|g|#232327|#d8453a|ouro|dente|larga
La Charger|m|#c0281f|#fff1dc|padrao|raio|larga
Revolt|m|#6d1a22|#f4d9c4|cromo|dente|larga
Flagman Dist|m|#18181a|#e0b454|ouro|listras|serif
Flex OD|c|#3b4a55|#ffcf6b|padrao|nada|reta
Bass OD|c|#cdb31f|#2b260f|padrao|nada|reta
Black Bass|l|#141416|#dfe5e8|cromo|aneis|maq
Bass Hammer|l|#2a2522|#e4c48e|saia|nada|serif
A-Chorus|g|#8f9a9f|#1b2a33|saia|onda|reta
G-Chorus|m|#4b86a8|#f2fbff|padrao|onda|mao
C-Chorus|b|#2f8fa3|#eafcff|hex|onda|reta
B-Chorus|c|#6fb3d6|#14303f|padrao|nada|reta
M-Chorus|l|#3a4f9c|#e6ecff|cromo|onda|reta
Jet|g|#c5c8ca|#2a4f8a|padrao|arcos|larga
B-Jet|c|#6a4aa0|#f4ecff|padrao|nada|reta
N-Jet|m|#2f3f5a|#a8d4ff|cromo|arcos|larga
Trem Jet|l|#52306e|#ffd2f2|cromo|arcos|larga
V-Roto|v|#7a4a28|#f2ddb8|saia|nada|serif
G-Roto|m|#6a4a34|#ffe2b3|liso|aneis|serif
Vibrato|c|#3f8fb8|#f0faff|padrao|nada|reta
Vibrato T|c|#7bb5c4|#17323b|padrao|nada|reta
O-Phase|b|#d8641c|#241509|hex|nada|serif
G-Phase|c|#4f8a3c|#f3fae8|padrao|nada|reta
S-Phase|g|#c9cbcd|#c0471f|padrao|onda|larga
Pan Phase|l|#8a3d6b|#ffe0f2|cromo|onda|reta
M-Vibe|b|#3a3f6b|#dfe4ff|hex|bolhas|mao
Vibe|e|#4a4d50|#f0ead8|galinha:#efe3c8|onda|mao
O-Trem|m|#3f7a4f|#eaffe6|liso|onda|serif
Sine Trem|m|#2c6e8f|#dff5ff|cromo|onda|maq
Triangle Trem|m|#a8622a|#fff0d8|cromo|dente|maq
Bias Trem|m|#7d2d2d|#ffe2cf|galinha:#efe3c8|onda|serif
Detune|m|#5d7f3a|#f3ffe0|cromo|aneis|reta
Bit Smash|m|#1e2430|#6dff9a|cromo|pixels|maq
BBD Delay S|l|#5a3a78|#f0e2ff|saia|ecos|reta
Digital Delay S|l|#dfe2e4|#1d5fa8|cromo|ecos|maq
Tape Delay S|e|#3a4a3f|#efe6cc|galinha:#efe3c8|nada|serif
Ambience 1|l|#1f3a4a|#a6e6f2|cromo|estrelas|reta
Ambience 2|l|#2e2548|#cdb9ff|cromo|estrelas|reta
Pure|c|#e4e6e8|#1f4f8a|padrao|nada|reta
Analog|m|#7a2f3a|#ffe3dc|liso|ecos|serif
Tape|e|#7a3b26|#f5e4c4|galinha:#efe3c8|nada|serif
Ping Pong|l|#1d6a5a|#e6fff6|padrao|ecos|larga
Slapback|b|#c98a3a|#2a1a0a|hex|ecos|mao
Sweep Echo|m|#33508a|#dbe8ff|cromo|arcos|mao
Ring Echo|m|#3a3530|#ff9a5a|galinha:#efe3c8|aneis|maq
Tube|m|#6a3a22|#ffd8a0|galinha:#efe3c8|raios|serif
M-Echo|e|#2b2c30|#d8dde0|cromo|nada|larga
Sweet Echo|m|#c46a7d|#fff0f2|liso|bolhas|mao
999 Echo|e|#4a5a3a|#f0e9c8|saia|nada|maq
Vintage Rack|e|#23262b|#dfe3e8|saia|nada|maq
Lofi Echo|m|#8a7a52|#2a2416|galinha|pixels|maq
Rev Echo|m|#404a5e|#ffd98a|cromo|ecos|reta
Dual Echo|l|#254a78|#e2efff|padrao|ecos|reta
Ice Delay|l|#b8dcea|#123a52|cromo|flocos|reta
Broken Delay|m|#2a2a2d|#ff5a4a|cromo|dente|maq
Room|m|#7a5a3a|#ffeccd|liso|arcos|serif
Hall|m|#6a2430|#f7d7a8|ouro|arcos|serif
Church|m|#3b2f5a|#ffe09a|ouro|arcos|serif
Plate|g|#b7bcc0|#1f2a33|cromo|aneis|larga
Spring|c|#4a9a93|#f0fffb|padrao|nada|reta
Tube Spring|e|#a07a4a|#2b1c0c|galinha:#efe3c8|mola|mao
Amp Spring|g|#2a2826|#d9cfb8|saia|mola|mao
Studio|l|#3b4148|#e6ecf0|cromo|aneis|reta
Club|l|#5a1f3a|#ffb6d6|padrao|bolhas|mao
Concert|l|#5a1f22|#f3cf82|ouro|arcos|serif
Arena|l|#1f2f52|#cfe0ff|cromo|raios|larga
N-Star|m|#141a33|#cfd8ff|cromo|estrelas|reta
Deepsea|m|#0f4a5c|#9ff0ff|liso|onda|mao
Sweet Space|l|#6a4a8f|#ffe2ff|liso|estrelas|mao
Shimmer|l|#8fa8c4|#1a2744|cromo|estrelas|mao
Gate 1|b|#2c2e33|#e8eaee|hex|nada|reta
Gate 2|c|#5b6066|#f1f3f5|padrao|nada|reta
Gate 3|m|#1d1f24|#7ff0e4|cromo|dente|maq
V-Wah|w|#1b1b1d|#d9dce0|x|nada|reta
C-Wah|w|#232325|#d9dce0|x|nada|larga
P-Wah|w|#26262b|#b06cff|x|nada|reta
S-Wah|w|#7a1f22|#ffe6c9|x|nada|mao
B-Wah|w|#27418a|#e6eeff|x|nada|larga
Hammy|w|#b3201f|#ffffff|x|nada|larga
Volume|w|#2a2c30|#e6e9ec|x|nada|reta
Serra Sueca|m|#30363b|#ff8a3c|cromo|dente|larga
Metal Cavado|m|#2b2d33|#ff4b3a|cromo|raio|larga
Ouro Velho|l|#c79a3c|#2f1d0c|liso:#3a2412|sol|serif
Oitavador|c|#7a5232|#fbeed6|padrao|nada|reta
Breu|l|#17131f|#c9b3ff|cromo|ecos|serif
Pelucia|g|#b9bcbf|#b3261e|cromo|nada|mao
Faisca|m|#e8d9b4|#7a2a1a|galinha|raio|serif
Fuzz Oitavado|l|#5a2f8f|#ffd23a|cromo|aneis|mao
Coro Dimensao|l|#6f8fa8|#f4fbff|liso|onda|reta
Caixa Giratoria|v|#7a4522|#f3dfae|cromo|nada|serif`);
const COR=[['#4f7a3a','#c0772a','#2f6f8f'],['#26262b'],['#a8452a','#2f7d5a','#c79a2a','#5a2f6e','#2b2d33','#8a2230'],0,['#2c2e33'],0,['#1f4d5c','#2f4a3a','#4a2b5e'],['#3a5fa0','#7a3d7a','#2f8f8f','#5a4a9a'],['#5a3a78','#254a78','#7a3b26'],['#1f5a6a','#4a3a7a','#7a5a3a'],['#2a2c30'],['#12302e']];
const SL=['mola','x','dente','','nada','','nada','onda','ecos','arcos','x','rede'];
// os nossos pedais instalados pelo programa em outro idioma sao o mesmo desenho
for(const l of `Serra Sueca|Swedish Saw|Sierra Sueca
Metal Cavado|Scooped Metal|Metal Hueco
Ouro Velho|Old Gold|Oro Viejo
Pelucia|Plush|Peluche
Faisca|Spark|Chispa
Fuzz Oitavado|Octave Fuzz|Fuzz Octavado
Oitavador|Octaver|Octavador
Breu|Dark Echo|Eco Oscuro
Coro Dimensao|Dim Chorus|Coro Dimension
Caixa Giratoria|Rotary Cabinet|Caja Giratoria`.split(/\r?\n/)){ const [p,...o]=l.split('|'); for(const n of o) PD[n]=PD[p]; }
/** Ficha do pedal: a tabela, ou uma inventada do nome (efeitos proprios). */
function ficha(f,nm){ const n=String(nm).trim(), a=PD[n]; if(a&&!((f===2||f===0)&&n==='Tape')) return a; const h=hash(n), C=COR[f]||COR[2], c=C[h%C.length]; return {s:f===1||f===10?'w':f===6?'q':'m',c,i:claro(c)?'#1f1b18':'#f6f0e2',k:[['padrao','cromo','liso','hex'][(h>>>6)%4]],a:SL[f]==='x'?'nada':SL[f]||'onda',ft:['reta','larga','serif','maq'][(h>>>9)%4]}; }
/** Monta um pedal. V: valores 0 a 1 dos knobs; W: chaves [0/1]. */
const ACENTO={Pelucia:'Pelúcia',Faisca:'Faísca','Coro Dimensao':'Coro Dimensão','Caixa Giratoria':'Caixa Giratória'};
function pedal(f,nm,on,V,W){ const F=ficha(f,nm), L=[], n=V.length, p=nm==='Penesas'||F.c==='#c79a3c'?{t:'pinta',c:F.c,r:.36,m:.55,v:1.6,q:[0,0,0,.25],e:3}:pinta(F.c,1.7,.05), rot=[-.40,.34], hh=hash(nm); nm=ACENTO[nm]||nm; let w,h,d, tilt; const kn=(R,x,y,z,v)=>knob(L,F.k[0],x,y,z,R,v,F.k[1]);
  const ledC=['#ff3b30','#ff3b30','#3ea0ff','#48e06a','#ffb52e'][hh%5];
  const poeK=(cx0,cy0,aw,ah,z,mx,tri)=>{ const q=grade(n+0,aw,ah,mx,tri); q.P.forEach((a,i)=>kn(q.R,cx0+a[0],cy0+a[1],typeof z==='function'?z(cy0+a[1]):z,V[i])); };
  if(F.s==='w'){ w=104; h=262; d=64; const a=-.13+.2*((V.length?V[0]:.5)-.5)*2*.55, C=livre([[-41,-122],[41,-122],[44,-40],[47,70],[44,108],[30,122],[-30,122],[-44,108],[-47,70],[-44,-40]]); const g=M(T(0,0,34),RX(a)); L.push(pc('wb',()=>ergue(livre([[-50,-126],[50,-126],[53,70],[49,112],[34,128],[-34,128],[-49,112],[-53,70]]),22,3,1.5),martel(F.c)),pc('wr',()=>ergue(C,18,4,0),pinta(F.c,1.5),g),pc('wg',()=>ergue(C.map(c=>[c[0]*.86,c[1]*.9,c[2],c[3]]),3.4,1.2),BORR,M(g,T(0,4,17.6))));
    for(const s of [-1,1]) L.push(pc('wt'+s,()=>cano([[-0,-108,0],[0,-40,0],[0,40,0],[0,100,0]],1.5,10),CROMO,M(g,T(s*41.5,2,18.6)))); L.push(cx(66,17,1.4,3,.6,escov('#c9ccd0'),M(g,T(0,-101,20.6)))); if(V.length){ const q=cx(8,8,1,2,.4,BORR,M(g,T(0,40,20.4))); L.push(q); marca(L); } L.push(texto(nm,60,13,'#17171a',F.ft,M(g,T(0,-101,22.4)))); L.push(pc('wx',()=>torno([[5,-54],[5,54]],20),NIQ,M(T(0,0,28),RY(PI/2)))); jack(L,52,60,12,1); jack(L,-52,60,12,-1); led(L,0,121,21,3,on,ledC); rot[0]=-.52; rot[1]=.42; V.slice(1,4).forEach((v,i)=>{ L.push(pc('kl',()=>torno([[1,0],[1,.9,1],[.9,1.2],[0,1.2]],24,[14,.08]),PRETO,M(T(51.5,20-i*24,12),RY(PI/2),E(6.5),giro(v)))); marca(L); }); }
  else if(F.s==='r'){ w=h=172; d=48; L.push(pc('rd',()=>torno([[86,0],[85,9],[79,22],[72,31],[64,35.5],[52,37.4],[0,38]],72),martel(F.c)),pc('rr',()=>torno([[88,0],[88,5],[84,7]],72),BORR)); V.slice(0,4).forEach((v,i)=>{ const m=Math.min(n,4); kn(14,(i-(m-1)/2)*(m>2?36:62),38,36.4,v); }); chave(L,0,-34,37,9); L.push(texto(nm,96,17,F.i,F.ft,T(0,3,38.4))); led(L,0,63,34.5,3,on,ledC); }
  else if(F.s==='v'){ w=300; h=330; d=190; rot[0]=.16; rot[1]=-.42; const m={t:'madeira',c:F.c,d:'#4a2814',r:.35,b:.12,e:.05,q:[0,0,0,0]}; L.push(cx(w,h,d,5,3,m,T(0,0,-d/2)),cx(w-34,h-34,3,3,1,fosco('#120e0b'),T(0,0,d/2-1.6))); for(let i=0;i<11;i++) if(i!==5) L.push(cx(w-46,15,9,2,1.6,m,M(T(0,h/2-36-i*25.6,d/2+2),RX(.55)))); L.push(cx(w-34,32,5,3,1,m,T(0,-1,d/2+1)),texto(nm,130,22,F.i,F.ft,T(-50,-1,d/2+6.4))); V.slice(0,4).forEach((v,i)=>kn(11,46+i*30,-1,d/2+6,v)); led(L,-128,-1,d/2+6,4,on,'#ffb52e'); }
  else if(F.s==='e'){ w=236; h=172; d=70; rot[0]=-.42; rot[1]=.22; L.push(cx(w,h,d-10,9,4,{t:'couro',c:F.c,r:.6,b:.3,e:.3}),cx(w-14,h-14,10,5,1.4,escov('#b9bbbd'),T(0,0,d-12))); const z=d-2; L.push(cx(w-36,66,2.6,4,.8,fosco('#0f1011'),T(0,36,z-.4)),cx(w-46,56,1.4,3,.5,fosco('#1b1c1e'),T(0,36,z+1.6))); for(const s of [-1,1]){ L.push(pc('bo',()=>torno([[23,0],[23,1.6],[22,2.2],[0,2.2]],48),{t:'disco',c:'#4a3626',r:.35,q:[23,90,0,0]},T(s*58,38,z+3)),pc('bp',()=>torno([[9,0],[9,3],[8,4],[2.4,4],[2.4,7],[0,7.4]],36),CROMO,T(s*58,38,z+5))); for(let i=0;i<3;i++) L.push(cx(3,10,1,1.4,.3,PRETO,M(T(s*58,38,z+9),RZ(i*2.094+(V[0]||0)*4),T(0,5.4,0)))); } L.push(cx(20,15,6,2,1,NIQ,T(0,14,z+3)),pc('ft',()=>cano([[-58,15.2,0],[-12,12,0],[12,12,0],[58,15.2,0]],.9,6),fosco('#3a2a1e',.4),T(0,0,z+6))); L.push(texto(nm,96,15,F.i,F.ft,T(0,52,z+3.4))); const q=grade(n,w-60,54,12.5); q.P.forEach((a,i)=>kn(q.R,a[0]-12,a[1]-40,z,V[i])); led(L,w/2-26,-26,z,3.4,on,ledC); alav(L,w/2-26,-50,z,on?1:0); if(F.a!=='nada') L.push(arte(F.a,60,40,F.i,nm,T(0,30,z+3.2),.7)); }
  else if(F.s==='q'){ w=Math.max(118,Math.min(196,40+n*13)); h=126; d=36; rot[0]=-.34; rot[1]=.26; L.push(cx(w,h,d,7,3,p),cx(w-14,74,1.6,3,.6,fosco('#121416'),T(0,19,d-.2))); const m=Math.min(n,15), pas=(w-30)/m; for(let i=0;i<9;i++) L.push(cx(w-24,.45,.2,.1,.05,fosco(i===4?'#a8b4b8':'#3c4447'),T(0,-9+i*7,d+1.4))); for(let i=0;i<m;i++){ const x=(i-(m-1)/2)*pas; L.push(cx(2.2,62,.5,1,.2,fosco('#000000'),T(x,19,d+1.4)),cx(Math.min(8.5,pas*.72),5.4,8,1.2,.9,plast(['#ff5a4a','#ffb52e','#ffe25a','#6fe07a','#4ad4e0','#5a9aff','#b07aff'][i%7]),T(x,-9+56*V[i],d+1.6)),cx(Math.min(8.5,pas*.72),.9,.4,.2,.1,fosco('#ffffff'),T(x,-9+56*V[i],d+9.5))); marca(L); } L.push(texto(nm,w*.5,13,F.i,F.ft,T(-w*.18,-32,d+.4))); chave(L,w/2-24,-42,d,6.6); led(L,w/2-46,-42,d,2.6,on,ledC); }
  else if(F.s==='c'||F.s==='t'){ w=73; h=129; d=48; const cp=F.s==='c', sl=.0011; L.push(cx(w,h,30,cp?6:9,3,p),pc('tp'+cp,()=>rampa(cp?caixa(w,81,17,5,3):caixa(w-3,76,13,7,2.4),sl),p,T(0,cp?-24:-25,28))); if(cp) L.push(pc('bpd',()=>rampa(caixa(60,56,3.2,3,1.2),0),BORR,M(T(0,-31.5,44),RX(.05)))); else L.push(cx(40,36,3,5,1.2,escov('#cfd2d5'),M(T(0,-38,40.4),RX(.04)))); const zt=cp?46:42; L.push(texto(nm,cp?60:58,cp?12.5:15,F.i,F.ft,M(T(0,cp?7.4:-3.4,cp?45.9:42),RX(.05)))); if(F.a!=='nada') L.push(arte(F.a,60,18,F.i,nm,T(0,24,30.3),.5)); const q=grade(n,65,n>4?42:30,10.4,n===3); q.P.forEach((a,i)=>kn(q.R,a[0],39+a[1],30,V[i])); led(L,0,58.5,30,2.2,on,'#ff3b30'); jack(L,w/2,28,16,1); jack(L,-w/2,28,16,-1); }
  else { const D={b:[61,112,31,6],m:[68,122,37,7],l:[124,100,36,7],g:[142,172,46,5]}[F.s]||[68,122,37,7]; [w,h]=D; let dd=D[2]; const wide=F.s==='l'||n>8, big=F.s==='g'; if(n>8&&F.s==='m') w=112; d=dd+12; const sl=big?.0016:0, z=y=>dd*(1+sl*y), tt=big?-Math.atan(dd*sl):0, at=(x,y,e=0)=>M(T(x,y,z(y)+e),RX(-tt));
    L.push(pc('pd'+[w,h,dd,D[3],sl],()=>rampa(caixa(w,h,dd,D[3],big?2:4,big?0:1.4),sl),big&&/^#[bc]/.test(F.c)?escov(F.c,.42):p)); if(big) for(const s of [-1,1]) L.push(cx(5,h-3,dd*.72,2,1,fosco('#1a1a1c'),T(s*(w/2+1.6),0,2)));
    const ah=h*(n>8?.56:n>5?.50:n>2?.42:.34), cy=h/2-ah/2-h*.05; const aY=-h*(big?.12:.10), aH=h*.34; if(F.a!=='nada') L.push(arte(F.a,w*.88,big||wide?h*.36:h*.46,F.i,nm,at(0,big||wide?-h*.14:-h*.12,.3),F.a==='raios'||F.a==='xadrez'?.28:.5));
    { const q=grade(n,w*.9,ah,big?17:wide?12.5:F.s==='b'?11:12,n===3&&!wide&&!big); const tR=Math.min(q.R,big?16:12); q.P.forEach((a,i)=>L.push(...(()=>{ const K=[]; const x=a[0], y=cy+a[1]; const s=L.length; knob(L,F.k[0],0,0,0,tR,V[i],F.k[1]); const m=at(x,y); for(let j=s;j<L.length;j++) L[j].g=M(m,L[j].g); return K; })())); }
    const ny=cy-ah/2-(big?14:h*.045), fy=-h/2+(big?30:wide?18:17); L.push(texto(nm,w*(big?.8:.84),big?26:wide?15:14,F.i,F.ft,at(0,ny-(n>8?1:3),.5))); if(W.length) W.slice(0,3).forEach((v,i)=>{ const s=L.length; alav(L,0,0,0,v); const m=wide?at([-17,17,-17][i],fy+(i>1?15:0)):at(-w*.34,fy-3+i*15); for(let j=s;j<L.length;j++) L[j].g=M(m,L[j].g); });
    chave(L,wide?w*.28:0,fy,z(fy),big?8.6:6.6); if(wide) chave(L,-w*.28,fy,z(fy),6.6); const lx=wide?0:big?w*.3:w*.3; led(L,lx,wide?fy:fy+(big?0:9),z(fy)+(big?.4:0),big?3.4:2.6,on,ledC); if(big||F.s==='l') for(const [x,y] of [[-1,1],[1,1],[-1,-1],[1,-1]]) paraf(L,x*(w/2-7),y*(h/2-7),z(y*(h/2-7))-.2,2.6); jack(L,w/2,h*.2,dd/2,1); jack(L,-w/2,h*.2,dd/2,-1); }
  if(rot[0]<0) L.push(sombra(w*.98,h*.98,Math.max(8,d*.42),.62,T(-d*.10,-d*.22,-1))); else L.push(sombra(w,d,26,.7,M(T(0,-h/2-1,0),RX(-PI/2))));
  return {pecas:L,box:[w/2+6,h/2,rot[0]<0?[0,d]:[-d/2,d/2+14]],rot,raio:Math.hypot(w,h,d)*.62}; }

// ---------------------------------------------------------------- amps e caixas. Revestimento: cor, tipo; tecido: 2 cores; painel; letra; knob; cantos; friso
const EST={ tweed:{c:'#b88a4a',d:'#7d5526',t:'pano',a:'#5a3a26',b:'#3b2417',p:'#c9ccd0',i:'#2a1a12',k:['galinha'],topo:1,al:'#5a3218'}, preta:{c:'#1c1c1e',t:'couro',a:'#a9adb0',b:'#5b5f63',p:'#0f1012',i:'#e8eaec',k:['saia'],ct:'#c9ccd0'}, prata:{c:'#1c1c1e',t:'couro',a:'#a2b0bd',b:'#56697a',p:'#c3c7ca',i:'#1d4f86',k:['saia'],ct:'#c9ccd0',fr:'#c9ccd0'},
  loja:{c:'#7d8a8f',t:'couro',a:'#c9c0a8',b:'#8f8568',p:'#e6dfca',i:'#26231f',k:['liso'],fr:'#f2ead6'}, cobre:{c:'#1a1a1c',t:'couro',a:'#8a5f3a',b:'#3d2415',p:'#a8512e',i:'#fbeeda',k:['galinha'],topo:1,fr:'#e0b454',lo:1}, jazz:{c:'#232527',t:'couro',a:'#4a4e52',b:'#2a2c2f',p:'#9fa5aa',i:'#14202a',k:['hex'],ct:'#2a2b2e',fr:'#c9ccd0'},
  luz:{c:'#23252b',t:'couro',a:'#8b8f94',b:'#5a5e63',p:'#e8dcc0',i:'#2a2320',k:['galinha'],fr:'#e8dcc0',ac:1}, estrela:{c:'#24262b',t:'couro',a:'#4a4f58',b:'#2b2e34',p:'#1a1b1d',i:'#e8e8ea',k:['cromo'],ct:'#c9ccd0',tr:1}, boutique:{c:'#23322c',t:'couro',a:'#b8a878',b:'#7a6a42',p:'#d9b75e',i:'#1f1a12',k:['ouro'],fr:'#d9b75e'}, extase:{c:'#1b1b1d',t:'couro',a:'#6a6458',b:'#3a362e',p:'#c4a04e',i:'#17140e',k:['ouro'],fr:'#c4a04e'},
  doutor:{c:'#6a1f22',t:'couro',a:'#c2b68e',b:'#86794f',p:'#d3d6d9',i:'#1c1c1e',k:['galinha']}, cavaleiro:{c:'#2a3350',t:'couro',a:'#b9ae92',b:'#75694c',p:'#b9bcc0',i:'#17203a',k:['cromo'],fr:'#e8dcc0'}, gato:{c:'#3a1f22',t:'couro',a:'#2b2622',b:'#171412',p:'#d8c9a0',i:'#241a12',k:['galinha:#efe3c8'],ac:1}, solo:{c:'#1d1d20',t:'couro',a:'#4b4d52',b:'#26272a',p:'#1c1d20',i:'#ececee',k:['liso:#e9e4d6'],ct:'#c9ccd0',grade:1},
  ingles:{c:'#18181a',t:'couro',a:'#9a8a5e',b:'#4a4028',p:'#d2a84c',i:'#1a150c',k:['ouro'],fr:'#e8dcc0',ct:'#17171a'}, ingles8:{c:'#17171a',t:'couro',a:'#4a494a',b:'#2a2a2c',p:'#cfa347',i:'#15120b',k:['ouro'],fr:'#e8dcc0',ct:'#17171a'}, bandeira:{c:'#16161a',t:'couro',a:'#8a7c56',b:'#40372a',p:'#d9b057',i:'#15120b',k:['ouro'],fr:'#d9b057',ct:'#17171a'}, mark:{c:'#19191b',t:'couro',a:'#4a3a2a',b:'#2a2018',p:'#1b1b1d',i:'#efe7d6',k:['cromo'],md:1}, duplo:{c:'#1b1b1e',t:'couro',a:'#3c3a38',b:'#1d1c1b',p:'#b9bdc1',i:'#141416',k:['padrao'],ct:'#c9ccd0',xd:1},
  laranja:{c:'#d8671c',t:'couro',a:'#a39a86',b:'#5f584a',p:'#efe8d8',i:'#2a1a0e',k:['padrao'],fr:'#efe8d8'}, bloco:{c:'#1f1f22',t:'couro',a:'#5a5d62',b:'#2c2e31',p:'#c9ccd0',fr:'#c9ccd0',i:'#17171a',k:['hex'],ct:'#c9ccd0',grade:1}, aguia:{c:'#23262d',t:'couro',a:'#46566a',b:'#273140',p:'#c7cbd0',i:'#14202e',k:['cromo'],ct:'#c9ccd0',grade:1}, forca:{c:'#1f1a1b',t:'couro',a:'#5a2a26',b:'#2c1614',p:'#1a1a1d',i:'#ff4b3a',k:['cromo:#c23a2e'],ct:'#2a2a2d',grade:1}, diesel:{c:'#26292d',t:'couro',a:'#3d444a',b:'#1f2327',p:'#a9b0b6',fr:'#8f979e',i:'#101214',k:['cromo'],ct:'#6f757b',grade:1},
  grave:{c:'#1b1c1f',t:'couro',a:'#8a9299',b:'#4a5157',p:'#c9cdd1',i:'#16324f',k:['saia'],ct:'#c9ccd0'}, acust:{c:'#6a4526',t:'madeira',d:'#3f2612',a:'#3a3028',b:'#231c16',p:'#2a211a',i:'#f3e2c4',k:['liso']}, nosso:{c:'#16302e',t:'couro',a:'#12211f',b:'#0a1413',p:'#0d1716',i:'#7ff0e4',k:['cromo'],fr:'#35c9bc',luzes:1} };
/* nome: estilo, formato (C combo, H cabecote, R rack) */
const AP=[['Tweedy','tweed','C'],['Bellman','tweed','C4'],['Dark','preta','C2'],['Silver','prata','C2'],['SUPDual','loja','C'],['Foxy Bass','cobre','H'],['Foxy 15','cobre','C'],['Foxy','cobre','C2'],['J-120','jazz','C2'],['Match','luz','C2'],['L-Star','estrela','C'],['BogSV','extase','C'],['Bog','extase','H'],['Z38','doutor','C2'],['Knights','cavaleiro','C'],['Bad-KT','gato','C'],['Solo100','solo','H'],['UK 8','ingles8','H'],['UK 9','ingles8','H'],['UK','ingles','H'],['Flagman','bandeira','H'],['Mess2C','mark','C'],['Mess4','mark','H'],['Mess Bass','estrela','H'],['Mess','duplo','H'],['Juice30','laranja','C'],['Juice','laranja','H'],['EV','bloco','H'],['Eagle','aguia','H'],['Power','forca','H'],['Dizz','diesel','H'],['Classic Bass','grave','H'],['Mini Bass','grave','C'],['Bass Pre','aguia','R'],['AC Pre','acust','R']];
const CP=[['SUP ZEP','loja','1'],['SUP Star','estrela','2'],['SUP','loja','2'],['TWD SUP','tweed','2'],['TWD','tweed','1'],['MATT TWD','tweed','2'],['DARK','preta','1'],['Dark','preta','2'],['Bellman 1','preta','2'],['Bellman 2','tweed','4'],['J-120','jazz','2'],['UK G12','ingles','1'],['UK GRN 1','ingles','2'],['UK TD','ingles','4'],['UK GRN 2','ingles','4'],['UK','ingles8','4'],['FOXY 1','cobre','1'],['FOXY 2','cobre','2'],['ROUT','loja','1'],['BogSV','extase','1'],['Bog','extase','4'],['Bad-KT','gato','1'],['Match','luz','2'],['MATT','luz','2'],['TOM','tweed','1'],['ACE','boutique','1'],['Mess','duplo','4'],['D STAR','estrela','1'],['US STO','mark','1'],['BOUTI','boutique','2'],['Freed','bloco','2'],['DB Rock','boutique','2'],['Blue SK','cavaleiro','2'],['EV','bloco','4'],['Eagle','aguia','4'],['Uban','estrela','4'],['Solo','solo','4'],['Juice','laranja','4'],['H-WAY','ingles8','4'],['Way','ingles8','4'],['Dumb','boutique','1'],['Dizz','diesel','4'],['TRP','doutor','4'],['King','cavaleiro','4'],['ADM','grave','4'],['Workman','aguia','4'],['US BASS','grave','1'],['F-TOP','preta','1'],['AMPG 1','grave','8'],['AMPG 2','grave','4'],['HACK','bloco','4'],['AC Dream','violao','D'],['AC','violao','D'],['OM','violao','O'],['JUMBO','violao','J'],['Bird','violao','B'],['GA','violao','O'],['Classic AC','violao','N'],['Mandolin','violao','M'],['Fretless','violao','F'],['Double','violao','X']];
const acha=(T0,nm)=>T0.find(a=>nm.startsWith(a[0]));
const pano=(S,F)=>({t:'pano',c:S.a,d:S.b,b:S.grade?.12:.2,e:S.lo?.055:.17,v:S.lo?1:.5,falantes:F});
const cobert=S=>S.t==='pano'?{t:'pano',c:S.c,d:S.d,b:.14,e:.2,v:.7}:S.t==='madeira'?{t:'madeira',c:S.c,d:S.d,r:.35,b:.1,e:.04}:{t:'couro',c:S.c,r:.66,b:.16,e:.15};
/** Caixa com moldura e tela. x,y: centro; dz: profundidade; F: alto-falantes. ta: altura livre no alto para o painel. */
function movel(L,S,w,h,dz,y,F,ta=0,nome,nota){ const m=cobert(S), g=T(0,y,0), e=26, zf=dz/2, fr=22, hh=h-ta, yb=y-ta/2; L.push(cx(w,h,dz-fr,16,5,m,M(g,T(0,0,-dz/2)))); 
  L.push(cx(e,h,fr+4,10,5,m,T(-w/2+e/2,y,zf-fr-3)),cx(e,h,fr+4,10,5,m,T(w/2-e/2,y,zf-fr-3)),cx(w,e,fr+4,10,5,m,T(0,y+h/2-e/2,zf-fr-3)),cx(w,e,fr+4,10,5,m,T(0,y-h/2+e/2,zf-fr-3))); if(ta) L.push(cx(w-e*1.4,14,fr+2,4,3,m,T(0,y+h/2-ta-4,zf-fr-3)));
  const tw=w-2*e+4, th=hh-2*e+(ta?14:4), ty=yb+(ta?6:0); L.push(cx(tw,th,4,3,1,pano(S,F.map(q=>[q[0],q[1]-ty,q[2]])),T(0,ty,zf-fr+2)));
  if(S.fr){ const q=ret(tw-3,th-3,4,5).map(c=>[c[0],c[1],0]); q.push(q[0]); L.push(pc('fr'+[tw,th],()=>cano(q,2.6,8),/^#(e8|ef|f2)/.test(S.fr)?plast(S.fr):metal(S.fr,.3),T(0,ty,zf-fr+7))); }
  if(S.ct) for(const a of [-1,1]) for(const b of [-1,1]) L.push(cx(38,38,14,13,6,/^#(1|2)/.test(S.ct)?plast(S.ct):metal(S.ct,.25),T(a*(w/2-17),y+b*(h/2-17),zf-9)),cx(9,9,2,4,1,NIQ,T(a*(w/2-14),y+b*(h/2-14),zf+4)));
  if(nome){ const nw=Math.min(tw*.42,190), nh=S.ac?46:34, nx=S.ac?0:-tw/2+nw/2+20, nyy=S.ac?ty+th/2-34:ty+th/2-30; if(S.ac||S.luzes){ L.push(cx(nw+16,nh,4,8,1.5,on3(nota)?{t:'luz',c:S.luzes?'#35c9bc':'#ffe9b8',r:.4,v:S.luzes?.5:.95}:plast('#8f8468'),T(nx,nyy,zf-fr+6)),texto(nome,nw,nh*.66,'#17140f','larga',T(nx,nyy,zf-fr+10.6))); } else L.push(cx(nw+14,nh,4,6,1.5,/^#(1|2)/.test(S.c)||S.t!=='couro'?plast('#141416'):plast('#f2ead6'),T(nx,nyy,zf-fr+6)),texto(nome,nw,nh*.62,/^#(1|2)/.test(S.c)||S.t!=='couro'?'#f4ecd8':'#1c1814',S.t==='pano'||S.lo?'serif':'larga',T(nx,nyy,zf-fr+10.6))); }
  for(const a of [-1,1]) L.push(pc('pe',()=>torno([[15,0],[13,12],[0,12]],24),fosco('#141416'),M(T(a*(w/2-44),y-h/2+1,dz/2-44),RX(PI/2)))); }
const on3=o=>!!(o&&o.on);
const alca=(L,y,larg=150,cor='#1a1a1c')=>{ L.push(pc('ac'+larg,()=>cano(Array.from({length:13},(_,i)=>{ const t=i/12; return [(t-.5)*larg,24*Math.pow(Math.sin(t*PI),.45),0]; }),8,12),{t:'couro',c:cor,r:.5,b:.2,e:.2},M(T(0,y,0),E(1,1,1.5)))); for(const s of [-1,1]) L.push(cx(24,26,8,5,2,NIQ,M(T(s*larg/2,y,0),RX(-PI/2)))); };
/** Painel de comandos: w x h, com knobs e luz. g: onde fica. */
function comandos(L,S,w,h,V,W,on,g,nome){ const s=L.length, n=V.length, q=S.k[0].split(':'); L.push(cx(w,h,5,3,1.2,/^#(0|1|2)/.test(S.p)?fosco(S.p,.45):escov(S.p,.34),null)); if(S.xd) L.push(arte('xadrez',w*.98,h*.94,'#8f959b','x',T(0,0,5.3),.35)); const x0=-w/2+(nome?w*.26:w*.09), x1=w/2-w*.15-W.length*20, R=Math.min(h*.27,(x1-x0)/n*.40,19); if(nome) L.push(texto(nome,w*.2,h*.42,S.i,'serif',T(-w/2+w*.13,0,5.6)));
  V.forEach((v,i)=>{ const x=x0+(x1-x0)*(i+.5)/n; knob(L,q[0],x,2,5,R,v,q[1]); L.push(cx(R*1.1,2.4,.3,.6,.1,fosco(S.i),T(x,-h*.40,5.1))); }); W.forEach((v,i)=>alav(L,x1+14+i*20,0,5,v)); led(L,w/2-w*.05,0,5,Math.min(9,h*.13),on,S.luzes?'#35f0de':S.led||'#ff4a35'); if(g) for(let i=s;i<L.length;i++) L[i].g=L[i].g?M(g,L[i].g):g; }
const FAL={1:(w,h)=>[[0,0,Math.min(w,h)*.40]],2:(w,h)=>[-1,1].map(a=>[a*w*.225,0,Math.min(w*.205,h*.38)]),4:(w,h)=>[[-1,1],[1,1],[-1,-1],[1,-1]].map(a=>[a[0]*w*.21,a[1]*h*.205,Math.min(w,h)*.185]),8:(w,h)=>[0,1,2,3].flatMap(i=>[-1,1].map(a=>[a*w*.21,h*(.345-i*.23),Math.min(w*.19,h*.105)]))};
function amp(nm,on,V,W){ const a=acha(AP,nm)||['','nosso','H'], S=Object.assign({},EST[a[1]],{led:/ CL\+?$|N$| 1$/.test(nm)?'#58e070':/ OD$|B$|M$| 2$/.test(nm)?'#ffb52e':'#ff4a35'}), L=[], o={on}; let w,h,box; const nome=nm.replace(/ \(SnapTone\)$/,'');
  if(a[2]==='R'){ w=482; h=150; const d=200; L.push(cx(w-30,h-8,d,5,2,fosco('#1a1b1d'),T(0,0,-d/2))); comandos(L,S,w,h,V,W,on,T(0,-0,d/2-2),null); L.push(texto(nome,150,26,S.i,'serif',T(-w/2+100,h/2-22,d/2+4))); for(const x of [-1,1]){ for(const y of [-1,1]) paraf(L,x*(w/2-11),y*(h/2-22),d/2+3,6); L.push(pc('pg'+x,()=>cano([[0,-46,0],[0,-44,24],[0,44,24],[0,46,0]],5,10),CROMO,T(x*(w/2-28),0,d/2+2))); } L.push(sombra(w,d,34,.7,M(T(0,-h/2-2,0),RX(-PI/2)))); return {pecas:L,box:[w/2,h/2,[-d/2,d/2+20]],rot:[.30,-.36],raio:300}; }
  if(a[2][0]==='C'){ const q=a[2][1]||'1'; w=q==='1'?560:680; h=q==='1'?500:530; const d=250, ta=S.topo?0:84; const F=FAL[q](w,h-ta).map(p=>[p[0],p[1]-ta/2,p[2]]); movel(L,S,w,h,d,0,F,ta,nome,o); if(S.topo){ L.push(cx(w-70,92,6,4,2,fosco('#101012'),M(T(0,h/2-3,-14),RX(-PI/2)))); comandos(L,S,w-84,80,V,W,on,M(T(0,h/2+1,-14),RX(-PI/2)),null); alca(L,h/2+2,150,S.al); for(let i=L.length-3;i<L.length;i++) L[i].g=M(T(0,0,-92),L[i].g); } else { comandos(L,S,w-58,64,V,W,on,M(T(0,h/2-ta/2-10,d/2-14),RX(-.10)),null); alca(L,h/2,170,'#1a1a1c'); } if(S.md){ for(const s of [-1,1]) L.push(cx(14,h-20,8,3,2,{t:'madeira',c:'#8a5228',d:'#4a2712',r:.3,b:.08,e:.08},T(s*(w/2-12),0,d/2-2))); } box=[w/2,h/2+(S.topo?16:22),[-d/2,d/2+8]]; L.push(sombra(w,d,48,.75,M(T(0,-h/2-13,0),RX(-PI/2)))); return {pecas:L,box,rot:[S.topo?.50:.20,-.36],raio:Math.hypot(w,h,d)*.58}; }
  w=690; const hc=420, ha=236, d=270, y0=-ha/2-6, y1=hc/2; movel(L,S,w,hc,d,y0,FAL[2](w,hc).map(p=>[p[0],p[1]+y0,p[2]]),0,null,o); const ta=100; movel(L,S,w-6,ha,d-30,y1+4,[],ta,nome,o); comandos(L,S,w-62,78,V,W,on,T(0,y1+4+ha/2-ta/2-10,d/2-34),null); alca(L,y1+4+ha/2,190); L.push(sombra(w,d,52,.75,M(T(0,y0-hc/2-13,0),RX(-PI/2)))); const alt=(ha+hc)/2+14; for(const p of L) p.g=M(T(0,-(y1+4+ha/2+y0-hc/2)/2,0),p.g||G.I()); return {pecas:L,box:[w/2,alt,[-d/2,d/2]],rot:[.15,-.34],raio:Math.hypot(w,ha+hc,d)*.57}; }
/** Violao, bandolim e baixos: para os modelos de corpo acustico. */
function violao(nm,tp){ const L=[], K={D:[200,150,170,.62,'#c98a4a'],O:[190,128,150,.55,'#d39a55'],J:[216,140,162,.56,'#b9722f'],B:[206,152,172,.62,'#c4582a'],N:[186,132,142,.56,'#d08a3f'],M:[128,96,70,.8,'#a8431f'],F:[176,118,150,.6,'#7a3f22'],X:[215,140,160,.55,'#7a3a1a']}[tp]||[200,150,170,.62,'#c98a4a'], [wl,wc,wu]=K, h=tp==='M'?170:tp==='X'?300:250, C=[], N=96; for(let i=0;i<N;i++){ const a=i/N*2*PI, y=Math.sin(a), lado=Math.cos(a)<0?-1:1, t=(y+1)/2; let L0; if(tp==='M') L0=wl/2*Math.pow(Math.sin(PI*Math.pow(t,.62)),.62); else { const g=(c,q)=>Math.sqrt(Math.max(0,1-Math.pow(Math.abs((t-c)/q),2.3))), A=wl/2*g(.29,.29), B=wu/2*g(.79,.21), cin=wc/2*Math.exp(-Math.pow((t-.60)/.13,4)); L0=Math.pow(Math.pow(A,7)+Math.pow(B,7)+Math.pow(cin,7),1/7); } C.push([lado*Math.max(L0,.01),y*h/2]); }
  const m={t:'madeira',c:K[4],d:'#8a4a1e',r:.22,b:.02,e:.10}, d=tp==='X'?70:46, o=livre(C), topo=C.map(c=>[c[0]*.965,c[1]*.965]); const id=tp+'v'; L.push(pc(id,()=>ergue(o,d,3),{t:'madeira',c:'#5a2a14',d:'#331509',r:.22,b:.02,e:.08}),pc(id+'t',()=>ergue(livre(topo),2.4,1),m,T(0,0,d-1)),pc(id+'f',()=>{ const q=C.map(c=>[c[0]*.985,c[1]*.985,0]); q.push(q[0]); return cano(q,1.8,8); },plast('#f3e6c8'),T(0,0,d-.4))); const z=d+1.6, hy=h*.13, nl=h*.86, nw=tp==='M'?22:tp==='X'||tp==='F'?26:24;
  if(tp==='X'||tp==='M') for(const s of [-1,1]) L.push(pc('fo'+s+tp,()=>cano(Array.from({length:14},(_,i)=>{ const t=i/13-.5; return [s*(12*Math.sin(t*5)),t*h*.3,0]; }),3,8),fosco('#150a05'),T(s*wl*.24,-h*.10,z-1.4))); else if(tp!=='F') L.push(pc('bc',()=>torno([[24,0],[24,.4],[0,.4]],48),fosco('#120a06'),T(0,hy,z)),pc('rs',()=>torno([[31,0],[31,.5],[25,.5]],56),{t:'disco',c:'#3a1c0e',r:.3,q:[31,46,0,0]},T(0,hy,z-.1)));
  L.push(cx(nw,nl,8,2,1.6,{t:'madeira',c:'#2a1810',d:'#150b06',r:.4,b:.02,e:.2},T(0,hy+30+nl/2-(tp==='X'?20:0),z)),cx(nw+12,h*.24,9,6,2,m,M(T(0,hy+30+nl+h*.10-(tp==='X'?20:0),z-3),RX(-.14))),cx(tp==='X'?60:74,12,tp==='X'?16:7,4,2,{t:'madeira',c:'#2a1810',d:'#150b06',r:.4,e:.2},T(0,-h*.24,z))); if(tp!=='F'&&tp!=='X') for(let i=1;i<14;i++) L.push(cx(nw,1.1,1,.4,.3,CROMO,T(0,hy+30+nl*(1-Math.pow(.944,i))*1.75,z+8))); const ns=tp==='F'||tp==='X'?4:6; for(let i=0;i<ns;i++){ const x=(i-(ns-1)/2)*(nw-6)/(ns-1); L.push(pc('cd'+[tp,ns,i],()=>cano([[x*1.35,-h*.24,z+7],[x,hy+30+nl-(tp==='X'?20:0),z+9.5]],.55+(ns-i)*.07,6),metal(i<ns/2?'#c98f4a':'#d9dce0',.2))); L.push(pc('tr',()=>torno([[3.4,0],[3.4,5],[0,6]],16),CROMO,T((i<ns/2?-1:1)*(nw/2+1),hy+38+nl+(i%(ns/2))*15-(tp==='X'?20:0),z+5))); }
  if(tp==='D'||tp==='J'||tp==='B') L.push(pc('es'+tp,()=>ergue(livre([[-12,-26],[14,-30],[30,-8],[26,22],[4,34],[-4,10]]),1.2,.4),plast(tp==='B'?'#e8dcc0':'#1c1210',.15),T(44,hy-24,z))); const top=hy+30+nl+h*.24; const cy=(top-h/2)/2; for(const p of L) p.g=M(T(0,-cy,-d/2),p.g||G.I()); L.push(sombra(wl*.9,h*.9,26,.45,T(-14,-h*.5-cy+h*.45,-d/2-26))); return {pecas:L,box:[wl/2,(top+h/2)/2,[-d/2,d/2+12]],rot:[-.10,.46],raio:(top+h/2)*.62}; }
function gab(nm,on){ const u=/^User IR|^IR/.test(nm), a=u?['','nosso','4']:acha(CP,nm)||['',['ingles8','boutique','preta','solo'][hash(nm)%4],'412'[hash(nm)%3]]; if(a[1]==='violao') return violao(nm,a[2]); const S=EST[a[1]], L=[], [w,h]={1:[540,500],2:[720,500],4:[700,700],8:[640,1000]}[a[2]], d=a[2]==='8'?330:280; movel(L,S,w,h,d,0,FAL[a[2]](w,h),0,nm,{on}); if(a[2]==='1'||a[2]==='2') alca(L,h/2,160,S.al); else for(const s of [-1,1]) L.push(cx(120,70,6,10,3,fosco('#151517'),M(T(s*(w/2-1),20,0),RY(s*PI/2)))); L.push(sombra(w,d,52,.75,M(T(0,-h/2-13,0),RX(-PI/2)))); return {pecas:L,box:[w/2,h/2+8,[-d/2,d/2+6]],rot:[.13,-.42],raio:Math.hypot(w,h,d)*.57}; }
/** Captura NAM: um aparelho nosso, com a rede acesa. */
function nam(nm,on,V){ const L=[], w=230, h=150, d=62; L.push(cx(w,h,d,14,5,pinta('#143330',1.9,.15)),cx(w-22,72,3,8,1.2,fosco('#050b0a',.12),T(0,27,d-1)),arte('rede',150,62,on?'#7ffff0':'#3f7f78',nm,T(34,27,d+2.4)),texto(nm,64,18,on?'#d9fffa':'#86aaa6','reta',T(-68,30,d+2.6))); if(on) L.push(pc('pl2,2',()=>plano(2,2),{t:'brilho',v:.5,x:{k:'hn',w:64,h:64,f:c=>{ const q=c.createRadialGradient(32,32,0,32,32,32); q.addColorStop(0,'#35f0de88'); q.addColorStop(1,'#35f0de00'); c.fillStyle=q; c.fillRect(0,0,64,64); }}},M(T(34,27,d+3),E(100,50,1)),7,1)); const n=V.length; V.forEach((v,i)=>knob(L,'cromo',(i-(n-1)/2)*Math.min(38,190/n),-34,d,14,v,'#aeb8b8')); led(L,w/2-14,-h/2+14,d,3.4,on,'#35f0de'); for(const [x,y] of [[-1,1],[1,1],[-1,-1]]) paraf(L,x*(w/2-10),y*(h/2-10),d-.4,3); jack(L,w/2,20,28,1,8); jack(L,-w/2,20,28,-1,8); L.push(sombra(w,h,30,.6,T(-8,-16,-1))); return {pecas:L,box:[w/2+6,h/2,[0,d+14]],rot:[-.40,.30],raio:178}; }
/** f, nome, ligado, valores 0 a 1 dos knobs, chaves. Devolve {pecas, box, rot, raio}. */
function monta(f,nm,on,V,W){ V=V||[]; W=W||[]; nm=String(nm); if(f===2&&/^SnapTone/.test(nm)) f=11; return f===3?amp(nm,on,V,W):f===5?gab(nm,on):f===11?nam(nm,on,V):pedal(f,nm,on,V,W); }
/** Distancia da camera para caber num quadro com esse aspecto. */
function cabe(e,rot,as,fov,folga){ const g=M(RX(rot[0]),RY(rot[1])), ty=Math.tan(fov/2)/folga, tx=ty*as, [bx,by,bz]=e.box, zm=(bz[0]+bz[1])/2; let d=0; for(const x of [-bx,bx]) for(const y of [-by,by]) for(const z of bz){ const p=G.ap(g,[x,y,z-zm]); d=Math.max(d,Math.abs(p[0])/tx+p[2],Math.abs(p[1])/ty+p[2]); } return {d,zm}; }
return {monta,cabe,ficha,PD,AP,CP,acha};
});
