/* cores.js - as cores do programa. O app.css usa variaveis: --nXX sao os tons de fundo e de texto (XX = claridade), --a2 a --a7 a cor de destaque. Cada tema so calcula essas variaveis. */
(function(root){'use strict';
const D=root.document, LS=root.localStorage, CH='cor', PAD='roxo';
// n: [matiz, cor, contraste] dos fundos; a: [matiz, cor, claridade] do destaque
const T={
 roxo:{nome:'Roxo',n:[300,.022,1],a:[295,.235,0]},
 marinho:{nome:'Azul-marinho',n:[266,.055,.95],a:[262,.19,.01]},
 preto:{nome:'Preto',n:[0,0,1.12],a:[0,0,0],alto:1},
 branco:{nome:'Branco',n:[295,.006,1],a:[295,.235,0],claro:1},
 vinho:{nome:'Vinho',n:[10,.022,1],a:[14,.19,0]},
 rosa:{nome:'Rosa',n:[345,.02,1],a:[352,.225,.03]},
 dourado:{nome:'Dourado',n:[80,.008,1.08],a:[82,.15,.24],escuro:1},
 original:{nome:'Original',n:[65,.009,0],a:[187,.095,0]}};
const g1=v=>v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055, g0=v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);
function rgb(L,C,H){ for(;;C*=.94){ const h=H*Math.PI/180, a=C*Math.cos(h), b=C*Math.sin(h), l=(L+.3963377774*a+.2158037573*b)**3, m=(L-.1055613458*a-.0638541728*b)**3, s=(L-.0894841775*a-1.291485548*b)**3, r=[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]; if(C<.004||r.every(v=>v>-.002&&v<1.002)) return r.map(v=>Math.round(255*Math.max(0,Math.min(1,g1(Math.max(0,v)))))); } }
const hx=(L,C,H)=>'#'+rgb(Math.max(0,Math.min(1,L)),C,H).map(v=>v.toString(16).padStart(2,'0')).join('');
function lch(h){ const [r,g,b]=[1,3,5].map(i=>g0(parseInt(h.slice(i,i+2),16)/255)), l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b), m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b), s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b), A=1.9779984951*l-2.428592205*m+.4505937099*s, B=.0259040371*l+.7827717662*m-.808675766*s; return [.2104542553*l+.793617785*m-.0040720468*s,Math.hypot(A,B),(Math.atan2(B,A)*180/Math.PI+360)%360]; }
/** Lista de variaveis de um tema. */
function conta(t,claro){ const [nh,nc,k]=t.n, [ah,ac,al]=t.a, v={};
  for(let i=10;i<=100;i++){ const L=i/100; let q; if(claro) q=L<.5?1.055-.44*L:1.26-1.1*L; else if(!k) q=L; else q=L<.6?Math.max(0,L-(.085*k)*(1-Math.max(0,L-.3)/.3*.6)-(k>1&&L<.3?(k-1)*.35:0)):Math.min(1,L+.02); v['n'+i]=hx(q,i>60?nc*.45:nc,nh); }
  const A=claro?[.905,.5,.5,.55,.56,.46]:t.alto?[.32,.95,.95,.8,.93,.97]:t.escuro?[.36,.74,.78,.72,.8,.86]:[.34,.43,.5+al,.57+al,.72,.8], cr=claro?[.2,1,1,1,.9,1]:[.5,.8,1,1,.75,.55]; A.forEach((L,i)=>v['a'+(i+2)]=hx(L,ac*cr[i],ah));
  v.a4t=v.a4+'55'; v.a5t=v.a5+'88'; v.a5f=v.a5+'22'; v.sobre=t.alto||t.escuro?'#0b0b0d':'#ffffff';
  Object.assign(v,claro?{amb:'#8a5a00',am2:'#a86e00',lar:'#a04a00',ver:'#a02a18',cav:'#ffefc4',cer:'#ffdcdc'}:{amb:'#ffd27a',am2:'#e0a030',lar:'#ffb36b',ver:'#ffb4a4',cav:'#4a3a16',cer:'#562228'}); return v; }
const le=()=>{ try{ return LS.getItem(CH)||PAD; }catch(e){ return PAD; } };
const tema=id=>{ if(T[id]) return T[id]; if(/^#[0-9a-f]{6}$/.test(id)){ const [L,C,H]=lch(id), c=Math.min(.235,C), lz=L>.72; return {nome:'Sua cor',n:[H,Math.min(.024,c*.2),1],a:[H,c,Math.max(-.06,Math.min(.06,L-.54))],escuro:lz&&c>=.02,alto:c<.02}; } return T[PAD]; };
const txt=v=>Object.entries(v).map(([k,x])=>'--'+k+':'+x).join(';');
let at=null, V={}, st=null;
function poe(id,guarda){ if(!T[id]&&!/^#[0-9a-f]{6}$/.test(id)) id=PAD; const t=tema(id); at=id; V=conta(t,t.claro);
  // no tema claro o palco do equipamento continua escuro: os nomes dos knobs ficam em cima do desenho
  const css=':root{'+txt(V)+';color-scheme:'+(t.claro?'light':'dark')+'}'+(t.claro?'#art{'+txt(conta(t,false))+';color:var(--n93)}':'');
  if(!st){ st=D.createElement('style'); st.id='cores-v'; D.head.append(st); } st.textContent=css; D.documentElement.classList.toggle('claro',!!t.claro); if(guarda) try{ LS.setItem(CH,id); }catch(e){ root.AVISOS.erro('A cor mudou, mas não consegui guardar o tema.',e); } root.dispatchEvent(new Event('cores')); }
/** Menu de cores embaixo do botao. */
function menu(bt){ let m=D.getElementById('cores'); if(m){ m.fecha(); return; } m=D.createElement('div'); m.id='cores'; const amostra=t=>{ const v=conta(t,t.claro); return '<i style="background:linear-gradient(135deg,'+v.n24+' 50%,'+v.a4+' 50%)"></i>'; };
  const desenha=()=>{ const sua=!T[at]; HTMLUI.montar(m, '<b>Cores do programa</b>'+Object.entries(T).map(([k,t])=>'<button data-cor="'+k+'" aria-pressed="'+(k===at)+'">'+amostra(t)+t.nome+'</button>').join('')+'<label class="'+(sua?'on':'')+'" title="Escolha qualquer cor"><input type="color" value="'+(sua?at:V.a4)+'">Outra cor…</label>'); m.querySelectorAll('[data-cor]').forEach(b=>b.onclick=()=>{ const k=b.dataset.cor; poe(k,true); desenha(); m.querySelector('[data-cor="'+k+'"]').focus(); }); const c=m.querySelector('input'); c.oninput=()=>poe(c.value.toLowerCase(),true); c.onchange=()=>{ poe(c.value.toLowerCase(),true); desenha(); }; };
  const fora=e=>{ if(!m.contains(e.target)&&!bt.contains(e.target)) m.fecha(); }, tecla=e=>{ if(e.key==='Escape'){ e.stopPropagation(); m.fecha(); bt.focus(); } };
  m.fecha=()=>{ m.remove(); D.removeEventListener('pointerdown',fora,true); D.removeEventListener('keydown',tecla,true); bt.setAttribute('aria-expanded','false'); };
  desenha(); D.body.append(m); const r=bt.getBoundingClientRect(); m.style.top=(r.bottom+8)+'px'; m.style.left=Math.max(8,Math.min(root.innerWidth-m.offsetWidth-8,r.right-m.offsetWidth))+'px'; bt.setAttribute('aria-expanded','true'); D.addEventListener('pointerdown',fora,true); D.addEventListener('keydown',tecla,true); }
root.CORES={T,poe,menu,v:k=>V[k],get atual(){ return at; },conta,PAD};
poe(le());
})(self);
