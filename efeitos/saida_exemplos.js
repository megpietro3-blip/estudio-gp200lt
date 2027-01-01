// grava cada efeito pronto (.fxlab) e o som calculado no computador, para efeitos/confere.py comparar. uso: node saida_exemplos.js <pasta>
const E=require('../common/engine/efeito.js'),fs=require('fs'),d=process.argv[2];
(async()=>{const n=44100,x=new Float32Array(2*n);for(let i=0;i<n;i++){x[2*i]=.21*Math.sin(i*.061)*Math.exp(-(i%11025)/4000)+.07*Math.cos(i*.437)*(i%22050<4000?1:0);x[2*i+1]=.17*Math.sin(i*.109)*Math.exp(-(i%14700)/3000);}
fs.writeFileSync(d+'/entrada.f32',Buffer.from(x.buffer));const L=[];
for(const [i,p] of [...E.PRONTOS,...E.PEDAIS].entries()){const r=E.conferir(p);fs.writeFileSync(d+'/'+i+'.fxlab',E.montar(r));fs.writeFileSync(d+'/'+i+'.f32',Buffer.from((await E.tocar(r,x)).buffer));L.push(r.nome);}
fs.writeFileSync(d+'/lista.json',JSON.stringify(L));})();
