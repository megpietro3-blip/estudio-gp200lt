// Escolha das portas MIDI com os nomes que o Windows 11 (Windows MIDI Services) pode dar. Sem pedaleira: portas falsas.
'use strict';
const U=require('../src/engine/gp200usb.js');const {MidiLink}=U;
let ok=0,ko=0;const t=(n,c,x)=>{if(c)ok++;else{ko++;console.log('FALHOU',n,x===undefined?'':JSON.stringify(x));}};
const B=MidiLink.baseName;
for(const [a,b] of [['GP-200LT','gp-200lt'],['MIDIOUT2 (GP-200LT)','gp-200lt'],['MIDIIN2 (GP-200LT)','gp-200lt'],['GP-200LT [Out]','gp-200lt'],['GP-200LT [In]','gp-200lt'],['GP-200LT Out 1','gp-200lt'],['GP-200LT In','gp-200lt'],['1- GP-200LT','gp-200lt'],['Focusrite USB MIDI','focusrite usb midi'],['',''],[null,'']]) t('nome base de '+a,B(a)===b,B(a));
const porta=(id,name)=>({id,name,state:'connected',open:async()=>{},close:()=>{}});
const acesso=(outs,ins)=>({outputs:new Map(outs.map(p=>[p.id,p])),inputs:new Map(ins.map(p=>[p.id,p]))});
const par=(outs,ins,esc)=>{const l=new MidiLink({});l.attach(acesso(outs,ins));l.select(esc);return l.inp&&l.inp.id;};
t('Windows 10: mesmo nome',par([porta('o1','GP-200LT')],[porta('i1','GP-200LT')],'o1')==='i1');
t('Windows 11: MIDIOUT2/MIDIIN2',par([porta('o0','Outra'),porta('o1','MIDIOUT2 (GP-200LT)')],[porta('i0','MIDIIN2 (Outra)'),porta('i1','MIDIIN2 (GP-200LT)')],'o1')==='i1');
t('Windows 11: [Out] e [In]',par([porta('o1','GP-200LT [Out]')],[porta('i9','Teclado [In]'),porta('i1','GP-200LT [In]')],'o1')==='i1');
t('nao pega a entrada de outro aparelho',par([porta('o1','Synth [Out]')],[porta('i1','Teclado [In]')],'o1')==null);
const lt=require('../src/core'),gp=require('../gp200/src/core');
const a=acesso([porta('a','GP 200 MIDI Out 2')],[porta('x','GP 200LT MIDI In 2'),porta('y','GP 200 MIDI In 1'),porta('z','GP 200 MIDI In 2')]);
t('par numerado',gp.findPorts(a).inp.id==='z');
t('LT com espaço',lt.findLT(acesso([porta('o','GP 200 LT')],[]))==='o');
try{gp.findPorts(acesso([porta('a','GP-200')],[porta('x','GP200 In 1'),porta('y','GP200 In 2')]));t('ambíguo',false)}catch(e){t('ambíguo',e.code==='noport')}
t('LT ignora comum e porta desconectada',lt.inputLT(porta('o','GP-200LT MIDI Out'),[porta('a','GP-200 MIDI In'),{...porta('b','GP-200LT MIDI In'),state:'disconnected'},porta('c','Valeton GP 200 LT Entrada')]).id==='c');
console.log('conexao:',ok,'ok,',ko,'falhas');if(ko)process.exitCode=1;
