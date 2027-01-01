/* palco.js - mostra o equipamento em 3D no painel e nas miniaturas. So desenha quando algo muda; a animacao dura menos de meio segundo e se desliga sozinha em computador fraco.
   Sem WebGL2 (ou com a opcao desligada) PALCO.ok() devolve false e o programa usa os desenhos simples. */
(function(root){'use strict';
const G=root.MOTOR3D, E=root.EQUIP3D, W=835, H=434, FOV=.42, LS=root.localStorage; let mt, ini=false; const mini=new Map();
const guarda=()=>{ try{ return LS.getItem('tresd'); }catch(e){ return null; } };
const motor=()=>{ if(!ini){ ini=true; mt=null; if(G&&E&&guarda()!=='nao'){ mt=G.abre(); if(mt) mt.volta(()=>{ mini.clear(); pinta(); root.dispatchEvent(new Event('palco')); }); } } return mt; }, ok=()=>{ const m=motor(); return !!m&&m.vivo; };
const parado=()=>S.lento>1||root.document.hidden||(root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches);
const cv=root.document.createElement('canvas'), S={lento:0,at:null,ant:null,t0:0,dur:0,raf:0,mx:0,my:0,ax:0,ay:0,px:1,pega:null}; cv.className='palco'; cv.setAttribute('aria-hidden','true');
/** Miniatura da cadeia: figura pronta, guardada na memoria. '' se nao houver 3D. */
function icon(f,nm,on){ if(!ok()) return ''; const k=f+'|'+nm+'|'+(on?1:0); let u=mini.get(k); if(!u){ const n=f===3||f===11?5:f===6?6:3, e=E.monta(f,nm,on,Array.from({length:n},(_,i)=>[.62,.45,.55,.5,.4,.6][i]),[]), w=220, h=246, r=[e.rot[0]*.8,e.rot[1]*.8], {d,zm}=E.cabe(e,r,w/h,FOV,1.12), q=mt.quadro(w,h,[{pecas:e.pecas,g:G.M(G.RX(r[0]),G.RY(r[1]),G.T(0,0,-zm)),raio:e.raio}],{fov:FOV,d}); if(!q) return ''; const c=root.document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.drawImage(q.cv,0,0,w,h,0,0,w,h); x.globalCompositeOperation='destination-in'; for(const v of [0,1]){ const l=v?h:w, b=x.createLinearGradient(0,0,v?0:l,v?l:0); b.addColorStop(0,'#0000'); b.addColorStop(.07,'#000'); b.addColorStop(.93,'#000'); b.addColorStop(1,'#0000'); x.fillStyle=b; x.fillRect(0,0,w,h); } u=c.toDataURL('image/webp',.9); mini.set(k,u); if(mini.size>240) mini.delete(mini.keys().next().value); } return '<img class="des d3" src="'+u+'" alt="">'; }
/** Largura do espaco do equipamento no painel. */
const vaga=f=>f===3||f===5?410:f===11||f===6?330:305;
const suave=t=>1-Math.pow(1-t,3), mola=t=>1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);
function cena(o,t,sai){ const e=E.monta(o.f,o.nm,o.on,o.V,o.W), vw=vaga(o.f), {d,zm}=E.cabe(e,e.rot,vw/H,FOV,1.10), D=1000, k=D/d, px=2*D*Math.tan(FOV/2)/H; let x=((vw/2+6)-W/2)*px, ry=e.rot[1]+S.ax*.30, rx=e.rot[0]+S.ay*.22, z=0, a=1, y=0;
  if(S.modo==='gira'){ if(sai){ ry+=t*1.5; z=-t*160; a=1-suave(t); } else { const q=mola(t); ry-=(1-q)*1.5; z=-(1-q)*160; a=Math.min(1,t*2.2); } }
  else { const q=sai?suave(t):1-mola(t), s=S.dir*(sai?-1:1); x+=s*q*300*px; ry+=s*q*1.15; z=-Math.abs(q)*220; y=Math.abs(q)*18*px; a=sai?1-suave(t):Math.min(1,t*1.8); }
  const g=G.M(G.T(x,y,z),G.RX(rx),G.RY(ry),G.E(k),G.T(0,0,-zm)); return {pecas:e.pecas,g,raio:e.raio*k,a}; }
function pinta(){ S.raf=0; if(!S.at||!cv.isConnected||!ok()) return; const now=root.performance.now(), an=S.dur>0; let t=an?Math.min(1,(now-S.t0)/S.dur):1; if(an&&S.ult){ if(now-S.ult>95){ if(++S.feio>2){ S.lento++; t=1; } } } S.ult=an?now:0; if(t>=1) S.dur=0; const L=[]; if(t<1&&S.ant) L.push(cena(S.ant,t,true)); const c=cena(S.at,t,false); L.push(c);
  const p=S.px, q=mt.quadro(W*p,H*p,L,{fov:FOV,d:1000}); if(!q) return; const x=cv.getContext('2d'); x.clearRect(0,0,cv.width,cv.height); x.drawImage(q.cv,0,0,q.w,q.h,0,0,cv.width,cv.height);
  if(t>=1){ S.ant=null; S.alvo=(c.pecas.K||[]).map(b=>{ const v=G.ap(G.mul(q.VP,G.mul(c.g,b.g)),[0,0,b.z||0]); return [(v[0]+1)/2*W,(1-v[1])/2*H]; }); } else { S.alvo=[]; agenda(); } S.quadros=(S.quadros||0)+1; }
const agenda=()=>{ if(!S.raf&&S.at) S.raf=root.requestAnimationFrame(pinta); };
/** Poe um equipamento no palco. o: {k: bloco, i: lugar na cadeia, f, nm, on, V, W}. Anima quando muda o bloco ou o modelo. */
function mostra(el,o){ if(!ok()) return false; const r=Math.min(2,Math.max(1,(root.devicePixelRatio||1)*(S.escala||1))), p=Math.round(r*4)/4; if(cv.width!==W*p||cv.height!==H*p){ cv.width=W*p; cv.height=H*p; } S.px=p; el.prepend(cv); const a=S.at, novo=!a||a.k!==o.k||a.f!==o.f||a.nm!==o.nm; if(novo){ S.ant=a; S.modo=a&&a.k===o.k?'gira':'anda'; S.dir=a&&o.i<a.i?-1:1; S.dur=parado()?0:S.modo==='gira'?430:400; S.t0=root.performance.now(); S.ult=0; S.feio=0; S.ax=S.ay=S.mx=S.my=0; } S.at=o; if(novo&&S.dur) agenda(); else if(novo){ if(S.raf){ root.cancelAnimationFrame(S.raf); } pinta(); } else agenda(); return true; }
/** Nada para mostrar: a proxima entrada comeca do zero. */
const limpa=()=>{ S.at=S.ant=null; S.dur=0; S.alvo=[]; };
const muda=o=>{ if(S.at){ S.at=Object.assign({},S.at,o); agenda(); } };
// inclina de leve com o mouse, e os knobs do desenho giram arrastando
const lugar=ev=>{ const b=cv.getBoundingClientRect(); return [(ev.clientX-b.left)/b.width*W,(ev.clientY-b.top)/b.height*H]; }, perto=ev=>{ const [x,y]=lugar(ev); let m=-1,d=26; (S.alvo||[]).forEach((p,i)=>{ const q=Math.hypot(p[0]-x,p[1]-y); if(q<d){ d=q; m=i; } }); return m; };
cv.addEventListener('pointermove',ev=>{ if(!S.at||S.dur||ev.buttons) return; cv.style.cursor=perto(ev)>=0?'ns-resize':''; if(parado()) return; const [x,y]=lugar(ev), v=vaga(S.at.f); S.ax=Math.max(-1,Math.min(1,(x-v/2)/v*2)); S.ay=Math.max(-1,Math.min(1,(y-H/2)/H*2)); if(x>v+20) S.ax=S.ay=0; agenda(); });
cv.addEventListener('pointerleave',()=>{ if(S.ax||S.ay){ S.ax=S.ay=0; agenda(); } });
cv.addEventListener('pointerdown',ev=>{ const i=perto(ev); if(i>=0&&S.pega) S.pega(i,ev); });
root.PALCO={ok,icon,mostra,muda,limpa,vaga,cv,liga(v){ try{ LS.setItem('tresd',v?'sim':'nao'); }catch(e){ root.AVISOS.erro('Não consegui guardar a preferência do painel 3D.',e); } mini.clear(); limpa(); if(cv.isConnected) cv.remove(); ini=false; if(!v){ ini=true; if(mt){ const x=mt._gl().getExtension('WEBGL_lose_context'); if(x) x.loseContext(); } mt=null; } },ligado:()=>guarda()!=='nao',set pega(f){ S.pega=f; },set escala(z){ S.escala=z; },get estado(){ return {lento:S.lento,anda:S.dur>0,quadros:S.quadros||0,alvos:(S.alvo||[]).length,at:S.at}; }};
})(typeof self!=='undefined'?self:this);
