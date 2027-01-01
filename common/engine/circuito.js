/* circuito.js - le os valores de um esquema (4k7, 2u2, 47p...) e simula o circuito no computador: ponto de repouso (DC) e resposta de frequencia (AC). Sem DOM. Igual nos dois programas.
   Netlist (versao 1): {versao, nome, alimentacao (V), entrada, saida, componentes:[{ref, tipo, valor|modelo, nos:[...], curva, funcao, nome, conf}]}
   tipo e ordem dos nos: R, C, L [a,b] · D [anodo,catodo] · Q (NPN ou PNP) [base,coletor,emissor] · J (JFET canal N) [gate,dreno,fonte]
                         U (meio op-amp) [mais,menos,saida] ou [mais,menos,saida,comp1,comp8] · P (potenciometro) [1 (fim anti-horario), 2 (cursor), 3 (fim horario)] · S (chave) [comum,a,b], posicao 'a'|'b'
   Nos especiais: GND (terra), VCC (alimentacao), VB (meia alimentacao), IN, OUT. Para o sinal (AC), GND, VCC e VB sao terra.
   Toda conta usa so soma, subtracao, multiplicacao e divisao (IEEE 754): o resultado e o mesmo, bit a bit, no Windows e no Mac. Math.exp, Math.log e Math.sin podem mudar de um navegador para outro. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.CIRCUITO=f(); })(typeof self!=='undefined'?self:this,function(){
'use strict';
// ------------------------------------------------------------- matematica que da o mesmo resultado em qualquer computador
const LN2A=6.93147180369123816490e-01, LN2B=1.90821492927058770002e-10, ILN2=1.44269504088896338700, LN10=2.302585092994045684, PI=3.141592653589793, PI2A=1.5707963267341256, PI2B=6.077100506506192e-11, PI2C=6.123233995736766e-17;
const BUF=new DataView(new ArrayBuffer(8));
/** 2^k, exato, para k inteiro. */
function p2(k){ if(k>1023) return Infinity; if(k<-1074) return 0; if(k<-1022){ return p2(k+60)*p2(-60); } BUF.setUint32(0,(k+1023)<<20>>>0); BUF.setUint32(4,0); return BUF.getFloat64(0); }
function ex(x){ if(x!==x) return NaN; if(x>709.78) return Infinity; if(x<-745) return 0; const k=Math.round(x*ILN2), r=(x-k*LN2A)-k*LN2B; let s=1, t=1; for(let i=1;i<=15;i++){ t=t*r/i; s+=t; } return s*p2(k); }
function ln(x){ if(x!==x||x<0) return NaN; if(x===0) return -Infinity; if(x===Infinity) return Infinity; let e=0; if(x<2.2250738585072014e-308){ x*=18014398509481984; e=-54; } BUF.setFloat64(0,x); const h=BUF.getUint32(0); e+=(h>>>20)-1023; BUF.setUint32(0,(h&0x000fffff)|0x3ff00000); let m=BUF.getFloat64(0);
  if(m>1.4142135623730951){ m/=2; e++; } const f=(m-1)/(m+1), f2=f*f; let s=0, t=f; for(let i=1;i<=41;i+=2){ s+=t/i; t*=f2; } return e*LN2A+(e*LN2B+2*s); }
const log10=x=>ln(x)/LN10, pot10=x=>ex(x*LN10), db=x=>x>0?20*log10(x):-Infinity, dbDe=d=>pot10(d/20);
function raiz(x){ if(!(x>0)) return x===0?0:NaN; let r=ex(.5*ln(x)); for(let i=0;i<4;i++) r=.5*(r+x/r); return r; }
/** seno e cosseno: reduz para [-pi/4, pi/4] e usa a serie de Taylor. */
function sc(x){ const n=Math.round(x/(PI/2)), r=((x-n*PI2A)-n*PI2B)-n*PI2C, r2=r*r; let s=r, c=1, ts=r, tc=1; for(let i=1;i<=10;i++){ ts=-ts*r2/((2*i)*(2*i+1)); tc=-tc*r2/((2*i-1)*(2*i)); s+=ts; c+=tc; } const q=((n%4)+4)%4; return q===0?[s,c]:q===1?[c,-s]:q===2?[-s,-c]:[-c,s]; }
const MAT={ex,ln,log10,pot10,db,dbDe,raiz,sc,PI};

// ------------------------------------------------------------- valores
const PREF={p:1e-12,n:1e-9,u:1e-6,'µ':1e-6,'μ':1e-6,m:1e-3,k:1e3,K:1e3,M:1e6,G:1e9,R:1,r:1,E:1};
/** "4k7", "4.7k", "4,7 kΩ", "2u2", "2.2uF", "47p", "100n", "1M", "220R", "0R5", "680uH", "1meg" -> numero (ohm, farad, henry). null se nao der para ler. */
function valor(s){ if(typeof s==='number') return Number.isFinite(s)&&s>0?s:null; s=String(s==null?'':s).trim().replace(/\s+/g,'').replace(/(ohms?|Ω|Ω|f|F|h|H)$/,'').replace(/meg$/i,'M');
  let m=/^(\d+)([pnuµμmkKMGRrE])(\d+)$/.exec(s); if(m) return +(m[1]+'.'+m[3])*PREF[m[2]];
  m=/^(\d+(?:[.,]\d+)?)([pnuµμmkKMGRrE]?)$/.exec(s); if(m){ const v=+m[1].replace(',','.')*(m[2]?PREF[m[2]]:1); return v>0&&Number.isFinite(v)?v:null; } return null; }
/** Potenciometro: "500K-log (A500K)", "100K-A", "B10k", "20K-tone (G20K)" -> {v, curva}. A = logaritmica (audio), B = linear, C = logaritmica invertida. */
function pote(s){ s=String(s==null?'':s); let curva=null; const a=/\b([ABCG])\s*(\d+(?:[.,]\d+)?\s*[kKM]?\d*)\b/.exec(s)||/(\d+(?:[.,]\d+)?[kKM]\d*)\s*[-‐ ]?\s*([ABCG])\b/.exec(s); if(a){ curva=/[ABCG]/.test(a[1])?a[1]:a[2]; }
  if(!curva){ if(/\blog|audio/i.test(s)) curva='A'; else if(/\blin/i.test(s)) curva='B'; else if(/rev|inv/i.test(s)) curva='C'; }
  const n=/(\d+(?:[.,]\d+)?\s*[kKM]\d*|\d+(?:[.,]\d+)?\s*(?:ohm|Ω)?)/.exec(s.replace(/\b[ABCG](?=\d)/g,' ')); const v=n?valor(n[1].replace(/\s/g,'')):null; return {v,curva}; }
const SIG=[['G',1e9],['M',1e6],['k',1e3],['',1],['m',1e-3],['u',1e-6],['n',1e-9],['p',1e-12]];
/** Numero -> texto curto do jeito dos esquemas: 4k7, 2u2, 47p, 100n, 1M, 220. tipo R usa "R" so quando ha decimal sem prefixo (4R7). */
function texto(v,tipo){ if(!(v>0)) return ''; for(const [p,f] of SIG){ if(v>=f*.9995||f===1e-12){ let m=v/f; m=Math.round(m*100)/100; if(m>=1000) continue; const i=Math.floor(m+1e-9), d=Math.round((m-i)*100); const dd=d%10===0?String(d/10):String(d).padStart(2,'0'); return d?i+(p||(tipo==='R'||tipo==='P'?'R':'.'))+dd:i+p; } } return String(v); }
/** Curva do potenciometro: posicao 0..1 do knob -> fracao 0..1 da resistencia entre o pino 1 e o cursor. A: 10% no meio do curso. */
function curva(c,p){ p=p<0?0:p>1?1:p; if(c==='A') return p<=.5?.2*p:.1+1.8*(p-.5); if(c==='C') return 1-curva('A',1-p); return p; }

// ------------------------------------------------------------- pecas conhecidas (valores tipicos das folhas de dados)
const DIODOS={'1N4148':{is:2.52e-9,n:1.752,tipo:'silicio'},'1N914':{is:2.52e-9,n:1.752,tipo:'silicio'},'1N4001':{is:14.1e-9,n:1.984,tipo:'silicio'},'1N4002':{is:14.1e-9,n:1.984,tipo:'silicio'},'1N4007':{is:14.1e-9,n:1.984,tipo:'silicio'},
  '1N34A':{is:2e-7,n:1.3,tipo:'germanio'},'1N60':{is:4e-7,n:1.3,tipo:'germanio'},'OA90':{is:2e-7,n:1.4,tipo:'germanio'},'1N5817':{is:3e-6,n:1.05,tipo:'schottky'},'BAT41':{is:1e-8,n:1.1,tipo:'schottky'},'BAT46':{is:5e-8,n:1.05,tipo:'schottky'},
  'LED':{is:1e-19,n:1.9,tipo:'led'},'LEDV':{is:1e-19,n:1.9,tipo:'led'}};
const BJT={BC547:{is:1.8e-14,bf:290,br:5,va:80},BC547B:{is:1.8e-14,bf:290,br:5,va:80},BC548:{is:1.8e-14,bf:290,br:5,va:80},BC549:{is:1.8e-14,bf:400,br:5,va:80},BC549C:{is:1.8e-14,bf:500,br:5,va:80},BC550:{is:1.8e-14,bf:400,br:5,va:80},
  '2N3904':{is:6.7e-15,bf:200,br:4,va:74},'2N5088':{is:5e-15,bf:500,br:5,va:80},'2N5089':{is:5e-15,bf:700,br:5,va:80},'2N2222':{is:1.4e-14,bf:200,br:6,va:74},BC109:{is:1.8e-14,bf:400,br:5,va:80},
  BC557:{is:2e-14,bf:250,br:5,va:60,pnp:1},'2N3906':{is:1.4e-15,bf:180,br:4,va:20,pnp:1},'2N5087':{is:6e-15,bf:300,br:4,va:60,pnp:1}};
const JFET={'2N5457':{idss:3e-3,vp:-1.5},'2N5458':{idss:4.5e-3,vp:-2.5},'2N5459':{idss:9e-3,vp:-4},J201:{idss:.5e-3,vp:-.8},MPF102:{idss:6e-3,vp:-3},'2N5952':{idss:5e-3,vp:-2.5},J113:{idss:10e-3,vp:-1.5}};
/* gbw (Hz), sr (V/s), margem: quanto a saida fica longe de cada trilho (V), com carga leve. LM308: gbw e sr dependem do capacitor de compensacao (30 pF de referencia). */
const OPAMP={NE5532:{gbw:10e6,sr:9e6,margem:1.5},'5532':{gbw:10e6,sr:9e6,margem:1.5},JRC4558:{gbw:3e6,sr:1.7e6,margem:1.5},'4558':{gbw:3e6,sr:1.7e6,margem:1.5},RC4558:{gbw:3e6,sr:1.7e6,margem:1.5},
  TL072:{gbw:3e6,sr:13e6,margem:1.5},TL082:{gbw:3e6,sr:13e6,margem:1.5},TL071:{gbw:3e6,sr:13e6,margem:1.5},LM308:{gbw:1e6,sr:.3e6,margem:1,comp:30e-12},'741':{gbw:1e6,sr:.5e6,margem:2},UA741:{gbw:1e6,sr:.5e6,margem:2},LM741:{gbw:1e6,sr:.5e6,margem:2},
  LM358:{gbw:1e6,sr:.3e6,margem:1.5},LM324:{gbw:1e6,sr:.4e6,margem:1.5},OPA2134:{gbw:8e6,sr:20e6,margem:1},OPA2604:{gbw:20e6,sr:25e6,margem:1.5},NJM2904:{gbw:.6e6,sr:.5e6,margem:1.5}};
const chave=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
function acha(T,s,pad){ const k=chave(s); if(!k) return {p:T[pad],conhecido:false,nome:pad}; for(const n of Object.keys(T)) if(chave(n)===k) return {p:T[n],conhecido:true,nome:n};
  for(const n of Object.keys(T).sort((a,b)=>b.length-a.length)) if(k.includes(chave(n))&&chave(n).length>=3) return {p:T[n],conhecido:true,nome:n}; return {p:T[pad],conhecido:false,nome:pad}; }
const diodo=s=>/LED/i.test(String(s||''))?{p:DIODOS.LED,conhecido:true,nome:'LED'}:acha(DIODOS,s,'1N4148'), transistor=s=>acha(BJT,s,'BC547'), jfet=s=>acha(JFET,s,'2N5458'), opamp=s=>acha(OPAMP,s,'4558');

// ------------------------------------------------------------- nos e netlist
const ALIAS=[[/^(GND|TERRA|0|COMUM|VSS|MASSA)$/i,'GND'],[/^(VCC|VDD|VA|V\+|\+?9V|\+?9 ?V|ALIMENTACAO|VIN9)$/i,'VCC'],[/^(VB|VREF|BIAS|VR|\+?4[.,]5V|\+?4[.,]5 ?V|MEIA)$/i,'VB'],[/^(IN|ENTRADA|EFFECT_IN|INPUT|IN1)$/i,'IN'],[/^(OUT|SAIDA|EFFECT_OUT|OUTPUT|OUT1)$/i,'OUT']];
/** Nome de no do jeito que o programa usa: aliases conhecidos viram GND, VCC, VB, IN, OUT. */
function no(s){ s=String(s==null?'':s).trim().replace(/\s+/g,'_').slice(0,24); for(const [re,n] of ALIAS) if(re.test(s)) return n; return s.toUpperCase(); }
const ESPECIAIS=['GND','VCC','VB','IN','OUT'], NPINOS={R:2,C:2,L:2,D:2,Q:3,J:3,U:3,P:3,S:3};
const TIPOS={R:'resistor',C:'capacitor',L:'indutor',D:'diodo',Q:'transistor',J:'JFET',U:'op-amp',P:'potenciômetro',S:'interruptor'};
/** Copia limpa e na ordem: o mesmo esquema da sempre o mesmo texto (e os mesmos bytes no fim). */
function normaliza(n){ n=n&&typeof n==='object'?n:{}; const L=(Array.isArray(n.componentes)?n.componentes:[]).slice(0,400).map(c=>{ c=c&&typeof c==='object'?c:{}; const t=String(c.tipo||'').toUpperCase().slice(0,1), o={ref:String(c.ref||'').trim().toUpperCase().replace(/\s+/g,'').slice(0,12),tipo:t};
    if(c.valor!=null&&c.valor!=='') o.valor=String(c.valor).trim().slice(0,40); if(c.modelo!=null&&c.modelo!=='') o.modelo=String(c.modelo).trim().slice(0,24);
    if(t==='P'){ if(c.curva) o.curva=String(c.curva).trim().toUpperCase().slice(0,1); if(c.funcao) o.funcao=String(c.funcao).trim().toLowerCase().slice(0,10); }
    if(c.nome) o.nome=String(c.nome).trim().slice(0,24); if(t==='S') o.posicao=c.posicao==='b'?'b':'a';
    o.nos=(Array.isArray(c.nos)?c.nos:[]).slice(0,5).map(no); if(c.conf!=null&&Number.isFinite(+c.conf)) o.conf=Math.round(Math.min(1,Math.max(0,+c.conf))*100)/100; if(c.conferido) o.conferido=true; return o; });
  L.sort((a,b)=>a.ref<b.ref?-1:a.ref>b.ref?1:0); const v=valor(n.alimentacao);
  return {versao:1,nome:String(n.nome||'').trim().slice(0,60),alimentacao:v&&v>=3&&v<=30?v:9,entrada:'IN',saida:'OUT',componentes:L}; }
/** Mapa no -> [{ref, i (pino)}]. */
function nos(n){ const M=new Map(); for(const c of n.componentes) c.nos.forEach((x,i)=>{ if(!M.has(x)) M.set(x,[]); M.get(x).push({ref:c.ref,i}); }); return M; }

// ------------------------------------------------------------- algebra linear (real e complexa), com pivo
function resolve(A,b,n){ for(let k=0;k<n;k++){ let p=k, m=Math.abs(A[k*n+k]); for(let i=k+1;i<n;i++){ const v=Math.abs(A[i*n+k]); if(v>m){ m=v; p=i; } } if(!(m>1e-300)) return null;
    if(p!==k){ for(let j=0;j<n;j++){ const t=A[k*n+j]; A[k*n+j]=A[p*n+j]; A[p*n+j]=t; } const t=b[k]; b[k]=b[p]; b[p]=t; }
    const d=A[k*n+k]; for(let i=k+1;i<n;i++){ const f=A[i*n+k]/d; if(f===0) continue; for(let j=k;j<n;j++) A[i*n+j]-=f*A[k*n+j]; b[i]-=f*b[k]; } }
  const x=new Float64Array(n); for(let i=n-1;i>=0;i--){ let s=b[i]; for(let j=i+1;j<n;j++) s-=A[i*n+j]*x[j]; x[i]=s/A[i*n+i]; } return x; }
function resolveC(Ar,Ai,br,bi,n){ for(let k=0;k<n;k++){ let p=k, m=Ar[k*n+k]**2+Ai[k*n+k]**2; for(let i=k+1;i<n;i++){ const v=Ar[i*n+k]**2+Ai[i*n+k]**2; if(v>m){ m=v; p=i; } } if(!(m>1e-300)) return null;
    if(p!==k){ for(let j=0;j<n;j++){ let t=Ar[k*n+j]; Ar[k*n+j]=Ar[p*n+j]; Ar[p*n+j]=t; t=Ai[k*n+j]; Ai[k*n+j]=Ai[p*n+j]; Ai[p*n+j]=t; } let t=br[k]; br[k]=br[p]; br[p]=t; t=bi[k]; bi[k]=bi[p]; bi[p]=t; }
    const dr=Ar[k*n+k], di=Ai[k*n+k], dd=dr*dr+di*di;
    for(let i=k+1;i<n;i++){ const ar=Ar[i*n+k], ai=Ai[i*n+k]; if(ar===0&&ai===0) continue; const fr=(ar*dr+ai*di)/dd, fi=(ai*dr-ar*di)/dd;
      for(let j=k;j<n;j++){ const xr=Ar[k*n+j], xi=Ai[k*n+j]; Ar[i*n+j]-=fr*xr-fi*xi; Ai[i*n+j]-=fr*xi+fi*xr; } br[i]-=fr*br[k]-fi*bi[k]; bi[i]-=fr*bi[k]+fi*br[k]; } }
  const xr=new Float64Array(n), xi=new Float64Array(n); for(let i=n-1;i>=0;i--){ let sr=br[i], si=bi[i]; for(let j=i+1;j<n;j++){ sr-=Ar[i*n+j]*xr[j]-Ai[i*n+j]*xi[j]; si-=Ar[i*n+j]*xi[j]+Ai[i*n+j]*xr[j]; } const dr=Ar[i*n+i], di=Ai[i*n+i], dd=dr*dr+di*di; xr[i]=(sr*dr+si*di)/dd; xi[i]=(si*dr-sr*di)/dd; } return [xr,xi]; }

// ------------------------------------------------------------- simulador
const VT=.025852, GMIN=1e-12, RMIN=.5;
/** Monta o circuito. o: {posicoes:{ref: 0..1} (padrao 0,5), vin (fonte do sinal; padrao 'IN'), carga (ohm na saida, padrao 1 M), troca:{ref:'aberto'|{v}} (para medir folgas)}. */
function Circuito(net,o){ o=o||{}; const N=normaliza(net), VS=N.alimentacao, fixo={GND:0,VCC:VS,VB:VS/2}, idx=new Map(); let n=0;
  for(const c of N.componentes) for(const x of c.nos) if(!(x in fixo)&&!idx.has(x)) idx.set(x,n++);
  if(!idx.has('IN')) idx.set('IN',n++); if(!idx.has('OUT')) idx.set('OUT',n++);
  const pos=o.posicoes||{}, el=[], avisos=[];
  for(const c of N.componentes){ const t=c.tipo, x=c.nos; if(o.troca&&o.troca[c.ref]==='aberto') continue; if(x.length<(NPINOS[t]||2)) continue;
    if(t==='R'){ const v=valor(c.valor); if(v) el.push({t:'R',a:x[0],b:x[1],g:1/Math.max(v,1e-3)}); }
    else if(t==='C'){ const v=valor(c.valor); if(v) el.push({t:'C',a:x[0],b:x[1],c:v}); }
    else if(t==='L'){ const v=valor(c.valor); if(v) el.push({t:'L',a:x[0],b:x[1],l:v}); }
    else if(t==='P'){ const q=pote(c.valor), R=q.v||valor(c.valor); if(!R) continue; const cv=c.curva||q.curva||'B', p=pos[c.ref]===undefined?.5:pos[c.ref], f=curva(cv,p);
      el.push({t:'R',a:x[0],b:x[1],g:1/Math.max(R*f,RMIN)},{t:'R',a:x[1],b:x[2],g:1/Math.max(R*(1-f),RMIN)}); }
    else if(t==='S'){ el.push({t:'R',a:x[0],b:c.posicao==='b'?x[2]:x[1],g:100}); }
    else if(t==='D'){ const d=diodo(c.modelo||c.valor).p; el.push({t:'D',a:x[0],b:x[1],is:d.is,nv:d.n*VT,ref:c.ref}); }
    else if(t==='Q'){ const q=transistor(c.modelo||c.valor), p=q.p; el.push({t:'Q',b:x[0],c:x[1],e:x[2],is:p.is,bf:p.bf,br:p.br,va:p.va,s:p.pnp||/PNP/i.test(c.valor||'')?-1:1,ref:c.ref}); }
    else if(t==='J'){ const j=jfet(c.modelo||c.valor).p; el.push({t:'J',g:x[0],d:x[1],s:x[2],idss:j.idss,vp:j.vp,ref:c.ref}); }
    else if(t==='U'){ const u=opamp(c.modelo||c.valor), p=u.p; let gbw=p.gbw; if(p.comp&&x.length>=5){ const cc=N.componentes.find(k=>k.tipo==='C'&&k.nos.includes(x[3])&&k.nos.includes(x[4])), v=cc&&valor(cc.valor); if(v) gbw=p.gbw*p.comp/v; }
      el.push({t:'U',p:x[0],m:x[1],o:x[2],gbw,k:n++,ref:c.ref}); } }
  if(o.carga!==0) el.push({t:'R',a:'OUT',b:'GND',g:1/(o.carga||1e6)});
  const vin=o.vin||'IN'; if(o.fonte!==undefined) el.push({t:'V',a:o.fonte.no,v:o.fonte.v,k:n++});
  if(!o.fonte&&vin==='IN') el.push({t:'R',a:'IN',b:'GND',g:1e-6});
  return {N,n,idx,fixo,el,vin,VS,avisos}; }
/** Ponto de repouso (Newton). Devolve {v: Map no -> volts, ok, it}. */
function dc(K){ const {n,idx,fixo,el}=K, V=new Float64Array(n); for(const [x,i] of idx) V[i]=K.VS/2; const vv=x=>x in fixo?fixo[x]:V[idx.get(x)];
  const lim=new Map(); let ok=false, it=0;
  for(it=0;it<300;it++){ const A=new Float64Array(n*n), b=new Float64Array(n);
    const s=(r,c,g)=>{ if(r in fixo) return; const i=idx.get(r); if(c in fixo) b[i]-=g*fixo[c]; else A[i*n+idx.get(c)]+=g; }, inj=(r,v)=>{ if(!(r in fixo)) b[idx.get(r)]-=v; };
    for(let i=0;i<n;i++) A[i*n+i]+=GMIN;
    for(const e of el){ if(e.t==='R'){ s(e.a,e.a,e.g); s(e.a,e.b,-e.g); s(e.b,e.b,e.g); s(e.b,e.a,-e.g); }
      else if(e.t==='L'){ const g=1e3; s(e.a,e.a,g); s(e.a,e.b,-g); s(e.b,e.b,g); s(e.b,e.a,-g); }
      else if(e.t==='U'){ const k=e.k, A0=2e5; if(!(e.o in fixo)) A[idx.get(e.o)*n+k]-=1; A[k*n+k]+=0; const put=(x,g)=>{ if(x in fixo) b[k]-=g*fixo[x]; else A[k*n+idx.get(x)]+=g; }; put(e.o,1); put(e.p,-A0); put(e.m,A0); }
      else if(e.t==='V'){ const k=e.k; if(!(e.a in fixo)) A[idx.get(e.a)*n+k]-=1; if(e.a in fixo) b[k]+=e.v-fixo[e.a]; else{ A[k*n+idx.get(e.a)]+=1; b[k]+=e.v; } }
      else if(e.t==='D'){ let vd=vv(e.a)-vv(e.b); const o0=lim.get(e); vd=pn(vd,o0,e.nv,e.is); lim.set(e,vd); const x=ex(Math.min(vd/e.nv,80)), id=e.is*(x-1)+GMIN*vd, g=e.is*x/e.nv+GMIN, i0=id-g*vd;
        s(e.a,e.a,g); s(e.a,e.b,-g); s(e.b,e.b,g); s(e.b,e.a,-g); inj(e.a,i0); inj(e.b,-i0); }
      else if(e.t==='Q'){ const S=e.s, o0=lim.get(e)||[]; let vbe=S*(vv(e.b)-vv(e.e)), vbc=S*(vv(e.b)-vv(e.c)); vbe=pn(vbe,o0[0],VT,e.is); vbc=pn(vbc,o0[1],VT,e.is); lim.set(e,[vbe,vbc]);
        const xf=ex(Math.min(vbe/VT,80)), xr=ex(Math.min(vbc/VT,80)), If=e.is*(xf-1), Ir=e.is*(xr-1), gf=e.is*xf/VT+GMIN, gr=e.is*xr/VT+GMIN;
        const ic=If-Ir-Ir/e.br, ib=If/e.bf+Ir/e.br, a=gf, bb=-(1+1/e.br)*gr, c=gf/e.bf, d=gr/e.br;   // ic(vbe,vbc), ib(vbe,vbc)
        // correntes que saem dos nos para dentro do transistor (NPN: ic entra pelo coletor, ib pela base). PNP: tudo com sinal trocado
        const ic0=S*(ic-a*vbe-bb*vbc), ib0=S*(ib-c*vbe-d*vbc);
        s(e.c,e.b,a+bb); s(e.c,e.c,-bb); s(e.c,e.e,-a); inj(e.c,ic0);
        s(e.b,e.b,c+d); s(e.b,e.c,-d); s(e.b,e.e,-c); inj(e.b,ib0);
        s(e.e,e.b,-(a+bb+c+d)); s(e.e,e.c,bb+d); s(e.e,e.e,a+c); inj(e.e,-(ic0+ib0)); }
      else if(e.t==='J'){ const vgs=vv(e.g)-vv(e.s), vds=vv(e.d)-vv(e.s), r=jf(e,vgs,vds), i0=r.id-r.gm*vgs-r.gds*vds;
        s(e.d,e.g,r.gm); s(e.d,e.d,r.gds); s(e.d,e.s,-r.gm-r.gds); inj(e.d,i0); s(e.s,e.g,-r.gm); s(e.s,e.d,-r.gds); s(e.s,e.s,r.gm+r.gds); inj(e.s,-i0); } }
    const x=resolve(A,b,n); if(!x) break; let dm=0; for(const [,i] of idx){ dm=Math.max(dm,Math.abs(x[i]-V[i])); } for(let i=0;i<n;i++) V[i]=x[i]; if(dm<1e-9&&it>2){ ok=true; break; } }
  const out=new Map(); for(const [x] of idx) out.set(x,vv(x)); for(const x in fixo) out.set(x,fixo[x]); return {v:out,ok,it,el,K}; }
/** Limite de passo da juncao (como o SPICE faz), para o Newton nao explodir. */
function pn(v,o,nv,is){ if(o===undefined) return Math.min(v,.75); const vc=nv*ln(nv/(1.4142135623730951*is)); if(v>vc&&Math.abs(v-o)>2*nv){ if(o>0){ const a=1+(v-o)/nv; v=a>0?o+nv*ln(a):vc; } else v=nv*ln(v/nv); } return v; }
function jf(e,vgs,vds){ const vp=e.vp, b=e.idss/(vp*vp), lam=.01; if(vds<0) vds=0; if(vgs<=vp) return {id:GMIN*vds,gm:0,gds:GMIN}; const u=vgs-vp;
  if(vds<u) return {id:b*(2*u*vds-vds*vds),gm:2*b*vds,gds:2*b*(u-vds)+GMIN}; return {id:b*u*u*(1+lam*vds),gm:2*b*u*(1+lam*vds),gds:b*u*u*lam+GMIN}; }
/** Resposta de frequencia com a fonte de 1 V no no de entrada (ou o.fonte). F: frequencias (Hz). Devolve {no: [[re,im],...]} so para os nos pedidos. */
function ac(K,op,F,quais){ const {n,idx,fixo,el}=K, vv=x=>x in fixo?fixo[x]:op.v.get(x), out={}; for(const q of quais) out[q]=[];
  // pecas nao lineares viram condutancias no ponto de repouso
  const lin=el.map(e=>{ if(e.t==='D'){ const vd=vv(e.a)-vv(e.b), g=e.is*ex(Math.min(vd/e.nv,80))/e.nv+GMIN; return {t:'R',a:e.a,b:e.b,g}; }
    if(e.t==='Q'){ const S=e.s, vbe=S*(vv(e.b)-vv(e.e)), vbc=S*(vv(e.b)-vv(e.c)), xf=ex(Math.min(vbe/VT,80)), xr=ex(Math.min(vbc/VT,80)), gf=e.is*xf/VT, gr=e.is*xr/VT, ic=e.is*(xf-1)-e.is*(xr-1)*(1+1/e.br);
      return {t:'Qs',b:e.b,c:e.c,e:e.e,a:gf,bb:-(1+1/e.br)*gr,cc:gf/e.bf+GMIN,d:gr/e.br,go:Math.abs(ic)/e.va}; }
    if(e.t==='J'){ const r=jf(e,vv(e.g)-vv(e.s),vv(e.d)-vv(e.s)); return {t:'Js',g:e.g,d:e.d,s:e.s,gm:r.gm,gds:r.gds}; } return e; });
  const vin=K.vin;
  for(const f of F){ const w=2*PI*f, Ar=new Float64Array(n*n), Ai=new Float64Array(n*n), br=new Float64Array(n), bi=new Float64Array(n);
    const terra=x=>x in fixo||x===vin; const fx=x=>x===vin?1:0;
    const s=(r,c,gr,gi)=>{ if(terra(r)) return; const i=idx.get(r); if(terra(c)){ const v=fx(c); br[i]-=gr*v; bi[i]-=gi*v; } else { const j=idx.get(c); Ar[i*n+j]+=gr; Ai[i*n+j]+=gi; } };
    const y2=(a,b,gr,gi)=>{ s(a,a,gr,gi); s(a,b,-gr,-gi); s(b,b,gr,gi); s(b,a,-gr,-gi); };
    for(let i=0;i<n;i++) Ar[i*n+i]+=GMIN; if(!terra('IN')&&vin!=='IN'){}
    for(const e of lin){ if(e.t==='R') y2(e.a,e.b,e.g,0); else if(e.t==='C') y2(e.a,e.b,0,w*e.c); else if(e.t==='L'){ const zr=1e-3, zi=w*e.l, d=zr*zr+zi*zi; y2(e.a,e.b,zr/d,-zi/d); }
      else if(e.t==='Qs'){ const {a,bb,cc,d}=e; s(e.c,e.b,a+bb,0); s(e.c,e.c,-bb+e.go,0); s(e.c,e.e,-a-e.go,0); s(e.b,e.b,cc+d,0); s(e.b,e.c,-d,0); s(e.b,e.e,-cc,0); s(e.e,e.b,-(a+bb+cc+d),0); s(e.e,e.c,bb+d-e.go,0); s(e.e,e.e,a+cc+e.go,0); }
      else if(e.t==='Js'){ s(e.d,e.g,e.gm,0); s(e.d,e.d,e.gds,0); s(e.d,e.s,-e.gm-e.gds,0); s(e.s,e.g,-e.gm,0); s(e.s,e.d,-e.gds,0); s(e.s,e.s,e.gm+e.gds,0); }
      else if(e.t==='U'){ const k=e.k, A0=2e5, wt=2*PI*e.gbw, dr=1, di=w*A0/wt, dd=dr*dr+di*di, Ar0=A0*dr/dd, Ai0=-A0*di/dd;   // A(jw) = A0/(1 + jw A0/wt)
        if(!terra(e.o)) Ar[idx.get(e.o)*n+k]-=1; const put=(x,gr,gi)=>{ if(terra(x)){ const v=fx(x); br[k]-=gr*v; bi[k]-=gi*v; } else { Ar[k*n+idx.get(x)]+=gr; Ai[k*n+idx.get(x)]+=gi; } }; put(e.o,1,0); put(e.p,-Ar0,-Ai0); put(e.m,Ar0,Ai0); }
      else if(e.t==='V'){ const k=e.k; if(!terra(e.a)) Ar[idx.get(e.a)*n+k]-=1; if(terra(e.a)){ Ar[k*n+k]+=1e-12; } else { Ar[k*n+idx.get(e.a)]+=1; br[k]+=1; } } }
    // no de entrada fixo em 1 V: a linha dele sai do sistema
    if(!(vin in fixo)&&idx.has(vin)){ const i=idx.get(vin); for(let j=0;j<n;j++){ Ar[i*n+j]=0; Ai[i*n+j]=0; } Ar[i*n+i]=1; br[i]=1; bi[i]=0; }
    const x=resolveC(Ar,Ai,br,bi,n); for(const q of quais){ if(!x){ out[q].push([NaN,NaN]); continue; } if(q in fixo) out[q].push([0,0]); else if(q===vin) out[q].push([1,0]); else { const i=idx.get(q); out[q].push(i===undefined?[0,0]:[x[0][i],x[1][i]]); } } }
  return out; }
const mod=z=>raiz(z[0]*z[0]+z[1]*z[1]);
/** Frequencias em escala logaritmica, sempre as mesmas. */
function freqs(a,b,n){ const la=ln(a), lb=ln(b), o=[]; for(let i=0;i<n;i++) o.push(Math.round(ex(la+(lb-la)*i/(n-1))*100)/100); return o; }
return {MAT,valor,pote,texto,curva,DIODOS,BJT,JFET,OPAMP,diodo,transistor,jfet,opamp,no,ESPECIAIS,NPINOS,TIPOS,normaliza,nos,Circuito,dc,ac,mod,freqs,resolve,resolveC,VT};
});
