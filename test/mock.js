// Pedaleira falsa: quadros MIDI <-> firmware real emulado (plib.js). Nunca abre MIDI de verdade.
process.chdir(__dirname+'/emu');
const P=require('./emu/plib.js'),T4=(()=>{try{return require('./emu/u4.js');}catch(e){return null;}})();
const {ST}=P;const ID=[0x21,0x25,0x7e,0x47,0x50,0x2d,0x32];
class Mock{
  constructor(o={}){ this.o=o.dev?o.dev():P.dev(o.img||process.env.GPIMG||"fw.bin");if(!o.dev)P.mount(this.o);const {e,v}=this.o;
    if(o.nams&&!o.dev){ T4.recs.slice(0,o.nams).forEach((q,i)=>e.flash.set(q,0x458000+i*0x2000));v.W32(0x8021B770,0);e.call(0x8018D000);} e.call(0xa2c0,[o.pc||0]);
    this.name='GP-200LT MIDI (emulada)';this.connected=true;this.sinks=new Set();this.rx=null;this.log=[];this.errs=[];this.badIn=[];this.lat=o.lat||0;this.dropConf=0;this.dropAck=0;this.dieAfter=-1;this.nTx=0;this.onframe=null; }
  enc(cmd,p){const fr=[];for(let off=0;off<p.length;off+=183){const c=Math.min(183,p.length-off),f=[0xf0,...ID,cmd,p.length&127,p.length>>7,off&127,off>>7];for(let i=0;i<c;i++)f.push(p[off+i]>>4,p[off+i]&15);f.push(0xf7);fr.push(Uint8Array.from(f));}return fr;}
  emit(p,cmd=0x12){const t=p.length>1?p[0]|p[1]<<8:0;if(t===0x16&&this.dropConf>0){this.dropConf--;return;}if(t===0x2010&&this.dropAck>0){this.dropAck--;return;}
    for(const f of this.enc(cmd,p)){const go=()=>{if(this.connected)for(const s of [...this.sinks])s(f);};this.lat?setTimeout(go,this.lat):queueMicrotask(go);}}
  msg(cmd,m){return P.msg(this.o,cmd,m);}
  // vigia: coisas que o app nunca pode mandar
  audit(m){let p=0;while(p+4<=m.length){const t=m.readUInt16LE(p),n=m.readUInt16LE(p+2);if(t===0x16&&m[p+4]>10)this.badIn.push('swap pos '+m[p+4]);
      if(t===5){const k=m[p+4],s=m[p+5],x=m.readFloatLE(p+12);if(k>10||s>14||!Number.isFinite(x))this.badIn.push('param '+[k,s,x]);else{const a=P.st(this.o,k),f=P_FAM[a.map];const md=f&&f.models[a.idx];if(!md)this.badIn.push('param em Vazio bloco '+k);else{const q=md.params.find(z=>z.slot===s);if(!q)this.badIn.push('param inexistente '+[k,s,a.map,a.idx]);else if(!div(this,k,a,s,x)&&(x<q.min-1e-3||x>q.max+1e-3))this.badIn.push('param fora da faixa '+[k,s,x]);}}}
      p+=4+n;}}
  recv(f){f=Uint8Array.from(f);this.nTx++;if(this.dieAfter>=0&&this.nTx>this.dieAfter){this.unplug();return;}if(this.onframe)this.onframe(f);
    if(f[0]===0xB0||f[0]===0xC0){if(f[0]===0xC0)this.o.e.call(0xa2c0,[f[1]]);return;}
    if(f[0]!==0xF0||ID.some((b,i)=>f[i+1]!==b)){this.badIn.push('quadro estranho '+Buffer.from(f).toString('hex').slice(0,40));return;}
    const cmd=f[8],n=f[9]|f[10]<<7,off=f[11]|f[12]<<7,c=(f.length-14)>>1;if(off===0)this.rx=Buffer.alloc(n);if(!this.rx)return;for(let i=0;i<c&&off+i<n;i++)this.rx[off+i]=f[13+2*i]<<4|f[14+2*i];if(off+c<n)return;
    const m=this.rx;this.rx=null;if(cmd===0x12)this.audit(m);this.log.push([cmd,m]);if(this.log.length>3000)this.log.shift();let r=[];try{r=this.msg(cmd,m);}catch(e){this.errs.push(e.message+' '+cmd+' '+m.toString('hex').slice(0,60));}
    for(const x of r)this.emit(Buffer.from(x));}
  // o usuario mexe na propria pedaleira (o firmware manda a mesma mensagem ao computador)
  panel(...tlvs){const b=P.cat([0,0,4,0,0,0,0,0],...tlvs);for(const x of this.msg(0x12,b))this.emit(Buffer.from(x));}
  panelSwap(k,id){for(const x of this.msg(0x12,P.effMsg(k,id)))this.emit(Buffer.from(x));}
  loadPreset(pc){this.o.e.call(0xa2c0,[pc]);this.emit(Buffer.from([0x08,0x10,4,0,0,0,pc,0]));}
  cur(){return this.o.v.L16(ST+0xc);}
  edit(){return Buffer.from(this.msg(0x11,P.readMsg(this.cur(),true))[0]);}
  stored(pc){return Buffer.from(this.msg(0x11,P.readMsg(pc,false))[0]);}
  state(k){return P.st(this.o,k);}
  unplug(){this.connected=false;if(this.acc&&this.acc.onstatechange)this.acc.onstatechange({});}
  replug(){this.connected=true;this.dieAfter=-1;this.rx=null;if(this.acc&&this.acc.onstatechange)this.acc.onstatechange({});}
  access(){const m=this,mk=(id,extra)=>Object.assign({id,name:m.name,get state(){return m.connected?'connected':'disconnected';},async open(){},async close(){}},extra);
    const inp=mk('in',{onmidimessage:null});m.sinks.add(f=>inp.onmidimessage&&inp.onmidimessage({data:f}));const out=mk('out',{send(b){if(!m.connected)throw Error('InvalidState');m.recv(b);}});
    m.acc={inputs:new Map([['in',inp]]),outputs:new Map([['out',out]]),onstatechange:null};return m.acc;}
  save(){if(this.o.e.dirty){this.o.e.save();this.o.e.dirty=0;}}
}
// com o Sync ligado, Rate/Time e uma divisao 0..10
const CAT=JSON.parse(require('fs').readFileSync(__dirname+'/../src/catalog.json'));const div=(m,k,a,s,x)=>{const q=CAT[a.map].models[a.idx].p.find(z=>z.s===s);if(!q||q.sy===undefined||!Number.isInteger(x)||x<0||x>10)return false;return m.edit().readFloatLE(0x78+72*k+12+4*q.sy)>=.5;};
const P_FAM=JSON.parse(require('fs').readFileSync(__dirname+'/emu/fam.json'));
module.exports={Mock,P,P_FAM};
