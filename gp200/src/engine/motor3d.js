/* motor3d.js - desenho 3D pequeno em WebGL2, sem biblioteca. Tudo e nosso: formas, materiais e luz de estudio feitos por conta, sem imagem de fora.
   So desenha quando pedem: parado nao gasta nada. Igual nos dois programas. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.MOTOR3D=f(); })(typeof self!=='undefined'?self:this,function(){
'use strict';
// ---------------------------------------------------------------- matrizes 4x4 (coluna primeiro)
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mul=(a,b)=>{ const o=new Array(16); for(let c=0;c<4;c++) for(let r=0;r<4;r++) o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; };
const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1], E=(x,y,z)=>[x,0,0,0,0,y===undefined?x:y,0,0,0,0,z===undefined?x:z,0,0,0,0,1];
const RX=a=>{ const c=Math.cos(a),s=Math.sin(a); return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]; }, RY=a=>{ const c=Math.cos(a),s=Math.sin(a); return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]; }, RZ=a=>{ const c=Math.cos(a),s=Math.sin(a); return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]; };
const M=(...L)=>L.reduce((a,b)=>mul(a,b)), ap=(m,p)=>{ const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]; return [0,1,2].map(i=>(m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i])/w); };
const persp=(fov,as,n,f)=>{ const t=1/Math.tan(fov/2); return [t/as,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]; }, orto=(r,n,f)=>[1/r,0,0,0,0,1/r,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1];
const nz=v=>{ const l=Math.hypot(...v)||1; return v.map(x=>x/l); }, cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const olha=(de,up)=>{ const z=nz(de), x=nz(cruz(up,z)), y=cruz(z,x), d=a=>-(a[0]*de[0]+a[1]*de[1]+a[2]*de[2]); return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1]; };

// ---------------------------------------------------------------- formas. Cada vertice: posicao, normal, uv
const nova=()=>({v:[],i:[]}), P=(g,p,n,u)=>{ g.v.push(p[0],p[1],p[2],n[0],n[1],n[2],u[0],u[1]); return g.v.length/8-1; };
/** Contorno de retangulo com cantos redondos: [x,y,nx,ny]. */
function ret(w,h,r,s=7){ r=Math.min(r,w/2,h/2); const L=[]; for(let q=0;q<4;q++) for(let i=0;i<=s;i++){ const a=(q+i/s)*Math.PI/2, cx=(q===0||q===3?1:-1)*(w/2-r), cy=(q<2?1:-1)*(h/2-r); L.push([cx+r*Math.cos(a),cy+r*Math.sin(a),Math.cos(a),Math.sin(a)]); } return L; }
const circ=(r,s=48)=>Array.from({length:s},(_,i)=>{ const a=i/s*2*Math.PI; return [r*Math.cos(a),r*Math.sin(a),Math.cos(a),Math.sin(a)]; });
/** Contorno livre, em ordem anti-horaria, com normais calculadas. */
const livre=L=>L.map((p,i)=>{ const a=L[(i+L.length-1)%L.length], b=L[(i+1)%L.length], d=nz([b[1]-a[1],a[0]-b[0],0]); return [p[0],p[1],d[0],d[1]]; });
/** Levanta um contorno: altura d, borda arredondada b, base mais larga em tp. */
function ergue(C,d,b,tp=0){ const g=nova(), n=C.length, A=[]; let mx=0,my=0; for(const c of C){ mx=Math.max(mx,Math.abs(c[0])); my=Math.max(my,Math.abs(c[1])); } const uv=(x,y)=>[x/(2*mx)+.5,y/(2*my)+.5], S=5, inc=Math.atan2(tp,d), ci=Math.cos(inc), si=Math.sin(inc);
  const anel=f=>{ const a=C.map(f); a.push(a[0]); return a; }; A.push(anel(c=>P(g,[c[0]+c[2]*tp,c[1]+c[3]*tp,0],[c[2]*ci,c[3]*ci,si],uv(c[0],c[1]))));
  for(let j=0;j<=S;j++){ const a=j/S*Math.PI/2, e=b*(1-Math.cos(a)), z=d-b+b*Math.sin(a); A.push(anel(c=>P(g,[c[0]-c[2]*e,c[1]-c[3]*e,z],nz([c[2]*Math.cos(a),c[3]*Math.cos(a),Math.sin(a)+(j?0:si)]),uv(c[0]-c[2]*e,c[1]-c[3]*e)))); }
  for(let k=0;k+1<A.length;k++) for(let i=0;i<n;i++) g.i.push(A[k][i],A[k][i+1],A[k+1][i+1],A[k][i],A[k+1][i+1],A[k+1][i]);
  const m=P(g,[0,0,d],[0,0,1],[.5,.5]), L=A[A.length-1]; for(let i=0;i<n;i++) g.i.push(m,L[i],L[i+1]); return g; }
const caixa=(w,h,d,r,b,tp)=>ergue(ret(w,h,r),d,b===undefined?1:b,tp);
/** Peca de torno: perfil [[raio,altura,estria?]...]; es: [quantas estrias, fundura]. */
function torno(L,s=40,es){ const g=nova(), N=[]; for(let k=0;k+1<L.length;k++){ const a=L[k], b=L[k+1]; N.push(nz([b[1]-a[1],a[0]-b[0],0])); } const seg=es?Math.max(s,es[0]*6):s, lisa=(a,b)=>a&&b&&a[0]*b[0]+a[1]*b[1]>.7;
  for(let k=0;k+1<L.length;k++){ const m=[0,1].map(e=>{ const o=N[k+(e?1:-1)]; return lisa(N[k],o)?nz([N[k][0]+o[0],N[k][1]+o[1],0]):N[k]; }), base=g.v.length/8; for(let i=0;i<=seg;i++){ const a=i/seg*2*Math.PI, c=Math.cos(a), q=Math.sin(a); for(const e of [0,1]){ const p=L[k+e], w=es&&p[2]?1-es[1]*(.5+.5*Math.cos(a*es[0])):1, t=es&&p[2]?es[1]*es[0]*.5*Math.sin(a*es[0]):0, n=m[e]; P(g,[p[0]*w*c,p[0]*w*q,p[1]],nz([c*n[0]+q*t*n[0],q*n[0]-c*t*n[0],n[1]]),[c*p[0]/L[0][0]*.5+.5,q*p[0]/L[0][0]*.5+.5]); } }
    for(let i=0;i<seg;i++){ const o=base+i*2; g.i.push(o,o+2,o+3,o,o+3,o+1); } } return g; }
/** Cano ao longo de um caminho. */
function cano(C,r,s=12){ const g=nova(); let up=[0,0,1]; const A=C.map((p,i)=>{ const t=nz([0,1,2].map(k=>C[Math.min(i+1,C.length-1)][k]-C[Math.max(i-1,0)][k])); if(Math.abs(t[2])>.95) up=[0,1,0]; const x=nz(cruz(up,t)), y=cruz(t,x), o=[]; for(let j=0;j<=s;j++){ const a=j/s*2*Math.PI, n=[0,1,2].map(k=>x[k]*Math.cos(a)+y[k]*Math.sin(a)); o.push(P(g,p.map((q,k)=>q+n[k]*r),n,[i/C.length,j/s])); } return o; }); for(let i=0;i+1<A.length;i++) for(let j=0;j<s;j++) g.i.push(A[i][j],A[i][j+1],A[i+1][j+1],A[i][j],A[i+1][j+1],A[i+1][j]); return g; }
const plano=(w,h)=>{ const g=nova(); for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) P(g,[x*w/2,y*h/2,0],[0,0,1],[x*.5+.5,y*.5+.5]); g.i.push(0,1,2,0,2,3); return g; };
/** Inclina a tampa: a altura muda com y. s = quanto por unidade. */
function rampa(g,s){ const v=g.v; for(let o=0;o<v.length;o+=8){ const y=v[o+1], z=v[o+2], b=1+s*y, n=nz([v[o+3],v[o+4]-z*s/b*v[o+5],v[o+5]/b]); v[o+2]=z*b; v[o+3]=n[0]; v[o+4]=n[1]; v[o+5]=n[2]; } return g; }

// ---------------------------------------------------------------- sombreadores
const VS=`#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 t; uniform mat4 uV,uG,uL; out vec3 o,w,N; out vec2 u; out vec4 s; out mat3 R;
void main(){ vec4 q=uG*vec4(p,1.); o=p; w=q.xyz; mat3 m=mat3(uG); R=mat3(normalize(m[0]),normalize(m[1]),normalize(m[2])); N=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))); u=t; s=uL*q; gl_Position=uV*q; }`;
const FS=`#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 o,w,N; in vec2 u; in vec4 s; in mat3 R; out vec4 C;
uniform int uM; uniform vec4 uA,uB,uP,uQ; uniform vec3 uO,uK; uniform float uF; uniform sampler2D uT; uniform sampler2DShadow uS; uniform vec4 uX[8]; uniform int uXn;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.5+ns(p*2.03+7.1)*.25+ns(p*4.1+3.3)*.125; }
vec2 face(){ vec3 a=abs(normalize(cross(dFdx(o),dFdy(o)))); return a.z>.6?o.xy:a.x>.6?o.yz:o.xz; }
float couro(vec2 p){ vec2 i=floor(p),f=fract(p); float d=9.,e=9.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(x,y); vec2 r=g+vec2(h1(i+g),h1(i+g+17.))-f; float q=dot(r,r); if(q<d){e=d;d=q;}else if(q<e)e=q; } return smoothstep(.0,.35,sqrt(e)-sqrt(d)); }
float alt(vec2 p){ if(uM==3) return couro(p)*.9+ns(p*3.)*.2; if(uM==4){ vec2 a=abs(fract(p)-.5); float x=mod(floor(p.x)+floor(p.y),2.); return 1.-mix(a.x,a.y,x)*2.; } if(uM==5) return fb(vec2(p.x*.12,p.y*2.2)); if(uM==8) return fb(p*1.3)*1.6; if(uM==9) return sin(p.y*6.283)*.5; return fb(p); }
float quadro(vec3 r,vec3 c,vec2 z,float b){ float d=dot(r,c); if(d<=0.) return 0.; vec3 t=normalize(cross(vec3(0,1,0),c)),v=cross(c,t); vec2 q=abs(vec2(dot(r,t),dot(r,v))/d)-z; vec2 e=vec2(1.)-smoothstep(vec2(-b),vec2(b),q); return e.x*e.y; }
vec3 estudio(vec3 r,float g){ float b=.04+g*.9,k=1./(1.+g*2.2); vec3 c=mix(vec3(.03,.03,.035),vec3(.17,.18,.20),smoothstep(-.7,1.,r.y)); c+=vec3(1.,.965,.92)*3.1*k*quadro(r,normalize(vec3(-.55,.72,.62)),vec2(.52,.26),b); c+=vec3(.72,.86,1.)*2.6*k*quadro(r,normalize(vec3(.92,.12,.5)),vec2(.12,.75),b); c+=vec3(1.,.9,.8)*.5*k*quadro(r,normalize(vec3(-.2,-.75,.6)),vec2(.7,.1),b); return c; }
vec3 amb(vec3 f,float g,float nv){ vec4 r=g*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y; vec2 q=vec2(-1.04,1.04)*a+r.zw; return f*q.x+q.y; }
float som(){ vec3 q=s.xyz*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 1.; float a=0.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++) a+=texture(uS,vec3(q.xy+vec2(x,y)*1.4/1024.,q.z-.0035)); return a/9.; }
void main(){
  if(uM==10){ vec2 q=abs(o.xy-uP.zw)-uP.xy+uQ.x; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uQ.x; float a=uA.a*pow(1.-smoothstep(-uQ.y*.35,uQ.y,d),1.6); C=vec4(0.,0.,0.,a*uF); return; }
  vec3 n=normalize(N),v=normalize(uO-w),gg=cross(dFdx(w),dFdy(w)); if(dot(n,gg)<0.) n=-n; vec3 nl0=n; vec3 c=uA.rgb; float g=uP.x,m=uP.y,al=1.; vec2 f=face()*uP.w; float fw=max(length(fwidth(f)),1e-4),lod=clamp(1.3-fw*1.5,0.,1.);
  if(uM==6||uM==7){ vec4 t=texture(uT,u); if(uM==7){ C=vec4(t.rgb*uB.a*uF,t.a*uF); return; } al=t.a; if(al<.004) discard; c=t.rgb/max(al,.004); c*=c; }
  if(uP.z>0.&&lod>0.&&uM!=6){ float e=.35,h=alt(f); vec2 d=vec2(alt(f+vec2(e,0))-h,alt(f+vec2(0,e))-h)/e; vec3 a=abs(normalize(cross(dFdx(o),dFdy(o)))); vec3 b=a.z>.6?vec3(d,0.):a.x>.6?vec3(0.,d):vec3(d.x,0.,d.y); n=normalize(n-R*b*uP.z*lod);
    if(uM==3) c*=mix(1.,.72+.42*h,lod); if(uM==5) c=mix(c,uB.rgb,smoothstep(.25,.6,h)*.85); if(uM==8) c*=.9+.2*h; }
  if(uM==4){ vec2 q=floor(f); float x=mod(q.x+q.y,2.); float fio=step(.86,fract(q.y*.0833+.01))*uB.a; vec3 k=mix(uA.rgb,uB.rgb,x); vec3 md=mix(uA.rgb,uB.rgb,.5); c=mix(md,k*(.7+.5*alt(f)),lod); c=mix(c,uB.rgb*1.35,fio*.6); g=.9; for(int i=0;i<uXn;i++){ float d=length(o.xy-uX[i].xy)/uX[i].z; c*=mix(1.,.40+.28*smoothstep(.25,.95,d),1.-smoothstep(.97,1.02,d)); c*=1.-.35*(1.-smoothstep(0.,.045,abs(d-1.))); } }
  if(uM==2&&uQ.z>0.){ float a=fb(vec2(f.x*.04,f.y*3.)); g=clamp(g+(a-.4)*.35*lod,.05,1.); c*=1.+(a-.42)*.35*lod; }
  if(uM==11){ float d=length(o.xy)/uQ.x; float a=.5+.5*sin(d*uQ.y); n=normalize(n+R*vec3(normalize(o.xy+1e-4)*(a-.5)*.35,0.)); }
  if(uM==1&&uQ.w>0.){ float z=h1(floor(f*3.)); c+=c*step(.9,z)*uQ.w*lod; }
  float nv=max(dot(n,v),.02); vec3 f0=mix(vec3(.04),c,m),df=c*(1.-m); float sh=som(); vec3 L=uK,h=normalize(L+v); float nl=max(dot(n,L),0.),nh=max(dot(n,h),0.),a2=pow(max(g,.06),4.),z0=nh*nh*(a2-1.)+1.,D=a2/(3.1416*z0*z0),kk=(g+1.)*(g+1.)/8.,G=1./((nl*(1.-kk)+kk)*(nv*(1.-kk)+kk)*4.); vec3 F=f0+(1.-f0)*pow(1.-max(dot(h,v),0.),5.);
  vec3 lz=(df*.318*(1.-F)+min(D*G,6.)*F)*nl*sh*3.4; vec3 ce=mix(vec3(.17,.16,.16),vec3(.52,.55,.60),n.y*.5+.5)+vec3(.20)*max(n.z,0.); lz+=df*ce*(.55+.45*sh); lz+=estudio(reflect(-v,n),g)*amb(f0,g,nv)*(.45+.55*sh);
  if(uM==1&&uB.a>1.){ float r=pow(1.-max(dot(nl0,v),0.),5.); lz=lz*.96+estudio(reflect(-v,nl0),.09)*(.045+.55*r)*(uB.a-1.)*(.5+.5*sh); }
  if(uM==12) lz=c*uB.a+lz*.25; lz*=.92; lz=(lz*(2.51*lz+.03))/(lz*(2.43*lz+.59)+.14); C=vec4(pow(clamp(lz,0.,1.),vec3(1./2.2)),1.)*al*uF; }`;
const VZ=`#version 300 es
layout(location=0) in vec3 p; uniform mat4 uG,uL; void main(){ gl_Position=uL*uG*vec4(p,1.); }`, FZ=`#version 300 es
precision mediump float; out vec4 c; void main(){ c=vec4(1.); }`;
/** Materiais: t = tipo; c/d cores; r aspero; m metal; b relevo; e escala do relevo; v verniz (pinta: 1 + quanto). */
const TIPO={liso:0,pinta:1,metal:2,couro:3,pano:4,madeira:5,papel:6,brilho:7,martelado:8,borracha:9,sombra:10,disco:11,luz:12};
const lin=h=>{ const n=parseInt(String(h).slice(1),16); return [n>>16&255,n>>8&255,n&255].map(x=>Math.pow(x/255,2.2)); };

/** Abre o motor. Devolve null se o computador nao tiver WebGL2. */
function abre(){ const cv=document.createElement('canvas'); let gl=null,pr,pz,un,uz,som,fb,GEO,TEX,vivo=false; const ao=[], SZ=1024;
  const liga=()=>{ gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'}); if(!gl) return false; GEO=new Map(); TEX=new Map();
    const prog=(a,b)=>{ const p=gl.createProgram(); for(const [t,s] of [[gl.VERTEX_SHADER,a],[gl.FRAGMENT_SHADER,b]]){ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); gl.attachShader(p,o); } gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getAttachedShaders(p).map(o=>gl.getShaderInfoLog(o)).join(' ')+gl.getProgramInfoLog(p)); const u={}; for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){ const n=gl.getActiveUniform(p,i).name; u[n.replace('[0]','')]=gl.getUniformLocation(p,n); } return [p,u]; };
    [pr,un]=prog(VS,FS); [pz,uz]=prog(VZ,FZ); som=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,som); gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SZ,SZ,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null); for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D,a,b);
    fb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,som,0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER,null); vivo=true; return true; };
  try{ if(!liga()) return null; }catch(e){ console.log('3D desligado: '+e.message); return null; }
  cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); vivo=false; }); cv.addEventListener('webglcontextrestored',()=>{ try{ if(liga()) ao.forEach(f=>f()); }catch(e){ vivo=false; } });
  const geo=(k,f)=>{ let g=GEO.get(k); if(g) return g; const d=f(), a=gl.createVertexArray(), b=gl.createBuffer(), i=gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER,b); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d.v),gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(d.i),gl.STATIC_DRAW); [[0,3,0],[1,3,12],[2,2,24]].forEach(([l,n,o])=>{ gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,n,gl.FLOAT,false,32,o); }); gl.bindVertexArray(null); g={a,b,i,n:d.i.length}; GEO.set(k,g); if(GEO.size>400){ const [q,z]=GEO.entries().next().value; gl.deleteVertexArray(z.a); gl.deleteBuffer(z.b); gl.deleteBuffer(z.i); GEO.delete(q); } return g; };
  /** Textura desenhada num canvas 2D. f(ctx,w,h) */
  const tex=(k,w,h,f)=>{ let t=TEX.get(k); if(t){ TEX.delete(k); TEX.set(k,t); return t; } const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); const x=gl.getExtension('EXT_texture_filter_anisotropic'); if(x) gl.texParameterf(gl.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,4); TEX.set(k,t); if(TEX.size>48){ const [q,z]=TEX.entries().next().value; gl.deleteTexture(z); TEX.delete(q); } return t; };
  const LUZ=nz([-.46,.62,.78]);
  /** Desenha as cenas no canvas interno, num quadro de w x h. cenas: [{pecas, g: matriz, raio, a: opacidade}]; cam: {fov, d}. */
  function quadro(w,h,cenas,cam){ if(!vivo||gl.isContextLost()) return null; if(cv.width<w||cv.height<h){ cv.width=Math.max(cv.width,w); cv.height=Math.max(cv.height,h); } const VP=mul(persp(cam.fov,w/h,cam.d*.2,cam.d*3),T(0,0,-cam.d)), H=cv.height;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.SCISSOR_TEST); gl.viewport(0,H-h,w,h); gl.scissor(0,H-h,w,h); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    for(const c of cenas){ const r=c.raio, LG=M(orto(r*1.12,r*.5,r*5),olha(LUZ.map(x=>x*r*2.6),[0,1,0]),T(-c.g[12],-c.g[13],-c.g[14]));
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.disable(gl.SCISSOR_TEST); gl.viewport(0,0,SZ,SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(pz); gl.uniformMatrix4fv(uz.uL,false,LG); for(const p of c.pecas) if(!p.semSombra){ const q=geo(p.k,p.f); gl.uniformMatrix4fv(uz.uG,false,p.g?mul(c.g,p.g):c.g); gl.bindVertexArray(q.a); gl.drawElements(gl.TRIANGLES,q.n,gl.UNSIGNED_SHORT,0); }
      gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.enable(gl.SCISSOR_TEST); gl.viewport(0,H-h,w,h); gl.useProgram(pr); gl.uniformMatrix4fv(un.uV,false,VP); gl.uniformMatrix4fv(un.uL,false,LG); gl.uniform3f(un.uO,0,0,cam.d); gl.uniform3fv(un.uK,LUZ); gl.uniform1f(un.uF,c.a===undefined?1:c.a); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,som); gl.uniform1i(un.uS,1); gl.uniform1i(un.uT,0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,null);
      for(const p of [...c.pecas].sort((a,b)=>(a.o||0)-(b.o||0))){ const q=geo(p.k,p.f), m=p.m, t=TIPO[m.t]; if(m.x) gl.bindTexture(gl.TEXTURE_2D,tex(m.x.k,m.x.w,m.x.h,m.x.f)); gl.uniformMatrix4fv(un.uG,false,p.g?mul(c.g,p.g):c.g); gl.uniform1i(un.uM,t); gl.uniform4f(un.uA,...(m._c||(m._c=lin(m.c||'#ffffff'))),m.al===undefined?1:m.al); gl.uniform4f(un.uB,...(m._d||(m._d=lin(m.d||'#000000'))),m.v===undefined?(t===12||t===7?1:0):m.v); gl.uniform4f(un.uP,...(m.p||[m.r===undefined?.5:m.r,m.m||0,m.b||0,m.e||1])); gl.uniform4f(un.uQ,...(m.q||[0,0,0,0]));
        const X=m.falantes||[]; gl.uniform1i(un.uXn,X.length); if(X.length) gl.uniform4fv(un.uX,X.flatMap(z=>[...z,0])); gl.depthMask(t!==6&&t!==7&&t!==10); if(p.o){ gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1-p.o,-2*p.o); } else gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindVertexArray(q.a); gl.drawElements(gl.TRIANGLES,q.n,gl.UNSIGNED_SHORT,0); } gl.depthMask(true); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.bindVertexArray(null); return {cv,w,h,VP}; }
  return {quadro,volta:f=>ao.push(f),get vivo(){ return vivo; },_gl:()=>gl}; }
return {abre,I,mul,M,T,E,RX,RY,RZ,ap,ret,circ,livre,ergue,caixa,torno,cano,plano,rampa,lin};
});
