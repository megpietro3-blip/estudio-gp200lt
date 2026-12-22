const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const C=require('../src/core.js'),U=require('../src/engine/gp200usb.js');const {Mock,P}=require('./mock.js');
const cat=new C.Catalog(JSON.parse(fs.readFileSync(R+'/src/catalog.json')));
async function mk(o){const m=new Mock(o||{});const l=new U.MidiLink({chunkDelay:0});l.attach(m.access());l.select(l.findGp200());await l.open();const ped=new C.Pedal(cat,{gap:1,selMs:5,extMs:20,confirmMs:300,recMs:200});await ped.attach(l);await ped.load();return {m,l,ped};}
module.exports={C,U,cat,mk,R,P};
