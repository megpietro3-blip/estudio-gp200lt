// O porteiro recusa tudo o que nao esta na lista (secao 6 do APP_MIDI inteira) e deixa passar o que o programa usa.
const fs=require('fs'),G=require('../src/guard.js'),C=require('../src/core.js'),U=require('../src/engine/gp200usb.js');const cat=new C.Catalog(require('../src/catalog.json'));
let pass=0,fail=0;const ck=(n,c,x)=>{if(c)pass++;else{fail++;if(fail<30)console.log('FALHA',n,x===undefined?'':JSON.stringify(x));}};
const sent=[];const L=new U.MidiLink({chunkDelay:0});L.out={state:'connected',send:b=>sent.push(b)};
let e0;try{L._send([0xF0,0xF7]);}catch(e){e0=e;}ck('sem porteiro nada sai',!!e0&&!sent.length);
const g=L.guard=new G.Guard(cat);
const rec=(t,v)=>({type:t,value:Uint8Array.from(v)}),P0=rec(0,[0,0,0,0]);
const tryMsg=(cmd,recs)=>{const n=sent.length;let err=null;try{for(const f of U.encodeRecords(cmd,recs))L._send(f);}catch(e){err=e;}return {ok:!err,err,out:sent.length-n,frames:U.encodeRecords(cmd,recs).length};};
const no=(n,cmd,...r)=>{const x=tryMsg(cmd,r);ck('recusa '+n,!x.ok&&x.err.code==='guard'&&x.out<x.frames,[x.out,x.frames]);};
const yes=(n,cmd,...r)=>{const x=tryMsg(cmd,r);ck('passa '+n,x.ok,x.err&&x.err.message);};
// --- secao 6
const cmdv=(id,v)=>rec(0x1008,[id&255,id>>8,v&255,v>>8&255]);
for(let v=-2;v<300;v++)for(const c of [0x11,0x12])no('id 27 v'+v,c,cmdv(0x27,v));
for(const id of [0x29,0x17])for(let v=0;v<0x80;v++)for(const c of [0x11,0x12])no('id '+id.toString(16)+' v'+v,c,cmdv(id,v));
for(let id=1;id<0x400;id++)if(!G.SET[id])for(const c of [0x11,0x12])for(const v of [0,1,5])no('id '+id,c,cmdv(id,v));
no('ler id 0',0x11,cmdv(0,0));no('preset 256',0x12,cmdv(0,256));no('preset -1',0x12,cmdv(0,-1));
const READ=new Set([0x1006,0x1007,7,0x1003,0x1008,0x100F,0x1005,0x1009,0x1012]),n0=pass;
for(let t=0;t<0x10000;t++){const hi=t>>12;if(t>0x40&&(t&0xfff)>0x20&&t%97)continue;for(const len of [0,2,4,8,12,16,20,24])for(const c of [0x11,0x12]){const v=new Array(len).fill(0);const x=tryMsg(c,[rec(t,v)]);if(x.ok){const okR=c===0x11&&READ.has(t),okW=c===0x12&&(t===0x15||t===0x1008||t===0x100F);ck('tipo solto 0x'+t.toString(16)+' cmd '+c.toString(16)+' len '+len,okR||okW);}else pass++;const y=tryMsg(c,[P0,rec(t,v)]);if(y.ok)ck('tipo com prefixo 0x'+t.toString(16)+' cmd '+c.toString(16)+' len '+len,(c===0x11&&t===0xF)||(c===0x12&&[5,6,7,9,0xC,0xF,0x10,0x16,0x1001,0x1011].includes(t)));else pass++;}}
for(const t of [0x2001,0x2002,0x2007,0x2008,0x2009,0x200D,0x200E,0x200F,0x2010,0x1002,0x1004,0x1009,0x1012,0x100E,0x1006,0x1007,0x1010,0x1014])for(const len of [0,4,8,20,24,72,124])no('escrita 0x'+t.toString(16),0x12,rec(t,new Array(len).fill(1)));
for(const t of [0x2007,0x2008])no('leitura 0x'+t.toString(16),0x11,rec(t,[0,0,1,0]));
// --- faixas
for(const id in G.SET){const t=G.SET[id];if(t[0]==='ext'){for(let v=-3;v<0x40;v++)(G.fnOk('ext',v)?yes:no)('ext '+id+' '+v,0x12,cmdv(+id,v));}else{for(let v=t[0]-3;v<=t[1]+3;v++)(v>=t[0]&&v<=t[1]?yes:no)('ajuste '+id+' '+v,0x12,cmdv(+id,v));no('ajuste 32767',0x12,cmdv(+id,32767));}yes('ler '+id,0x11,cmdv(+id,0));}
const f32=x=>[...new Uint8Array(new Float32Array([x]).buffer)];
for(let id=0;id<40;id++){const q=G.EQ[id];for(const v of q?[q[0],q[1],q[0]-1,q[1]+1,NaN,Infinity,-Infinity]:[0,1,50])(q&&v>=q[0]&&v<=q[1]?yes:no)('EQ '+id+' '+v,0x12,rec(0x1005,[id,0,0,0,...f32(v)]));(q?yes:no)('ler EQ '+id,0x11,rec(0x1005,[id,0,0,0,0,0,0,0]));}
for(let t=0;t<5;t++)for(let s=0;s<0x18;s++){const okS=t<3&&G.SLOTS.includes(s);(okS?yes:no)('ler chave',0x11,rec(0x100F,[t,0,s,0]));for(let f=0;f<0x40;f++)(okS&&(G.fnOk(G.slotKind(s),f)||t===2&&s<8&&(f>=27&&f<=30||f>=47&&f<=50))?yes:no)('chave '+[t,s,f],0x12,rec(0x100F,[t,0,s,f]));}
// cenas: so as operacoes previstas
for(let v=0;v<4;v++)for(let op=0;op<8;op++)for(let a=0;a<12;a++)for(const z of [0,1]){if(v===1)continue;const g=v===2&&!z,ok1=g&&(op===0&&!a||op===5&&a<10)||v===3&&!op&&!a&&!z,ok2=g&&((op===1||op===4)&&!a||(op===2||op===3)&&a<8);(ok1?yes:no)('ler cena '+[v,op,a,z],0x11,rec(0x1003,[v,op,a,z]));(ok2?yes:no)('mudar cena '+[v,op,a,z],0x12,rec(0x1003,[v,op,a,z]));}
{const PN=require('../src/engine/painel.js'),z=n=>new Array(n).fill(0);yes('ler luz',0x11,rec(0x1003,[5,0,7,0,...z(12)]));yes('tempo global',0x11,rec(0x1003,[...PN.tempo(7,true)]));yes('medidor',0x11,rec(0x1003,[...PN.medir(9)]));yes('cor da luz',0x11,rec(0x1003,[...PN.trocar('lt',3,[0,1,8,7])]));for(const l of [true,false])yes('tela de palco '+l,0x11,rec(0x1003,[...PN.palco(9,l)]));
 for(const [n,v] of [['cor 9',[5,1,1,0,9,...z(11)]],['quinta chave',[5,1,1,0,0,0,0,0,1,...z(7)]],['tempo com valor 2',[5,4,1,0,...z(8),2,0,0,0]],['medidor com sobra',[5,3,1,0,1,...z(11)]],['palco 2',[5,2,1,0,...z(8),2,0,0,0]],['palco com cor',[5,2,1,0,1,...z(7),1,0,0,0]],['byte 3',[5,1,1,1,...z(12)]],['curta',[5,1,1,0]],['longa',[5,1,1,0,...z(16)]]])for(const c of [0x11,0x12])no('painel '+n+' '+c,c,rec(0x1003,v));}
for(const [b,ok] of [[[0,3,0,0],1],[[2,0xC,0,0],1],[[2,0xB,0,0],1],[[1,0xFF,0,0],1],[[1,0xD,0,0],0],[[3,0,0,0],0],[[0,3,13,0],0],[[0,0xC,1,0],0]])(ok?yes:no)('acesso '+b,0x12,P0,rec(0x10,b));
for(const [i,v,ok] of [[2,19,1],[2,20,0],[2,-1,0],[1,39,0],[1,251,0],[1,250,1],[0,101,0],[5,2,0],[6,-100,1],[6,-101,0],[7,0,0]])(ok?yes:no)('valor '+[i,v],0x12,P0,rec(6,[i,0,v&255,v>>8&255]));
for(const s of [12,13,14,15])(s<13?yes:no)('param '+s,0x12,P0,rec(5,[9,s,0,0,0,0,0,0,...f32(1)]));no('param NaN',0x12,P0,rec(5,[1,0,0,0,0,0,0,0,...f32(NaN)]));no('param bloco 11',0x12,P0,rec(5,[11,0,0,0,0,0,0,0,...f32(1)]));
no('troca bloco 11',0x12,P0,rec(0x16,[11,0,0,0,0,0,0,1]));no('troca codigo desconhecido',0x12,P0,rec(0x16,[3,0,0,0,0x34,0x12,0xFF,0xE9]));no('cadeia repetida',0x12,P0,rec(8,[0,0,0,0,0,0,2,3,4,5,6,7,8,9,10,0]));no('dois registros',0x12,cmdv(1,0),cmdv(0x27,0));no('prefixo e dois',0x12,P0,cmdv(1,0),cmdv(0x27,0));
const AB=[1,1,2,5,7,0,0,100,0,0,0,0];yes('AB',0x12,rec(0x1003,AB));yes('AB desligado',0x12,rec(0x1003,[1,...new Array(11).fill(0)]));for(const [i,v] of [[0,2],[1,2],[2,6],[3,8],[4,12],[5,2],[6,96],[6,0xA0],[7,201],[8,101],[9,0x9B],[10,1],[11,1]]){const a=AB.slice();a[i]=v;no('AB campo '+i,0x12,rec(0x1003,a));}
// --- quadros tortos: tipo trocado no segundo quadro, fora de ordem, sem cabecalho, CC/PC
no('CC',0x12,rec(0x7777,[]));for(const raw of [[0xB0,7,1],[0xC0,1],[0xF0,0x7E,0x7F,6,1,0xF7],[]]){let e=null;const n=sent.length;try{L._send(raw);}catch(x){e=x;}ck('bruto recusado',e&&sent.length===n);}
const ir=U.buildIrRecord(3,'teste',new Int32Array(1024).fill(77)),fr=U.encodeRecords(0x12,[ir]);const tx=a=>{let n=sent.length,e=null;try{for(const f of a)L._send(f);}catch(x){e=x;}return {e,n:sent.length-n};};
ck('IR inteiro passa',!tx(fr).e);let q=tx([fr[1]]);ck('comeco no meio',q.e&&!q.n);q=tx([fr[0],fr[2]]);ck('pulou quadro',q.e&&q.n===1);const b2=fr.map(f=>f.slice());b2[5][40]^=1;q=tx(b2);ck('soma errada: o ultimo quadro nao sai',q.e&&q.n===fr.length-1,q.n);
const z=fr[0].slice();z[9]=1;q=tx([z]);ck('tamanho mentiroso',q.e&&!q.n);no('IR slot 20',0x12,(()=>{const v=ir.value.slice();v[0]=20;return {type:0x100A,value:v};})());no('SnapTone 17',0x12,(()=>{const v=new Uint8Array(8216);v[0]=17;v[8]=65;return {type:0x1013,value:v};})());
no('renomear IR 20',0x12,rec(0x100C,[20,0,0,0,65,...new Array(15).fill(0)]));
// --- todo construtor que o programa usa, em todos os blocos
const raw=(n,f)=>{let e=null;try{for(const x of Array.isArray(f)?f:[f])L._send(x);}catch(x){e=x;}ck('usa '+n,!e,e&&e.message);};
for(let k=0;k<11;k++){for(const o of [true,false])raw('liga/desliga '+k,U.buildBypassMsg(k,o));for(let s=0;s<13;s++)raw('param',U.buildParamUpdateMsg(k,s,-12.5,new Uint8Array(16),0));for(let f=0;f<12;f++)for(const i of [0,cat.count(f)-1,cat.count(f)])raw('troca '+[k,f,i],C.effMsg(k,cat.enc(k,f,i)));}
for(let pc=0;pc<256;pc++){raw('le preset',U.buildPatchRead(pc,true));raw('le gravado',U.buildPatchRead(pc,false));yes('nome',0x11,rec(7,[pc,0,0,0]));yes('abre',0x12,cmdv(0,pc));}raw('sistema',U.buildSystemRead());
for(let s=0;s<20;s++)raw('IR?',U.buildIrQuery(s));for(let s=0;s<=16;s++)raw('Snap?',U.buildSnapQuery(s));for(let s=0;s<32;s++)raw('NAM?',U.buildNamQuery(s));raw('IR nome',U.encodeRecords(0x12,[U.buildIrRename(19,'Caixa 1')]));raw('Snap nome',U.encodeRecords(0x12,[U.buildSnapRename(16,'Amp')]));raw('NAM nome',U.encodeRecords(0x12,[U.buildNamRename(31,'Amp')]));raw('Snap grava',U.encodeRecords(0x12,[U.buildSnapRecord(3,'Amp',U.snapTransparentBlob())]));
for(const o of [2,11,128])no('liga/desliga '+o,0x12,rec(0x15,[3,o,0,0]));no('liga/desliga bloco 11',0x12,rec(0x15,[11,1,0,0]));for(const kd of [1,2]){let e=null;try{L._send(U.buildSessionMsg(kd));}catch(x){e=x;}ck('sessao recusada',!!e);}{let e=null;try{L._send(U.buildEditorOpen());}catch(x){e=x;}ck('abertura recusada',!!e);}
// --- exclusao: so com a autorizacao de uma vez
g.permitDelete('nam',5);no('outro slot',0x12,cmdv(0x29,0x46));no('autorizacao gasta',0x12,cmdv(0x29,0x45));g.permitDelete('nam',5);yes('exclusao pedida',0x12,cmdv(0x29,0x45));no('repetida',0x12,cmdv(0x29,0x45));g.permitDelete('ir',19);yes('IR',0x12,cmdv(0x17,19));g.permitDelete('snap',3);no('leitura com autorizacao',0x11,cmdv(0x29,3));
for(const [k,s] of [['nam',32],['ir',20],['snap',17],['x',0],['ir',-1],['ir',1.5]]){let e=null;try{g.permitDelete(k,s);}catch(x){e=x;}ck('autorizacao invalida',!!e);}
console.log('t_guard',JSON.stringify({pass,fail}));process.exit(fail?1:0);
