/* abertura.js - a imagem que a pedaleira mostra ao ligar. Ela fica dentro do firmware, como um GIF de 480x272. So mexe no arquivo .bin, no computador da pessoa: nunca envia nada a pedaleira. */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.ABERTURA=f(); })(typeof self!=='undefined'?self:this,function(){'use strict';
const W=480,H=272;
/* at..fim: trecho livre do arquivo; ram: onde ele fica na memoria; par: tamanho e endereco que o firmware le.
   tempos: iguais aos que ja estao no firmware. A pedaleira usa 1000/(15*tempo) como quadros por segundo: acima de 66 daria zero. */
const M={
 'GP-200LT':{at:0x16f659,fim:0x182d15,ram:0x8014c944,par:[0x42679,0x42681],tempos:[66],versao:'2.18',limpo:'6be75b93bd6b52f702b7e7e496926946df414c2546e69de6559adbed02b0c6d0'},
 'GP-200':{at:0x17ed29,fim:0x1a2d29,ram:0x8015ca20,par:[0x41855],tempos:[4,4,66,66,66,66,33,22,4],versao:'2.18',limpo:'303f46ff0d4631241708b56dae9ad40b2cc1a62ea03761dbbdb62db395f0d821'}};
const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
const soma=b=>{ let s=0; for(let i=0x30;i<b.length;i++) s=s+b[i]&255; return s; };

// ---- cores: a tela tem 65 mil; o GIF, ate 256
function paleta(hist,n){ let C=[]; hist.forEach((q,k)=>{ if(q) C.push([(k>>11)*255/31,(k>>5&63)*255/63,(k&31)*255/31,q]); }); if(C.length<=n) return C.map(c=>c.slice(0,3));
  const P=[.55,.77,.33], cx=L=>{ let m=0,e=0,t=0; const s=[0,0,0]; for(const c of L){ t+=c[3]; for(let j=0;j<3;j++) s[j]+=c[j]*c[3]; } const v=[0,0,0]; for(const c of L) for(let j=0;j<3;j++) v[j]+=c[3]*(P[j]*(c[j]-s[j]/t))**2; for(let j=1;j<3;j++) if(v[j]>v[e]) e=j; m=v[0]+v[1]+v[2]; return {L,e,m,t,c:s.map(x=>x/t)}; };
  let B=[cx(C)]; while(B.length<n){ let k=-1; B.forEach((b,i)=>{ if(b.L.length>1&&(k<0||b.m>B[k].m)) k=i; }); if(k<0) break; const {L,e,c}=B[k], a=L.filter(x=>x[e]<=c[e]), z=L.filter(x=>x[e]>c[e]); if(!a.length||!z.length){ B[k].m=0; if(B.every(b=>!b.m||b.L.length<2)) break; continue; } B.splice(k,1,cx(a),cx(z)); }
  let G=B.map(b=>b.c); for(let v=0;v<3;v++){ const S=G.map(()=>[0,0,0,0]); for(const c of C){ const k=perto(G,c[0],c[1],c[2]), s=S[k]; for(let j=0;j<3;j++) s[j]+=c[j]*c[3]; s[3]+=c[3]; } G=G.map((g,i)=>S[i][3]?S[i].slice(0,3).map(x=>x/S[i][3]):g); }
  return G; }
function perto(G,r,g,b){ let m=1e9,k=0; for(let i=0;i<G.length;i++){ const p=G[i], x=p[0]-r, y=p[1]-g, z=p[2]-b, d=.3*x*x+.59*y*y+.11*z*z; if(d<m){ m=d; k=i; } } return k; }
function indices(px,G,forca){ const o=new Uint8Array(W*H), memo=new Int16Array(65536).fill(-1), T=x=>x<0?0:x>255?255:x, ac=(r,g,b)=>{ const k=(r>>3)<<11|(g>>2)<<5|b>>3; return memo[k]<0?memo[k]=perto(G,r,g,b):memo[k]; };
  if(!forca){ for(let i=0;i<o.length;i++) o[i]=ac(px[i*4],px[i*4+1],px[i*4+2]); return o; }
  let A=new Float32Array((W+2)*3), N=new Float32Array((W+2)*3); for(let y=0;y<H;y++){ N.fill(0); for(let x=0;x<W;x++){ const i=y*W+x, q=(x+1)*3, c=[0,1,2].map(j=>T(px[i*4+j]+A[q+j])), k=o[i]=ac(c[0],c[1],c[2]); for(let j=0;j<3;j++){ const e=(c[j]-G[k][j])*forca; A[q+3+j]+=e*7/16; N[q-3+j]+=e*3/16; N[q+j]+=e*5/16; N[q+3+j]+=e/16; } } [A,N]=[N,A]; } return o; }

// ---- GIF
function lzw(ix){ const out=[]; let bloco=[],ac=0,nb=0,tam=9,prox=258,D=new Map(); const byte=b=>{ bloco.push(b); if(bloco.length===255){ out.push(255,...bloco); bloco=[]; } }, poe=c=>{ ac|=c<<nb; nb+=tam; while(nb>=8){ byte(ac&255); ac>>>=8; nb-=8; } };
  poe(256); let w=ix[0]; for(let i=1;i<ix.length;i++){ const c=ix[i], k=w<<8|c, v=D.get(k); if(v!==undefined){ w=v; continue; } poe(w); if(prox<4096){ if(prox===1<<tam&&tam<12) tam++; D.set(k,prox++); } else { poe(256); D=new Map(); prox=258; tam=9; } w=c; }
  poe(w); if(prox===1<<tam&&tam<12) tam++; poe(257); if(nb) byte(ac&255); if(bloco.length) out.push(bloco.length,...bloco); out.push(0); return out; }
function gif(ix,G,tempos){ const p=[...'GIF89a'].map(c=>c.charCodeAt(0)); p.push(W&255,W>>8,H&255,H>>8,0xf7,0,0); for(let i=0;i<256;i++){ const g=G[i]||[0,0,0]; p.push(Math.round(g[0]),Math.round(g[1]),Math.round(g[2])); }
  tempos.forEach((t,n)=>{ p.push(0x21,0xf9,4,4,t,0,0,0,0x2c,0,0,0,0,...(n?[1,0,1,0]:[W&255,W>>8,H&255,H>>8]),0,8); for(const b of n?lzw([ix[0]]):lzw(ix)) p.push(b); }); p.push(0x3b); return Uint8Array.from(p); }
/** px: RGBA de 480x272. Devolve o GIF com a melhor qualidade que cabe no firmware. */
function cria(px,modelo){ const m=M[modelo]; if(!m) throw Error('pedaleira desconhecida'); if(px.length!==W*H*4) throw Error('a imagem precisa ter 480 por 272 pontos'); const cabe=m.fim-m.at, h=new Uint32Array(65536); let n=0; for(let i=0;i<px.length;i+=4){ const k=(px[i]>>3)<<11|(px[i+1]>>2)<<5|px[i+2]>>3; if(!h[k]++) n++; }
  for(const [q,f] of n<=256?[[256,0]]:[[256,.7],[256,0],[160,0],[96,0],[64,0],[40,0],[24,0],[14,0],[8,0],[4,0]]){ const G=paleta(h,q), ix=indices(px,G,f), g=gif(ix,G,m.tempos); if(g.length<=cabe){ const ver=new Uint8ClampedArray(W*H*4); for(let i=0;i<ix.length;i++){ const c=G[ix[i]]; ver[i*4]=c[0]; ver[i*4+1]=c[1]; ver[i*4+2]=c[2]; ver[i*4+3]=255; } return {gif:g,cores:G.length,cabe,pontilhado:!!f,ver}; } } 
  throw Error('esta imagem tem detalhe demais para caber na pedaleira. Tente outra mais simples'); }

// ---- firmware
/** Diz se o arquivo e o nosso firmware, com qualquer imagem. */
async function nosso(b,modelo){ const m=M[modelo]; if(b.length<m.fim) return false; const c=Uint8Array.from(b); c.fill(0,m.at,m.fim); for(const o of m.par) c.fill(0,o,o+8); c[14]=0; return await sha(c)===m.limpo; }
async function aplica(b,g,modelo){ const m=M[modelo]; if(!await nosso(b,modelo)) throw Error('este arquivo não é o nosso firmware '+m.versao+' da '+modelo); if(g.length>m.fim-m.at) throw Error('a imagem não cabe no firmware'); if(String.fromCharCode(...g.subarray(0,6))!=='GIF89a') throw Error('imagem inválida');
  const o=Uint8Array.from(b), v=new DataView(o.buffer); o.fill(255,m.at,m.fim); o.set(g,m.at); for(const p of m.par){ v.setUint32(p,g.length,true); v.setUint32(p+4,m.ram,true); } o[14]=soma(o); if(!await nosso(o,modelo)) throw Error('O resultado não confere. Nada foi gerado.'); return o; }
// ---- janela. x: {dlg,esc,toast,db,pick,modelo}
const PADRAO={modo:'cheia',zoom:1,dx:0,dy:0,fundo:'#000000',texto:'',cor:'#ffffff',lugar:'baixo'};
/** Desenha a imagem e o texto no quadro de 480x272. src: canvas/bitmap ou null. */
function pinta(g,src,o){ g.fillStyle=o.fundo; g.fillRect(0,0,W,H); if(src){ const e=(o.modo==='cheia'?Math.max:Math.min)(W/src.width,H/src.height)*o.zoom, w=src.width*e, h=src.height*e, lim=(v,t,T)=>{ const f=Math.abs(t-T)/2; return Math.max(-f,Math.min(f,v)); }; o.dx=lim(o.dx,w,W); o.dy=lim(o.dy,h,H); g.imageSmoothingQuality='high'; g.drawImage(src,(W-w)/2+o.dx,(H-h)/2+o.dy,w,h); }
  const t=o.texto.trim(); if(t){ let z=64; do g.font='900 '+z+'px "Arial Black",Arial,sans-serif'; while(g.measureText(t).width>W-40&&(z-=2)>12); g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round'; const y=o.lugar==='meio'?H/2:o.lugar==='cima'?16+z*.6:H-16-z*.6; g.lineWidth=Math.max(3,z/9); const c=parseInt(o.cor.slice(1),16); g.strokeStyle=(c>>16)*.3+(c>>8&255)*.59+(c&255)*.11>110?'#000':'#fff'; g.strokeText(t,W/2,y,W-24); g.fillStyle=o.cor; g.fillText(t,W/2,y,W-24); } }
/** Abre um arquivo de imagem. A maior medida fica em 1600 pontos, que ja sobra para a tela da pedaleira. */
async function abre(f){ if(f.size>40e6) throw Error('esta imagem é grande demais'); const b=await createImageBitmap(f).catch(()=>{ throw Error('não consegui abrir esta imagem. Use PNG, JPG ou WebP'); }), e=Math.min(1,1600/Math.max(b.width,b.height)), c=document.createElement('canvas'); c.width=Math.max(1,Math.round(b.width*e)); c.height=Math.max(1,Math.round(b.height*e)); c.getContext('2d').drawImage(b,0,0,c.width,c.height); b.close(); return c; }
function tela(x){ const {esc}=x, CH='abertura:'+x.modelo;
const guardada=async()=>{ try{ const v=await x.db.le('arq',CH); return v&&v.gif&&v.gif.length?v:null; }catch(e){ return null; } }, tira=()=>x.db.tira('arq',CH);
/** Miniatura para a janela do firmware. */
const mini=async c=>{ const v=await guardada(); if(!v||!c) return; const b=await createImageBitmap(new Blob([v.gif],{type:'image/gif'})).catch(()=>null); if(b) c.getContext('2d').drawImage(b,0,0,c.width,c.height); };
/** Editor. Devolve 'monta', 'ok', 'tirou' ou null. */
async function abrir(){ const v=await guardada(), o=Object.assign({},PADRAO,v&&v.o); let src=null, r=null, tm=0, vivo=true; if(v&&v.fonte) src=await createImageBitmap(v.fonte).catch(()=>null);
  const col=(i,t,c)=>'<label>'+t+' <input type="color" id="'+i+'" value="'+c+'"></label>';
  let el; const $=s=>el.querySelector(s), vazio=()=>!src&&!o.texto.trim();
  const mostra=()=>{ clearTimeout(tm); r=null; const g=$('#abt-c').getContext('2d',{willReadFrequently:true}); pinta(g,src,o); $('#abt-z').disabled=!src; $('#abt-m').disabled=!src; $('#abt-i').textContent=vazio()?'Escolha uma imagem ou escreva um texto.':'Preparando…'; if(!vazio()) tm=setTimeout(prepara,220); };
  const prepara=()=>{ if(!vivo||vazio()) return r; const g=$('#abt-c').getContext('2d',{willReadFrequently:true}); pinta(g,src,o); try{ r=cria(g.getImageData(0,0,W,H).data,x.modelo); g.putImageData(new ImageData(r.ver,W,H),0,0); $('#abt-i').textContent='É assim que vai aparecer. '+(r.cores<96?'A imagem tem muito detalhe, então usei só '+r.cores+' cores para caber. Uma imagem mais simples fica melhor.':'Cabe no firmware.'); }catch(e){ r=null; $('#abt-i').textContent=e.message; } return r; };
  const guarda=async()=>{ if(!r) prepara(); if(!r){ x.toast(vazio()?'Escolha uma imagem ou escreva um texto.':'Não consegui preparar esta imagem.',true); return false; } let fonte=null; if(src){ const c=document.createElement('canvas'); c.width=src.width; c.height=src.height; c.getContext('2d').drawImage(src,0,0); fonte=await new Promise(k=>c.toBlob(k,'image/png')); } try{ await x.db.poe('arq',CH,{gif:r.gif,o:Object.assign({},o),fonte}); return true; }catch(e){ x.toast('Não consegui guardar a imagem neste computador.',true); return false; } };
  const S=await x.dlg({title:'Imagem ao ligar a pedaleira',html:'<div class="ab"><div><canvas id="abt-c" width="480" height="272" tabindex="0" aria-label="Prévia da tela da pedaleira"></canvas><p class="mut" id="abt-i"></p></div><div class="abo"><button id="abt-p">Escolher imagem…</button><label>Encaixe <select id="abt-m"><option value="cheia">Preencher a tela</option><option value="inteira">Mostrar inteira</option></select></label><label>Zoom <input type="range" id="abt-z" min="1" max="4" step="0.02"></label>'+col('abt-f','Fundo',o.fundo)+'<label>Texto <input id="abt-t" maxlength="40" placeholder="Nome da banda" value="'+esc(o.texto)+'"></label><label>Lugar <select id="abt-l"><option value="cima">Em cima</option><option value="meio">No meio</option><option value="baixo">Embaixo</option></select></label>'+col('abt-k','Cor do texto',o.cor)+'</div></div><p class="mut">Arraste a imagem na prévia para mudar a posição. Ela vai <b>dentro do firmware</b>: depois de guardar, monte o firmware e instale pelo programa da Valeton. GIF animado vira imagem parada.</p>',
    buttons:[['Fechar',null],...(v?[['Voltar à imagem padrão','tira']]:[]),['Guardar','ok'],['Guardar e montar o firmware…','monta','pri']],
    collect:(b,q)=>{ if(q==='tira') return q; if(el.dataset.ocupa) return false; el.dataset.ocupa='1'; guarda().then(k=>{ delete el.dataset.ocupa; if(k) fecha(q); }); return false; },
    open:(b,done)=>{ el=b; fecha=done; $('#abt-m').value=o.modo; $('#abt-z').value=o.zoom; $('#abt-l').value=o.lugar; const c=$('#abt-c');
      $('#abt-p').onclick=async()=>{ const [f]=await x.pick('image/*'); if(f) await poe(f); };
      const liga=(i,k,ev,num)=>$(i).addEventListener(ev,e=>{ o[k]=num?+e.target.value:e.target.value; if(k==='modo'){ o.dx=o.dy=0; } mostra(); }); liga('#abt-m','modo','change'); liga('#abt-z','zoom','input',1); liga('#abt-f','fundo','input'); liga('#abt-t','texto','input'); liga('#abt-l','lugar','change'); liga('#abt-k','cor','input');
      let p=null; c.onpointerdown=e=>{ if(!src) return; p=[e.clientX,e.clientY,o.dx,o.dy]; c.setPointerCapture(e.pointerId); }; c.onpointermove=e=>{ if(!p) return; const k=W/c.getBoundingClientRect().width; o.dx=p[2]+(e.clientX-p[0])*k; o.dy=p[3]+(e.clientY-p[1])*k; mostra(); }; c.onpointerup=c.onpointercancel=()=>{ p=null; };
      c.onkeydown=e=>{ const d={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]}[e.key]; if(d&&src){ e.preventDefault(); o.dx+=d[0]; o.dy+=d[1]; mostra(); } };
      const dl=b.querySelector('.ab'); dl.ondragover=e=>e.preventDefault(); dl.ondrop=e=>{ e.preventDefault(); const f=e.dataTransfer.files[0]; if(f) poe(f); }; mostra(); }});
  vivo=false; clearTimeout(tm); if(S==='tira'){ await tira(); x.toast('Imagem tirada. O próximo firmware que você montar usa a padrão.'); return 'tirou'; } if(S==='ok') x.toast('Imagem guardada. Agora monte o firmware.'); return S;
  async function poe(f){ try{ const c=await abre(f); if(!vivo) return; src=c; o.zoom=1; o.dx=o.dy=0; $('#abt-z').value=1; mostra(); }catch(e){ x.toast(e.message,true); } } }
let fecha=()=>{};
return {guardada,abrir,mini,tira}; }
return {W,H,M,cria,aplica,nosso,soma,sha,pinta,abre,tela};
});
