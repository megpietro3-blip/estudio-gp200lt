// firmware LT com efeitos, emulado. Nada de USB real.
const F=require('../ab27/blib/fw.js');const {Pedal,setBlk,tlv,N}=F;const fs=require('fs');const R='D:/Users/pipaj/Downloads/Projetos/estudio-gp200lt/src/',E=require(R+'engine/efeito.js');
const Z=0x6E3000,cat=JSON.parse(fs.readFileSync(R+'catalog.json','utf8'));
const crc32=(u,c=~0)=>{for(const x of u){c^=x;for(let k=0;k<8;k++)c=c>>>1^(0xEDB88320&-(c&1));}return ~c>>>0;};
class P25 extends Pedal{constructor(o={}){super(__dirname+'/'+(o.img||'f25.bin'),{cache:__dirname+'/'+(o.cache||'c25.json'),...o});this.k=1;const P=this,val=()=>(0xFFFFFF-Math.floor(P.e.vm.ic()*P.k))&0xFFFFFF;
  this.e.hooks.set(0x19bc8,(E,r)=>{r[0]=val();});this.e.hooks.set(0x19bd0,(E,r)=>{r[0]=(E.vm.L32(r[0]>>>0)-val())&0xFFFFFF;});this.e.hooks.set(0x80174C00,(E,r)=>{r[0]=val();});}
 nor(){super.nor();this.e.flash.fill(P25.lixo===undefined?0xff:P25.lixo,Z,0x700000);if(P25.pool)this.e.flash.set(P25.pool,Z);const h=this.e.hooks.get(0xC7DC);this.quebra=-1;
  this.e.hooks.set(0xC7DC,(E,R)=>{const x=R[1]>>>0,seq=E.vm.L8(x+6);if(seq===6||seq===9){const a=E.vm.L32(x)>>>0;if(this.zona&&(a<Z||a>=0x6FE000))throw Error('gravou fora do trecho '+a.toString(16));if(this.quebra===0)throw Error('QUEDA');if(this.quebra>0)this.quebra--;}return h(E,R);});}
 pool(){return Buffer.from(this.e.flash.subarray(Z,0x700000));}
 mx(op,{r=0,a=0,b=0,p=[]}={}){const v=new Uint8Array(16+p.length),d=new DataView(v.buffer);v.set([4,op,77,0]);[r,a,b].forEach((w,i)=>d.setUint32(4+4*i,w>>>0,true));v.set(p,16);const t=this.send(0x11,tlv(0x1003,v)).filter(x=>x[0]===3&&x[1]===16);if(t.length!==1)return null;const q=t[0],e=new DataView(q.buffer,q.byteOffset,q.length);if(q[4]!==4||q[5]!==op||q[6]!==77||q.length!==4+e.getUint16(2,true))throw Error('resposta errada');return {status:q[7],r:e.getUint32(8,true),a:e.getUint32(12,true),b:e.getUint32(16,true),p:Uint8Array.from(q.subarray(20))};}
 poe(k,u,{crc=crc32(u),salva=true}={}){let x=this.mx(1,{r:crc,a:u.length});if(x.status)return x;const s=x.b;for(let a=0;a<u.length;a+=1024){x=this.mx(2,{r:crc,a,b:s,p:u.subarray(a,a+1024)});if(x.status)return x;}x=this.mx(3,{r:crc,b:s});if(x.status||!salva)return x;return this.mx(6,{r:crc,a:k});}
 lista(){const L=[];for(let s=0;s<9;s++){const x=this.mx(8,{a:s});if(x.r)L.push({s,k:x.r-1,nome:nome(x.p)});}return L.sort((a,b)=>a.k-b.k);}}
const nome=m=>{const o=new DataView(m.buffer,m.byteOffset).getUint32(56,true);let s='';for(let i=o;m[i];i++)s+=String.fromCharCode(m[i]);return s;};
let ok=0,bad=0;const t=(n,c,x)=>{c?ok++:(bad++,console.log('FALHA',n,x===undefined?'':JSON.stringify(x)));},fim=()=>console.log('ok',ok,'falhas',bad);
const pronto=n=>E.montar(E.conferir(E.PRONTOS.find(p=>p.nome===n)));
const id=(f,i)=>(0xE9000000|f<<16|i)>>>0;
const mod=(f,i,par)=>({id:id(f,i),on:1,par:par||[...Array(13)].map((_,s)=>{const m=cat[f].models[i],q=m.p.find(z=>z.s===s);return q?q.d:0;})});
const limpo=(P,L)=>{const q=Buffer.from(P.read(0,true));for(let i=0;i<11;i++){q[108+i]=i;setBlk(q,i,{id:id(i,cat[i].count),on:0});}for(const [k,m] of L)setBlk(q,k,m);return q;};
module.exports={P25,E,F,cat,crc32,t,fim,pronto,mod,limpo,nome,id,Z,tlv,setBlk,N};
