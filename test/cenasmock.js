// GP-200LT emulada com o firmware das cenas e o laco da interface. EMU2 = pasta com flib.js (fora do repositorio). Nunca abre MIDI de verdade.
const path=require('path'),fs=require('fs');const E=process.env.EMU2||path.join(__dirname,'emu2');const {Mock}=require('./mock.js');const F=require(path.join(E,'flib.js'));const BIN=process.env.LTBIN||path.join(E,'m.bin');
// o emulador nao tem o contador de ciclos do processador: aqui 1 instrucao = o.k ciclos
function relogio(p,o){const e=p.e,val=()=>(0xFFFFFF-Math.floor(e.vm.ic()*(o.k||1)))&0xFFFFFF;e.hooks.set(0x19bc8,(E,r)=>{r[0]=val();});e.hooks.set(0x19bd0,(E,r)=>{r[0]=(E.vm.L32(r[0]>>>0)-val())&0xFFFFFF;});if(e.U8[e.off(0x80174C00)]===0x4e)e.hooks.set(0x80174C00,(E,r)=>{r[0]=val();});e.vm.flush();}
class SceneMock extends Mock{
  constructor(o={}){let p;o=Object.assign({},o);super(Object.assign({dev:()=>{p=F.mk(BIN);relogio(p,o);return p;}},o));this.p=p;this.rel=o;p.quiet();/* aquece o emulador: a primeira passada de cada rotina demora segundos, o que a pedaleira nao faz */if(o.quente){const z=p.snap(),f=Buffer.from(p.e.flash),go=(op,a=0)=>{p.send(0x12,F.tlv(0x1003,[2,op,a,0]));p.quiet();};go(1);for(let i=0;i<4;i++)go(3,i);go(2,1);go(4);p.send(0x12,F.tlv(0x2003,F.cat([0,0,0,0],new TextEncoder().encode('X'.padEnd(16)))));p.quiet();p.fs(1);p.quiet();go(4);p.load(1);p.quiet();p.load(0);p.quiet();p.e.flash.set(f);p.back(z);}p.send(0x11,F.tlv(0x1003,[1,0,0,0]));this.sc(0);this.edit();this.stored(0);p.quiet();}
  msg(cmd,m){const p=this.p;p.tick();const r=p.send(cmd,m);if(cmd===0x12)p.tick();return r;}
  edit(){return Buffer.from(this.p.read(0,true));} stored(pc){return Buffer.from(this.p.read(pc,false));}
  sc(op,a=0){const b=this.p.send(0x11,F.tlv(0x1003,[2,op,a,0]))[0].subarray(4);return {tpl:b[3],bank:b[4],pres:b[6],act:b[7],pend:b[8],q:b[9],cache:b[10],d:Uint8Array.from(b.subarray(12))};}
  foot(i){this.p.fs(i);this.p.quiet();}
}
module.exports={SceneMock,F};
