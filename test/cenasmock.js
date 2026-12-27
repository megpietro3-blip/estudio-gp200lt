// GP-200LT emulada com o firmware das cenas e o laco da interface. EMU2 = pasta com flib.js (fora do repositorio). Nunca abre MIDI de verdade.
const path=require('path'),fs=require('fs');const E=process.env.EMU2||path.join(__dirname,'emu2');const {Mock}=require('./mock.js');const F=require(path.join(E,'flib.js'));const BIN=process.env.LTBIN||path.join(E,'m.bin');
class SceneMock extends Mock{
  constructor(o={}){let p;super(Object.assign({dev:()=>{p=F.mk(BIN);return p;}},o));this.p=p;p.quiet();/* aquece o emulador: a primeira passada de cada rotina demora segundos, o que a pedaleira nao faz */if(o.quente){const z=p.snap(),f=Buffer.from(p.e.flash),go=(op,a=0)=>{p.send(0x12,F.tlv(0x1003,[2,op,a,0]));p.quiet();};go(1);for(let i=0;i<4;i++)go(3,i);go(2,1);go(4);p.send(0x12,F.tlv(0x2003,F.cat([0,0,0,0],new TextEncoder().encode('X'.padEnd(16)))));p.quiet();p.fs(1);p.quiet();go(4);p.load(1);p.quiet();p.load(0);p.quiet();p.e.flash.set(f);p.back(z);}p.send(0x11,F.tlv(0x1003,[1,0,0,0]));this.sc(0);this.edit();this.stored(0);p.quiet();}
  msg(cmd,m){const p=this.p;p.tick();const r=p.send(cmd,m);if(cmd===0x12)p.tick();return r;}
  edit(){return Buffer.from(this.p.read(0,true));} stored(pc){return Buffer.from(this.p.read(pc,false));}
  sc(op,a=0){const b=this.p.send(0x11,F.tlv(0x1003,[2,op,a,0]))[0].subarray(4);return {tpl:b[3],bank:b[4],pres:b[6],act:b[7],pend:b[8],q:b[9],cache:b[10],d:Uint8Array.from(b.subarray(12))};}
  foot(i){this.p.fs(i);this.p.quiet();}
}
module.exports={SceneMock,F};
