// Reorganizar presets (arrastar na lista) e cor de LED por funcao: logica pura e a operacao
// inteira numa pedaleira falsa em memoria, com o mesmo contrato dos dois core.js.
// uso: node test/t_ordem.js
const O=require('../common/engine/ordem.js'),SC=require('../common/engine/cenas.js');
const PL=require('../src/engine/painel.js'),PG=require('../gp200/src/engine/painel.js');
let ok=0,bad=0; const t=(n,c,x)=>{ if(c)ok++; else{ bad++; console.log('FALHOU',n,x===undefined?'':JSON.stringify(x)); } };
// ---- plano: troca x inserir empurrando
t('35-A antes de 33-B',JSON.stringify(O.plano(136,129,'antes').moves.map(m=>m.de+'>'+m.para))===JSON.stringify(['136>129','129>130','130>131','131>132','132>133','133>134','134>135','135>136']));
t('35-A depois de 33-B',O.plano(136,129,'depois').para===130&&O.plano(136,129,'depois').moves.length===7);
t('inserir para baixo',JSON.stringify(O.plano(129,136,'depois').moves.map(m=>m.de+'>'+m.para))===JSON.stringify(['130>129','131>130','132>131','133>132','134>133','135>134','136>135','129>136']));
t('troca simples',JSON.stringify(O.plano(5,9,'troca').moves)==='[{"de":5,"para":9},{"de":9,"para":5}]');
t('ja esta no lugar',O.plano(5,6,'antes')===null&&O.plano(5,4,'depois')===null&&O.plano(5,5,'troca')===null&&O.plano(0,0,'antes')===null);
t('bordas',O.plano(0,255,'depois').para===255&&O.plano(255,0,'antes').para===0&&O.plano(255,255,'depois')===null);
t('inverso desfaz',JSON.stringify(O.inverso(O.plano(136,129,'antes')).moves.map(m=>m.de+'>'+m.para).sort())===JSON.stringify(O.plano(129,136,'depois').moves.map(m=>m.de+'>'+m.para).sort()));
t('permutacao valida',O.permutacao(O.plano(10,3,'antes').moves)&&O.permutacao(O.plano(3,10,'depois').moves));
t('permutacao invalida',!O.permutacao([{de:1,para:2}])&&!O.permutacao([{de:1,para:2},{de:1,para:3}])&&!O.permutacao([{de:1,para:2},{de:3,para:2}])&&!O.permutacao([{de:1,para:1},{de:2,para:2}])&&!O.permutacao('x'));
// ---- marcas de segundo modelo acompanham o preset
t('marcas remapeadas',JSON.stringify(SC.remapeiaMarcas(['5#1:2|3:4','6#0:1','9#2:3','lixo'],{5:6,6:5}))===JSON.stringify(['6#1:2|3:4','5#0:1','9#2:3','lixo']));
// ---- cor por funcao (igual nos dois programas)
for(const [nome,P] of [['LT',PL],['GP',PG]]){
  const ctrl=[{mask:1<<2},{mask:(1<<8)|(1<<9)},{mask:(1<<2)|(1<<8)},{mask:1<<7},{mask:0}],fams=[0,1,2,3,4,5,6,7,8,9,10];
  t(nome+' categoria CTRL',[1,2,3,4,23].map(fn=>P.categoria(fn,ctrl,fams)).join()===['boost','ambiencia','mista','modulacao','outra'].join());
  t(nome+' categoria funcoes',[27,47,8,5,11,16,7,0,23].map(fn=>P.categoria(fn,ctrl,fams)).join()===['cena','cena','tempo','tempo','preset','preset','outra','outra','outra'].join());
  t(nome+' cores padrao',P.coresPorFuncao([1,2,4,27,8,11],ctrl,fams,null).join()==='1,4,5,6,3,2');
  t(nome+' cores escolhidas',P.coresPorFuncao([1,2],ctrl,fams,{boost:3,ambiencia:0}).join()==='3,0');
  t(nome+' cor invalida volta ao padrao',P.coresPorFuncao([1],ctrl,fams,{boost:9}).join()==='1'&&P.coresPorFuncao([1],ctrl,fams,{boost:'x'}).join()==='1');
}
// ---- a operacao numa pedaleira falsa
const txt=(d,o,n)=>{ let s=''; for(let i=o;i<o+n&&d[i];i++) s+=String.fromCharCode(d[i]); return s; };
const parseData=d=>{ const v=new DataView(d.buffer,d.byteOffset,d.byteLength);
  return {name:txt(d,0x1C,16),chain:[...d.subarray(0x6C,0x6C+11)],badChain:false,
    blocks:[...Array(11)].map((_,k)=>({id:v.getUint32(0x78+72*k+8,true)})),
    ctrl:[...Array(8)].map((_,i)=>({mask:v.getUint32(0x438+12*i+8,true)}))}; };
function mkData(pc,name){ const d=new Uint8Array(1176),v=new DataView(d.buffer);
  for(const o of [6,0x0C,0x68]) v.setUint16(o,pc,true);
  for(let i=0;i<name.length;i++) d[0x1C+i]=name.charCodeAt(i);
  for(let k=0;k<11;k++){ d[0x6C+k]=k; v.setUint32(0x78+72*k+8,1000+pc*16+k,true); }
  v.setUint32(0x438+8,1<<(pc%11),true); return d; }
const cena=()=>({st:[0,1,2,3].map(()=>new Uint8Array(SC.SZ)),keys:Array(11).fill(0),masks:Array(11).fill(0),base:new Uint8Array(SC.SZ)});
class Fake{
  constructor(){ this.slots=new Map(); this.undo={}; this.dirty=false; this.live=true; this.p={pc:0};
    this.gravou=0; this.antes=[]; this.falhaEm=-1; this.estragaEm=-1; this.semCenas=new Set();
    for(let i=0;i<256;i++) this.slots.set(i,{data:mkData(i,'Preset '+i),scn:null}); }
  job(k,fn){ return fn(); } _need(){} emit(){} get isLive(){ return this.live&&!!this.p; }
  async _go(pc){ this.cur=pc; this.live=false; }
  async _load(){ const s=this.slots.get(this.cur); this.p={pc:this.cur}; this.live=true;
    this.orig={pc:this.cur,data:s.data};
    this.scn=s.scn?{have:true,st:s.scn.st,keys:s.scn.keys,masks:s.scn.masks,base:s.scn.base}:{have:false}; }
  async _write(pc,data){ this.gravou++;
    if(pc===this.falhaEm){ this.falhaEm=-1; throw Object.assign(new Error('falha simulada'),{code:'verify'}); }
    const d=Uint8Array.from(data); if(pc===this.estragaEm){ this.estragaEm=-1; d[0x1C]=88; }
    this.slots.set(pc,{data:d,scn:null}); this.cur=pc; this.orig={pc,data:d}; return {ok:true,bad:[]}; }
  async _scCarry(keep){ this.slots.get(this.cur).scn={st:keep.st,keys:keep.keys,masks:keep.masks,base:keep.base}; }
  async _scRefresh(){ const s=this.slots.get(this.cur);
    this.scn=s.scn?{have:true,st:s.scn.st,keys:s.scn.keys,masks:s.scn.masks,base:s.scn.base}:{have:false}; }
  async _scStore(fn){ return fn(); } async _store0(){}
  _ordPreflight(p,pc){ if(p.name.startsWith('Ruim')) throw Object.assign(new Error('desconhecido em '+pc),{code:'unknown'}); }
  _ordCenasOk(pc){ return !this.semCenas.has(pc); }
  _ordAntes(pc,data){ this.antes.push([pc,parseData(data).name]); }
}
class Erro extends Error{ constructor(code,msg){ super(msg); this.code=code; } }
O.mixin(Fake,Erro,{parseData,slot:pc=>'S'+pc,SC});
const nome=(f,pc)=>parseData(f.slots.get(pc).data).name;
const nomes=(f,a,b)=>{ const r=[]; for(let i=a;i<=b;i++) r.push(nome(f,i)); return r; };
(async()=>{
  // troca com cenas
  let f=new Fake(); f.slots.get(5).scn=cena();
  let r=await f.reordenar(O.plano(5,9,'troca'));
  t('troca nomes',nome(f,5)==='Preset 9'&&nome(f,9)==='Preset 5');
  t('troca cenas junto',!!f.slots.get(9).scn&&!f.slots.get(5).scn);
  t('troca termina no destino',f.p.pc===9&&!f.dirty);
  t('troca avisou antes',JSON.stringify(f.antes)===JSON.stringify([[9,'Preset 9'],[5,'Preset 5']]),f.antes);
  t('undo guarda o de antes',parseData(f.undo[9]).name==='Preset 9'&&parseData(f.undo[5]).name==='Preset 5');
  await f.reordenar(O.inverso(O.plano(5,9,'troca')));
  t('inverso volta tudo',nome(f,5)==='Preset 5'&&!!f.slots.get(5).scn&&!f.slots.get(9).scn);
  // inserir 35-A antes de 33-B
  f=new Fake(); f.slots.get(136).scn=cena(); const antes=nomes(f,129,136);
  r=await f.reordenar(O.plano(136,129,'antes'));
  t('inserir ordem',JSON.stringify(nomes(f,129,136))===JSON.stringify([antes[7],...antes.slice(0,7)]),nomes(f,129,136));
  t('inserir ninguem some',new Set(nomes(f,129,136)).size===8);
  t('inserir cenas no destino',!!f.slots.get(129).scn&&!f.slots.get(136).scn);
  t('inserir nomes devolvidos',r.nomes[129]==='Preset 136'&&r.nomes[130]==='Preset 129');
  // recusa no pre-voo: nada gravado
  f=new Fake(); f.slots.get(7).data=mkData(7,'Ruim 7');
  let e=await f.reordenar(O.plano(9,5,'antes')).then(()=>null,x=>x);
  t('desconhecido recusa',e&&e.code==='unknown'&&f.gravou===0,[e&&e.message,f.gravou]);
  f=new Fake(); f.semCenas.add(6);
  e=await f.reordenar(O.plano(5,9,'antes')).then(()=>null,x=>x);
  t('cenas ilegiveis recusa',e&&e.code==='cena'&&f.gravou===0,[e&&e.message,f.gravou]);
  f=new Fake(); f.dirty=true;
  e=await f.reordenar(O.plano(5,9,'troca')).then(()=>null,x=>x);
  t('nao salvo recusa',e&&e.code==='dirty'&&f.gravou===0);
  // falha no meio da gravacao: ordem anterior restaurada
  f=new Fake(); f.slots.get(5).scn=cena(); const orig=nomes(f,5,9); f.falhaEm=7;
  e=await f.reordenar(O.plano(9,5,'antes')).then(()=>null,x=>x);
  t('falha restaura',e&&e.restaurado===true&&JSON.stringify(nomes(f,5,9))===JSON.stringify(orig),[e&&e.message,nomes(f,5,9)]);
  t('falha cenas restauradas',!!f.slots.get(5).scn);
  // gravou diferente do enviado: a conferencia pega e restaura
  f=new Fake(); f.estragaEm=9;
  e=await f.reordenar(O.plano(5,9,'troca')).then(()=>null,x=>x);
  t('conferencia restaura',e&&e.restaurado===true&&nome(f,5)==='Preset 5'&&nome(f,9)==='Preset 9',[e&&e.message,nome(f,5),nome(f,9)]);
  console.log('ordem: '+ok+' ok, '+bad+' falhas'); process.exit(bad?1:0);
})().catch(e=>{ console.log('ERRO',e.stack); process.exit(2); });
