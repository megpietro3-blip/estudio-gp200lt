// GP-200 simulada, escrita SO a partir da especificacao publica. Quadros, MXE1 e codigos de modelo vem do client.mjs dela (codigo independente do nosso).
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');const S=path.join(__dirname,'../ref/spec',fs.readdirSync(path.join(__dirname,'../ref/spec'))[0]);
const hex=h=>Uint8Array.from(h.match(/../g).map(x=>parseInt(x,16))),MSG=JSON.parse(fs.readFileSync(S+'/messages.json')),CAT=JSON.parse(fs.readFileSync(S+'/catalog.json'));
const dv=b=>new DataView(b.buffer,b.byteOffset,b.byteLength),cat=(...a)=>Uint8Array.from(a.flatMap(x=>[...x])),tlv=(t,v)=>cat([t&255,t>>8,v.length&255,v.length>>8],v),nul=n=>new Uint8Array(n);
let L=null;async function load(){return L||(L=await import(pathToFileURL(S+'/client.mjs')));}
class Sim{
  constructor(o={}){this.o=o;const N=MSG.native;this.stock=!!o.stock;this.eqModels=o.peq===false?6:7;this.res=L.resolver(CAT,null,this.eqModels);this.chunk=o.chunk||1024;this.flags=o.flags===undefined?0x201FFF:o.flags;this.rx=new L.Receiver();this.sinks=new Set();this.log=[];this.bad=[];this.bankCommits=0;
    const live=hex(N.Active.response).slice(8);if(live.length!==1168)throw Error('exemplo '+live.length);this.slots=[];for(let i=0;i<256;i++){const b=Uint8Array.from(live);this.setSlot(b,i);const n='Preset '+i;for(let k=0;k<16;k++)b[4+16+k]=k<n.length?n.charCodeAt(k):0;if(this.stock){const h=this.at(b,2);h[14]=0;const r=this.at(b,8);r[2]=r[3]=11;for(const [k,w] of [[10,13],[10,14],[0,13],[1,13]])dv(this.at(b,20,x=>x[0]===k)).setUint32(8+4*w,0,true);}this.slots.push(b);}
    this.cur=0;this.live=Uint8Array.from(this.slots[0]);this.state=L.records(hex(N.State.response));for(let i=0;i<3;i++){const v=nul(40);v[0]=i;for(let k=0;k<20;k++)v[20+k]=k%27;this.state.push({type:0x100E,value:v});}{const v=nul(8);v[2]=120;v[4]=50;this.state.push({type:0x1002,value:v});}this.state.push({type:0x1000,value:nul(4)});this.banks={};this.scMode=0;this.snd=this.snv=0;this.sfu=[27,0,28,0,29,0,30,0,1,2,3,4,5,6,7,8,...(o.eight?[63,63,63,63,0,0]:[])];this.ir=[...Array(20)].map((_,i)=>i<2?{name:'IR '+i,data:nul(4096)}:null);this.clo=[...Array(10)].map((_,i)=>i===0||i===5?{name:'Clo '+i,data:nul(8192)}:null);this.nam=[...Array(32)].map(()=>nul(7552));this.nt=null;this.syncSlot();if(!this.stock)for(const s of o.scenes||[5]){this.live=Uint8Array.from(this.slots[s]);const l=this.stOf();this.banks[s]={st:[l,l,l,l].map(x=>x.slice()),base:l.slice()};}this.live=Uint8Array.from(this.slots[0]);this.bank=null;}
  // ---- cenas: banco na memoria {st,base,act}, gravado so pelo STORE
  scm(m,id){const r=this.res(m,id);return {ord:r.ordinal,mask:r.none?(m===10?0x6000:0):r.mask===undefined?r.parameterMask|(m===10?0x6000:0):r.mask,key:(r.family<<24|r.ordinal)>>>0};}
  stOf(b=this.live){const x=nul(664);for(let m=0;m<11;m++){const k=this.at(b,20,v=>v[0]===m);x.set(k.subarray(8,68),60*m);if(k[1])x[660+(m>>3)]|=1<<(m&7);}return x;}
  play(st){const ids=this.ids(this.live);for(let m=0;m<11;m++){const k=this.at(this.live,20,v=>v[0]===m),M=this.scm(m,ids[m]).mask;for(let j=0;j<15;j++)if(M>>>j&1)k.set(st.subarray(60*m+4*j,60*m+4*j+4),8+4*j);const on=st[660+(m>>3)]>>(m&7)&1;k[1]=on;}}
  masks(){return this.ids(this.live).map((id,m)=>this.scm(m,id).mask);}
  snapOf(wide){const n=wide?8:4,len=wide?6800:4144,x=nul(len),d=dv(x),b=this.bank,ids=this.ids(this.live),l=this.stOf();d.setUint32(0,wide?0x3253424D:0x3153424D,true);d.setUint32(4,wide?2:1,true);d.setUint32(8,len,true);d.setUint32(12,++this.snv,true);d.setUint32(16,this.cur,true);d.setUint32(20,this.scMode,true);d.setUint32(24,b?(b.st.length===8?255:15):0,true);d.setUint32(28,b&&b.act>=0?b.act:255,true);d.setUint32(32,b?1:0,true);d.setUint16(64,this.cur,true);
    const r8=this.at(this.live,8);x.set(r8.subarray(4,15),77);x[88]=r8[2];x[89]=r8[3];x[92]=this.at(this.live,2)[14];ids.forEach((id,m)=>{const q=this.scm(m,id);x[66+m]=q.ord;d.setUint32(94+4*m,q.key,true);d.setUint16(138+2*m,q.mask,true);});
    for(let i=0;i<n;i++)if(b)x.set(b.st[i]||b.base,160+664*i);if(b)x.set(b.base,160+664*n);x.set(l,160+664*(n+1));d.setUint32(36,L.crc32(x),true);this.valid(x);return x;}
  /** As regras de validateSnapshot do client.mjs da especificacao (capitulos 4 e 10). */
  valid(s){const d=dv(s),wide=s.length===6800,u=o=>d.getUint32(o,true),no=(ok,w)=>{if(!ok)throw Error('banco: '+w);};no(u(0)===(wide?0x3253424d:0x3153424d)&&u(4)===(wide?2:1)&&u(8)===s.length,'cabecalho');const mask=u(24),act=u(28);no((wide?[15,255]:[0,15]).includes(mask)&&(!mask||u(32)===1)&&(act===255||act<(mask===255?8:mask===15?4:0)),'estado');const c=Uint8Array.from(s);c.fill(0,36,40);no(L.crc32(c)===u(36),'crc');no(u(16)<=255&&d.getUint16(64,true)===u(16)&&u(20)<=3&&u(32)<=1&&s.slice(40,64).every(x=>!x),'contexto');for(let i=160;i<s.length;i+=664)no(u(i+660)<2048,'ON');}
  svc(q,L_){const wide=q.service===7,k=q.op,p=q.payload,b=this.bank,len=wide?6800:4144;if(wide&&!this.o.eight)return;const now=()=>{const x=this.snapOf(wide),d=dv(x);d.setUint32(12,0,true);d.setUint32(36,0,true);d.setUint32(28,0,true);return L.crc32(x);};
    if(wide&&k===7){const x=nul(20);[0x3253424D,6800,380,5,8].forEach((y,i)=>dv(x).setUint32(4*i,y,true));return L_({payload:x});}
    if(k===0){if(!wide&&b&&b.st.length===8)return L_({status:8});if(wide&&!b)return L_({status:1});if(this.o.busy&&this.o.busy-->0)return L_({status:1});this.snap=this.snapOf(wide);this.snapS=now();return L_({r:dv(this.snap).getUint32(36,true),a:len,b:77});}
    if(k===1){if(!this.snap||this.snap.length!==len||q.b!==77||q.r!==dv(this.snap).getUint32(36,true))return L_({status:3});return L_({r:q.r,a:q.a,b:77,payload:this.snap.slice(q.a,q.a+Math.min(this.chunk,1024))});}
    if(k===2){if(!this.snap||this.snap.length!==len||q.r!==dv(this.snap).getUint32(36,true)||this.snapS!==now()||q.a!==len)return L_({status:3});this.tx={wide,r:q.r,at:0,d:nul(len)};return L_({r:wide?q.r:0,a:len,b:991});}
    const t=this.tx;if(k===3){if(!t||t.wide!==wide||q.b!==991||q.a!==t.at||q.r!==t.r)return L_({status:3});t.d.set(p,t.at);t.at+=p.length;return L_({r:q.r,a:t.at,b:991});}
    if(k===6){this.tx=null;return L_();}
    if(k===5&&!wide){if(!b)return L_({status:6});if(q.r!==dv(this.snap).getUint32(36,true))return L_({status:3});this.play(b.base);b.act=-1;return L_();}
    if(k===4){this.tx=null;if(!t||t.at!==len||q.b!==991||q.r!==t.r)return L_({status:3});const x=t.d;try{this.valid(x);}catch(e){this.bad.push('banco '+e.message);return L_({status:2});}const c=this.snapOf(wide),n=wide?8:4,eq=(a,z)=>{for(let i=a;i<z;i++)if(x[i]!==c[i])return false;return true;};if(!eq(66,160)||!eq(16,20))return L_({status:4});if(!eq(160+664*(n+1),len))return L_({status:5});if(wide&&!eq(5472,6800)){this.bad.push('mudou a BASE em 7/4');return L_({status:4});}
      const d=dv(x),pres=d.getUint32(24,true),act=d.getUint32(28,true);if(!pres){this.bank=null;return L_();}const nb={st:[...Array(pres===255?8:4)].map((_,i)=>x.slice(160+664*i,824+664*i)),base:x.slice(160+664*n,824+664*n),act:act===255?-1:act};if(this.size(nb)>380&&!this.o.noLimit)return L_({status:7});this.bank=nb;this.scMode=d.getUint32(20,true);this.puts=(this.puts||0)+1;return L_();}
    throw Error('cenas '+q.service+'/'+k);}
  size(b){return require('../../common/engine/cenas.js').size(this.masks(),b.base,b.st.slice(0,4));}
  quick(v,d){const no=w=>{throw Error('cena rapida '+w);};if(v[0]!==10||v[2]||v[3])no('formato');if(this.ids(this.live)[10]!==d.getUint32(4,true))no('id');if(v[10]!==0x43||v[11]!==0x53||v[9]!==this.cur)no('slot');const c=v[8],b=this.bank;if(c===1)this.scMode=0;else if(c===2)this.scMode=3;else if(c>=3&&c<=6){if(!b)no('sem banco');this.play(b.st[c-3]);b.act=c-3;}else if(c)no('comando '+c);const o=Uint8Array.from(v);o[8]=this.scMode!==3?4:b&&b.act>=0?b.act:5;return this.echo(tlv(5,o));}
  /** Pisar na chave da cena i. */
  foot(i){const b=this.bank;if(!b)return;const off=b.act===i;this.play(off?b.base:b.st[i]);b.act=off?-1:i;if(!this.o.silent)for(let m=0;m<11;m++){const k=this.at(this.live,20,v=>v[0]===m);this.reply(tlv(21,[m,k[1],0,0]));}}
  sfuMsg(v,d){const two=!!this.o.eight,n=two?22:16,len=two?48:40;if(d.getUint32(4,true)!==(two?0x32554653:0x31554653)||v[12]!==(two?2:1))return;const op=d.getUint16(2,true);let st=0;if(op===1){if(d.getUint32(16,true)!==L.crc32(Uint8Array.from(this.sfu)))st=3;else this.sfu[v[13]]=v[14];}const o=nul(len);o.set(v.subarray(0,13));o[13]=st;o[14]=n;o[15]=two?63:31;dv(o).setUint32(16,L.crc32(Uint8Array.from(this.sfu)),true);o.set(this.sfu,20);let s=9+16+len;for(const x of o)s+=x;o[len-1]=(256-(s&255))&255;this.reply(tlv(0x1009,o));}
  setSlot(b,s){dv(b).setUint16(4,s,true);dv(b).setUint16(0x60-8+8,s,true);}
  st(t){return this.state.filter(r=>r.type===t);}
  syncSlot(){const h=this.st(0x1007)[0].value;dv(h).setUint16(4,this.cur,true);}
  // ---- corpo
  own(b,m){for(const r of L.records(b))if(r.type===20&&r.value[0]===m)return r.value;}
  offs(b){const o=[];let i=0;while(i<b.length){const t=b[i]|b[i+1]<<8,n=b[i+2]|b[i+3]<<8;o.push([t,i+4,n]);i+=4+n;}return o;}
  at(b,t,pred=()=>true){for(const [ty,o,n] of this.offs(b))if(ty===t&&pred(b.subarray(o,o+n)))return b.subarray(o,o+n);return null;}
  ids(b){return [...Array(11).keys()].map(m=>dv(this.at(b,20,v=>v[0]===m)).getUint32(4,true));}
  who(m,id){try{const r=this.res(m,id),fv=this.fxm&&this.fxm.size&&!r.none?require('../../common/engine/instala.js').VAGAS.find(v=>v.f===r.family&&v.i===r.ordinal):null,fx=fv&&this.fxm.get(fv.k);if(fx)return {f:r.family,i:r.ordinal,none:false,p:fx.kn.map((x,i)=>({index:i,default:x.valor}))};return {f:r.family,i:r.ordinal,none:r.none,p:r.parameters};}catch(e){return null;}}
  send(cmd,bytes){for(const f of L.frames(cmd,bytes))for(const s of [...this.sinks])s(f);}
  reply(bytes){this.send(0x12,bytes);}
  recv(f){this.log.push(f);let ms;try{ms=this.rx.feed(f);}catch(e){this.bad.push('quadro '+e.message);return;}for(const m of ms)try{this.msg(m);}catch(e){this.bad.push(e.message+' '+Buffer.from(m.bytes.slice(0,24)).toString('hex'));}}
  msg({cmd,bytes,rows}){const no=w=>{throw Error(w);},r=rows[0],last=rows[rows.length-1],v=last.value,d=dv(v);
    if(cmd===0x11){
      if(rows.length===2&&r.type===0&&last.type===1){if(r.value[0]===0){if(d.getUint32(0,true)!==0xFFFF)no('ativo');return this.reply(cat(tlv(0,[0,0,0,0]),this.live));}const s=d.getUint16(0,true);if(s>255||d.getUint16(2,true)!==s||dv(r.value).getUint16(2,true)!==s)no('salvo');return this.reply(cat(tlv(0,[1,0,s,0]),this.slots[s]));}
      if(rows.length!==1)no('leitura');if(r.type===0x1006){if(v.length)no('estado');return this.reply(cat(...this.state.map(x=>tlv(x.type,x.value))));}
      if(r.type===0x1003&&v.length===4){if(!(this.flags>>>28&1))no('carga pedida a um firmware sem protecao');if(v[0]!==3||v[1]||v[2]||v[3])no('carga');this.cargas=(this.cargas||0)+1;const c=this.carga||{},o=new Uint8Array(64),w=new DataView(o.buffer);w.setUint32(0,0x0B000003,true);w.setUint32(4,c.pausa||0,true);w.setUint32(8,c.ultimo||300000,true);w.setUint32(12,c.pico||300000,true);w.setUint32(16,870748,true);for(let k=0;k<11;k++)w.setUint32(20+4*k,(c.custo||[])[k]||0,true);return this.reply(tlv(0x1003,[...o]));}
      if(r.type===0x1003){if(!(this.flags>>>26&1))no('mensagem que este firmware nao conhece');if(v.length!==16||v[0]!==5||v[1]>3)no('painel');if(v[1]===3){this.medido=(this.medido||0)+1;if(!(this.flags>>>27&1))return this.reply(tlv(0x1003,[5,3,v[2],5,...Array(12).fill(0)]));const p=new Uint8Array(new Float32Array(this.pico||[0,0,0]).buffer);return this.reply(tlv(0x1003,[5,3,v[2],0,...p]));}this.luz=this.luz||[0,0,0,0,0,0,0,0];const ruim=v[1]===1&&[...v.slice(4,12)].some(c=>c>8);if(v[1]===1&&!ruim)this.luz=[...v.slice(4,12)];if(v[1]===2)this.palco=v[12];return this.reply(tlv(0x1003,[5,v[1],v[2],ruim?5:0,...this.luz,this.palco||0,0,0,0]));}
      if(r.type===0x1009&&v.length===32&&d.getUint16(0,true)===0x5346){if(this.stock)return;return this.sfuMsg(v,d);}
      if(r.type===0x1009&&v.length>=32&&d.getUint16(0,true)===0x584D){if(this.stock)return;return this.mx(L.decodeMX(r,1024));}
      if(r.type===0x1009||r.type===0x1012){if(v.length!==24||d.getUint16(2,true)!==1)no('catalogo');const s=d.getUint16(0,true),A=r.type===0x1009?this.ir:this.clo;if(s>=A.length)no('slot');const o=nul(24),x=A[s];dv(o).setUint16(0,s,true);dv(o).setUint16(2,x?0:1,true);if(x)for(let i=0;i<x.name.length;i++)o[8+i]=x.name.charCodeAt(i);return this.reply(tlv(r.type,o));}
      no('leitura desconhecida '+r.type.toString(16));}
    if(rows.length>2||(r.type===0&&r.value[0]===1))return this.replace(rows,bytes);
    if(r.type===0){if(rows.length!==2||r.value.some(x=>x)||r.value.length!==4)no('contexto');return this.edit(last.type,v,d);}
    if(rows.length!==1)no('varios');return this.cmd(r.type,v,d);}
  edit(t,v,d){const no=w=>{throw Error('edicao '+t+' '+w);},b=this.live,z=(a,c)=>{for(let i=a;i<c;i++)if(v[i])no('reservado');};
    if(t===22){if(v.length!==8||v[0]>10)no('tam');z(1,4);const id=d.getUint32(4,true),blk=this.at(b,20,x=>x[0]===v[0]),old=dv(blk).getUint32(4,true),w=this.who(v[0],id);if(!w)no('id');if(this.stock&&(id>>>24)>=0xE5)return;if(this.o.quirk){const o=this.who(v[0],old);if(o&&o.f!==w.f&&o.i===w.i)return;}
      if(this.o.full&&w.f===9&&!w.none){const n=this.ids(b).filter((x,m)=>m!==v[0]&&(q=>q&&q.f===9&&!q.none)(this.who(m,x))).length;if(n>=this.o.full)return;}
      this.model(b,v[0],id,w);if(this.bank&&this.o.modelDrop)this.bank=null;return this.echo(tlv(22,v));}
    if(t===21){if(v.length!==4||v[0]>10||v[1]>1)no('tam');z(2,4);this.at(b,20,x=>x[0]===v[0])[1]=v[1];return this.echo(tlv(21,v));}
    if(t===5&&v.length===12&&v[1]===15&&!this.stock)return this.quick(v,d);
    if(t===5){if(v.length!==12||v[0]>10||v[1]>14)no('tam');z(2,4);const blk=this.at(b,20,x=>x[0]===v[0]);if(dv(blk).getUint32(4,true)!==d.getUint32(4,true))no('id velho');if(v[0]===10&&v[1]>=13)no('palavra de rota');const x=d.getFloat32(8,true);if(!Number.isFinite(x))no('nan');dv(blk).setFloat32(8+4*v[1],x,true);return this.echo(tlv(5,v));}
    if(t===6){const h=this.at(b,2),q=dv(h),s=d.getUint16(0,true),x=d.getUint16(2,true);if(v.length!==4)no('tam');if(s===0)q.setUint16(4,x,true);else if(s===1)q.setUint16(2,x,true);else if(s===2)q.setUint16(8,x,true);else if(s===3)q.setUint16(10,x,true);else if(s===4)q.setUint16(12,x,true);else if(s===5){if(h[14]&0x80)no('modo com A/B');h[14]=x;}else if(s===6)h[7]=x&255;else no('seletor');return;}
    const T={7:[16,16],9:[32,16],11:[48,40]}[t];if(T){if(v.length!==4+T[1]||d.getUint16(0,true)!==this.cur)no('texto');z(2,4);this.at(b,2).set(v.subarray(4),T[0]);return;}
    if(t===13){if(v.length!==4||v[3])no('tam');const e=this.at(b,12,x=>x[0]===v[0]);if(!e)no('exp');e[1]=v[1];e[2]=v[2];e[3]=0;if(v[1]===255)e.fill(0,4,12);return;}
    if(t===14){if(v.length!==8||v[0]>1)no('tam');z(2,4);const e=this.at(b,12,x=>x[0]===v[1]);if(!e||e[1]===255)no('exp solto');dv(e).setFloat32(v[0]?4:8,d.getFloat32(4,true),true);return;}
    if(t===8){if(v.length!==16)no('tam');const e=this.at(b,8);const p=[...v.subarray(4,15)].sort((a,c)=>a-c);if(p.some((x,i)=>x!==i))no('ordem');if(d.getUint16(0,true)!==this.cur)no('slot');const ab=this.at(b,2)[14]&0x80;const a=[e[2],e[3]];e.set(v);if(ab){e[2]=a[0];e[3]=a[1];}return this.echo(tlv(8,e));}
    if(t===15||t===16){const e=this.at(b,t,x=>x[0]===v[0]);if(!e||e.length!==v.length)no('tam');e.set(v);return;}no('tipo');}
  echo(x){if(!this.o.silent)this.reply(cat(tlv(0,nul(4)),x));}
  model(b,m,id,w){const blk=this.at(b,20,x=>x[0]===m),q=dv(blk),keep=[13,14].map(i=>q.getUint32(8+4*i,true));q.setUint32(4,id,true);const mark=keep[0]>>>16;for(let i=0;i<15;i++)q.setUint32(8+4*i,0,true);
    if(!w.none)for(const p of w.p){const at=p.index;if(at===undefined)throw Error('parametro sem indice');q.setFloat32(8+4*at,p.default===undefined?0:p.default,true);}if(!w.none&&w.f===11)q.setUint32(28,0x45514E31,true);
    if(m===10){q.setUint32(60,keep[0],true);q.setUint32(64,keep[1],true);}else if((m===0&&mark===0x504E)||(m===1&&(mark===0x5847||mark===0x5846)))q.setUint32(60,keep[0],true);
    for(const [t,o] of this.offs(b)){if(t===12&&b[o+1]===m){b[o+1]=255;b.fill(0,o+2,o+12);}if(t===16&&b[o+1]===m){b[o+1]=255;b[o+2]=0;}}}
  select(s){this.cur=s;this.live=Uint8Array.from(this.slots[s]);const bk=this.banks[s];this.bank=bk?{st:bk.st.map(x=>x.slice()),base:bk.base.slice(),act:-1}:null;this.syncSlot();if(!this.o.silent)this.reply(tlv(0x1008,[0,0,s&255,s>>8]));}
  cmd(t,v,d){const no=w=>{throw Error('comando '+t.toString(16)+' '+w);};
    if(t===0x1008){if(v.length!==4)no('tam');const s=d.getUint16(0,true),x=d.getInt16(2,true);if(s===0){if(x<0||x>255)no('slot');return this.select(x);}if(s===23){this.ir[x]=null;return;}if(s===41){this.clo[x]=null;return;}
      const g=JSON.parse(fs.readFileSync(S+'/settings.json')).globals.find(y=>y.selector===s);if(!g||x<g.min||x>g.max)no('seletor '+s);const h=dv(this.st(0x1007)[0].value);if(s===12||s===40)h.setUint8(g.offset,x);else h.setInt16(g.offset,x,true);return;}
    if(t===0x1005){if(v.length!==8||v[2]||v[3])no('tam');dv(this.st(0x1004)[0].value).setFloat32(4*d.getUint16(0,true),d.getFloat32(4,true),true);return;}
    if(t===0x100F){if(v.length!==4||v[0]>2||v[1]||v[2]>19||v[3]>26)no('faixa');this.st(0x100E)[v[0]].value[20+v[2]]=v[3];return;}
    if(t===0x1001){const s=d.getUint16(0,true);dv(this.st(0x1002)[0].value).setUint16([0,4,2][s],d.getUint16(2,true),true);return;}
    if(t===0x1011){this.st(0x1000)[0].value[0]=v[2];return;}
    if(t===0x2003){if(v.length!==20||d.getUint16(0,true)!==this.cur||v[2]||v[3])no('slot nao ativo');this.at(this.live,2).set(v.subarray(4),16);this.slots[this.cur]=Uint8Array.from(this.live);{const b=this.bank;if(b){if(b.act>=0)this.bad.push('STORE dentro da cena '+b.act);if(b.st.length===8)b.base=this.stOf();if(this.size(b)>380){this.bad.push('banco grande demais no STORE');this.bank=null;}}const c=this.bank;if(c)this.banks[this.cur]={st:c.st.map(x=>x.slice()),base:c.base.slice()};else delete this.banks[this.cur];}this.stores=(this.stores||0)+1;return;}
    if(t===0x100C||t===0x1015){const A=t===0x100C?this.ir:this.clo,s=d.getUint16(0,true);if(v.length!==20||!A[s])no('vazio');A[s].name=this.nm(v,4);return;}
    if(t===0x100A||t===0x1013){const A=t===0x100A?this.ir:this.clo,n=t===0x100A?4096:8192,s=d.getUint16(0,true);if(v.length!==24+n||s>=A.length)no('tam');const data=v.slice(24);if(d.getUint32(4,true)!==data.reduce((a,c)=>a+c,0)>>>0)no('soma');if(t===0x1013)this.vtsi(data);A[s]={name:this.nm(v,8),data};if(t===0x1013)this.reply(tlv(0x1014,[s,0,1,0,0,0,0,0]));return;}
    no('desconhecido');}
  nm(v,o){let s='';for(let i=o;i<o+16&&v[i];i++)s+=String.fromCharCode(v[i]);return s;}
  vtsi(b){const d=dv(b),e=(o,x)=>{if(d.getUint32(o,true)!==x)throw Error('CLO campo '+o.toString(16));};if(Buffer.from(b.slice(0,4)).toString()!=='VTSI')throw Error('CLO sem VTSI');e(4,0x1288);e(0x14,0x1200);e(0x78,0);e(0x7C,0x80);e(0x80,0x80);e(0x84,0x400);let c=0xFFFF;for(let i=12;i<0x1288;i++){c^=b[i];for(let k=0;k<8;k++)c=c&1?(c>>1)^0xA001:c>>1;}if(d.getUint16(8,false)!==c)throw Error('CLO crc');for(let i=0x1288;i<8192;i++)if(b[i])throw Error('CLO sobra');}
  replace(rows){const no=w=>{throw Error('troca '+w);},s=rows[0].value[2];if(rows[0].type!==0||rows[0].value[0]!==1||rows[1].type!==1||dv(rows[1].value).getUint16(0,true)!==s||dv(rows[1].value).getUint16(2,true)!==s)no('contexto');const body=cat(...rows.slice(2).map(r=>tlv(r.type,r.value)));if(body.length!==1168)no('tam');
    const n={};for(const r of rows.slice(2))n[r.type]=(n[r.type]||0)+1;if(JSON.stringify(n)!=='{"2":1,"8":1,"12":9,"15":8,"16":3,"20":11}')no('tipos '+JSON.stringify(n));if(dv(this.at(body,2)).getUint16(0,true)!==s||dv(this.at(body,8)).getUint16(0,true)!==s)no('indice');if(s===this.cur)no('slot aberto');const md=this.at(body,2)[14];if(md>=0x90)no('modo');
    this.ids(body).forEach((id,m)=>{const w=this.who(m,id);if(!w||(this.stock&&(id>>>24)>=0xE5))no('modelo');});this.slots[s]=body;delete this.banks[s];this.replaces=(this.replaces||0)+1;}
  // ---- MXE1
  mx(q){const L_=(o={})=>this.reply(L.encodeMX(Object.assign({service:q.service,op:q.op,nonce:q.nonce},o),1024)),k=q.service+'/'+q.op,p=q.payload,P=p.length?dv(p):null,b=this.live,h=this.at(b,2),r8=this.at(b,8),o10=dv(this.at(b,20,x=>x[0]===10)),o0=dv(this.at(b,20,x=>x[0]===0)),u=(...a)=>{const x=nul(4*a.length);a.forEach((y,i)=>dv(x).setUint32(4*i,y>>>0,true));return x;};
    const chain=()=>{const on=!!(h[14]&0x80),w=o10.getUint32(60,true),x=nul(32),d=dv(x);d.setUint32(0,on?1:0,true);d.setUint32(4,on?r8[2]:0,true);d.setUint32(8,on?h[14]&15:0,true);d.setUint32(12,on?r8[3]:0,true);d.setFloat32(16,o10.getFloat32(64,true)||0,true);d.setInt32(20,on?(w&127)-32:0,true);d.setUint32(24,on?w>>>7&1:0,true);d.setUint32(28,L.crc32(x.subarray(0,28)),true);return x;};
    const pan=()=>{const w=o0.getUint32(60,true),ok=w>>>16===0x504E;return Uint8Array.from([this.cur,(ok?(w&255)-100:0)&255,(ok?(w>>>8&255)-100:0)&255,0]);};
    if(k==='0/0')return L_({payload:u(1,this.flags,32,8,4144,this.chunk,12,0x3149584D)});
    if(k==='1/0'){const x=chain();return L_({r:dv(x).getUint32(28,true),payload:x});}
    if(k==='1/1'){if(p.length!==32||P.getUint32(28,true)!==L.crc32(p.subarray(0,28)))return L_({status:2});const c=chain();if(dv(c).getUint32(28,true)!==q.r)return L_({status:3});const [on,s,m,e]=[0,4,8,12].map(o=>P.getUint32(o,true));if(on&&!(s<=m&&m<=e&&e<=11))return L_({status:2});if(on){if(!(h[14]&0x80))this.nat=[h[14],r8[2],r8[3]];h[14]=0x80|m;r8[2]=s;r8[3]=e;o10.setUint32(60,(0x43400000|e<<16|m<<12|s<<8|P.getUint32(24,true)<<7|P.getInt32(20,true)+32)>>>0,true);o10.setFloat32(64,P.getFloat32(16,true),true);}else if(h[14]&0x80){const n=this.nat||[0,11,11];h[14]=n[0];r8[2]=n[1];r8[3]=n[2];}this.abSets=(this.abSets||0)+1;return L_({r:P.getUint32(28,true),payload:p});}
    if(k==='1/2')return L_({payload:pan()});
    if(k==='1/3'){if(p[0]!==this.cur)return L_({status:3});const y=pan();y[1+p[1]]=p[2];o0.setUint32(60,(0x504E0000|((y[2]<<24>>24)+100)<<8|((y[1]<<24>>24)+100))>>>0,true);return L_({payload:pan()});}
    if(q.service===2||q.service===7)return this.svc(q,L_);
    if(k==='3/0'){const x=nul(48),n=this.nam[q.a],oc=n.some(y=>y);dv(x).setUint32(0,q.a,true);dv(x).setUint32(4,oc?1:0,true);x.set(n.subarray(8,16),8);x.set(n.subarray(16,48),16);return L_({payload:x});}
    if(k==='3/1'){const c=CAT.algorithms.filter(x=>x.family===5).sort((a,c)=>a.ordinal-c.ordinal);const ids=CAT.cabOrdinalMap.map(i=>c[i].nativeCode);return L_({a:ids.length,payload:u(...ids)});}
    if(k==='4/0'){const W=[...Array(11).keys()].map(m=>this.who(m,P.getUint32(4*m,true)));if(W.some(w=>!w)||W.filter(w=>w.f===11&&!w.none).length>1||(this.o.full&&W.filter(w=>w.f===9&&!w.none).length>this.o.full))return L_({status:8});return L_();}
    const n=this.nam[q.a],used=()=>this.ids(b).some((id,m)=>(w=>w&&w.f===11&&w.i===q.a&&!w.none)(this.who(m,id)));
    if(k==='5/0')return L_({r:L.crc32(n),a:7552,b:used()?1:0,payload:n.slice(0,64)});
    if(k==='5/5'){if(q.r!==L.crc32(n))return L_({status:3});return L_({r:q.r,a:q.a,b:q.b,payload:n.slice(q.b,Math.min(7552,q.b+this.chunk))});}
    if(k==='5/1'){if(q.r!==L.crc32(n)||q.b!==7552)return L_({status:3});if(used())return L_({status:4});this.nt={slot:q.a,r:q.r,at:0,d:nul(7552)};return L_({r:q.r,a:7552,b:4242});}
    if(k==='5/2'){const t=this.nt;if(!t||q.b!==4242||q.a!==t.at||q.r!==t.r)return L_({status:3});t.d.set(p,t.at);t.at+=p.length;if(this.o.namFail&&t.at>3000){this.nt=null;return L_({status:4});}return L_({r:q.r,a:t.at,b:4242});}
    if(k==='5/3'){const t=this.nt;if(!t||t.at!==7552||q.a!==t.slot)return L_({status:3});this.nam[t.slot]=t.d;this.nt=null;this.bankCommits++;if(this.o.namMute)return;return L_({r:L.crc32(t.d),a:7552,b:t.slot,payload:t.d.slice(0,64)});}
    if(k==='5/4'){this.nt=null;this.aborts=(this.aborts||0)+1;return L_();}
    if(q.service===6)return this.fxs(q,L_,u);
    throw Error('MXE1 '+k);}
  // ---- servico 6, escrito a partir da leitura do receptor do firmware (as respostas foram conferidas com ele emulado)
  fxs(q,L_,u){if(this.o.nofx)return;const T=require('../../common/engine/instala.js').VAGAS,k=q.op,p=q.payload,s=this.fxst,F=this.fxm=this.fxm||new Map(),D=x=>dv(x);if(q.r===undefined)throw Error('6');
    if(k===9){if(q.r||q.a||q.b||p.length)return L_({status:5});return L_({a:0x52333238,b:124});}
    if(k===0)return L_({a:57344,payload:nul(32)});
    if(k===8){const o=nul(96),d=D(o),nm=(t)=>{for(let i=0;i<t.length&&i<31;i++)o[0x40+i]=t.charCodeAt(i);};d.setUint32(0,0x31435846,true);if(q.a===0){d.setUint32(4,1,true);d.setUint32(16,124,true);for(const [c] of F)o[0x28+(c-1>>3)]|=1<<(c-1&7);return L_({payload:o});}
      const f=F.get(q.a);d.setUint32(4,1,true);d.setUint32(12,q.a,true);if(!f)return L_({payload:o});d.setUint32(8,1,true);d.setUint32(0x20,f.kn.length,true);if(q.b===0)nm(f.nome);else{const x=f.kn[q.b-1];if(!x)return L_({status:5});nm(x.nome);[x.min,x.max,x.passo,x.valor].forEach((y,i)=>d.setFloat32(0x2c+4*i,y,true));}return L_({payload:o});}
    if(k===5){this.fxst=null;return L_();}
    if(k===1){if(q.a<0x438||q.a>57344||p.length||q.b)return L_({status:5});this.fxst={r:q.r,d:nul(q.a),at:0,tok:777,ok:0};return L_({r:q.r,a:q.a,b:777});}
    if(!s)return L_({status:2});
    if(k===2){if(q.r!==s.r||q.b!==s.tok||q.a!==s.at||!p.length||p.length>1024||q.a+p.length>s.d.length)return L_({status:2});s.d.set(p,q.a);s.at+=p.length;if(this.o.fxCai&&s.at>2000)return;return L_({r:q.r,a:s.at,b:s.tok});}
    if(k===3){if(q.r!==s.r||q.b!==s.tok||s.at!==s.d.length||q.a)return L_({status:2});if(L.crc32(s.d)!==q.r)return L_({status:5});s.ok=1;return L_({r:q.r,a:s.d.length});}
    if(k===6){if(!s.ok||q.r!==s.r||q.b||!T[q.a-1])return L_({status:5});const v=T[q.a-1],e=require('../../common/engine/efeito.js').ler(s.d);if(this.ids(this.live).some((id,m)=>(w=>w&&!w.none&&w.f===v.f&&w.i===v.i)(this.who(m,id))))return L_({status:4});if(e.ocupa>v.cabe)return L_({status:5});F.set(q.a,{nome:e.nome,kn:e.knobs,d:s.d});this.fxst=null;this.fxn=(this.fxn||0)+1;if(this.o.fxMudo)return;return L_({r:q.r,a:s.d.length,b:9});}
    throw Error('MXE1 6/'+k);}
  access(name='GP-200'){const self=this,mk=(id,x)=>Object.assign({id,name,state:'connected',connection:'open',open:async()=>{},close:async()=>{}},x),inp=mk('i',{onmidimessage:null}),out=mk('o',{send(b){setImmediate(()=>self.recv(Uint8Array.from(b)));}});this.sinks.add(f=>setImmediate(()=>{if(inp.onmidimessage)inp.onmidimessage({data:f});}));return {inputs:new Map([['i',inp]]),outputs:new Map([['o',out]]),onstatechange:null};}
}
module.exports={Sim,load,MSG,CAT,S,hex,dv};
