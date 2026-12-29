// corta um texto do programa em pedacos traduziveis: fora das etiquetas HTML e dentro de title, placeholder e aria-label
const AT=/((?:title|placeholder|aria-label|alt)=")([^"<>]*)/g;
// devolve o texto com cada pedaco passado por f; f recebe o miolo sem espacos nas pontas
const mio=(s,f)=>{const m=/^([\s\u00a0]*)([\s\S]*?)([\s\u00a0]*)$/.exec(s);return m[2]&&/[A-Za-zÀ-ú]{2}/.test(m[2])?m[1]+f(m[2])+m[3]:s;};
module.exports=(s,f)=>{if(!/<\/?[a-z][^<]*>|<[a-z]+[ >]|"[^<>"]*>/i.test(s)&&!/<\w+[^>]*$/.test(s))return mio(s,f);let o='',i=0;
 const tag=t=>t.replace(AT,(_,a,b)=>a+mio(b,f));
 const g=/<\/?[a-zA-Z!][^<>]*(?:>|$)/g;let m;const p=/^[^<>]*"[^<>]*>/.exec(s)||/^[^<>]*=[^<>]*>/.exec(s);if(p){o+=tag(p[0]);i=g.lastIndex=p[0].length;}
 while((m=g.exec(s))){o+=mio(s.slice(i,m.index),f)+tag(m[0]);i=g.lastIndex;}return o+mio(s.slice(i),f);};
