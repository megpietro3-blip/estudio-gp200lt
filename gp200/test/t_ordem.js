// Reorganizar presets arrastando (engine/ordem.js) na GP-200 simulada: troca, inserir empurrando,
// cenas junto, recusa antes de gravar e volta atras se falhar no meio. uso: node gp200/test/t_ordem.js
const {C,t,boot,done}=require('./lib.js'),O=require('../../common/engine/ordem.js');
const nome=(m,pc)=>{ const b=new Uint8Array(1176); b.set([0,0,4,0,1,0,pc,0]); b.set(m.slots[pc],8); return C.parseData(b).name; };
const nomes=(m,a,b)=>{ const r=[]; for(let i=a;i<=b;i++) r.push(nome(m,i)); return r; };
(async()=>{
  // plano puro
  t('35-A antes de 33-B',JSON.stringify(O.plano(136,129,'antes').moves.map(m=>m.de+'>'+m.para))===JSON.stringify(['136>129','129>130','130>131','131>132','132>133','133>134','134>135','135>136']));
  t('ja esta no lugar',O.plano(5,6,'antes')===null&&O.plano(5,4,'depois')===null&&O.plano(5,5,'troca')===null);
  t('permutacao',O.permutacao(O.plano(10,3,'depois').moves)&&!O.permutacao([{de:1,para:2},{de:1,para:3}]));

  let {m,ped}=await boot({scenes:[5,136]});
  const limpa=n=>{ t(n+': sim sem erro',!m.bad.length,m.bad.slice(0,3)); t(n+': guarda sem recusa',!ped.guard.refused.length,ped.guard.refused.slice(0,3)); };
  // troca simples entre dois, um deles com cenas (slot 5)
  let r=await ped.reordenar(O.plano(5,9,'troca'));
  t('troca: nomes',nome(m,5)==='Preset 9'&&nome(m,9)==='Preset 5',[nome(m,5),nome(m,9)]);
  t('troca: cenas foram junto',!!m.banks[9]&&!m.banks[5],[!!m.banks[5],!!m.banks[9]]);
  t('troca: termina no destino',ped.p.pc===9&&ped.p.name==='Preset 5'&&!ped.dirty,[ped.p.pc,ped.p.name]);
  t('troca: desfazer gravação guarda o de antes',C.parseData(ped.undo[9]).name==='Preset 9'&&C.parseData(ped.undo[5]).name==='Preset 5');
  limpa('troca');
  // desfazer a reorganização = plano inverso
  await ped.reordenar(O.inverso(O.plano(5,9,'troca')));
  t('inverso: voltou',nome(m,5)==='Preset 5'&&nome(m,9)==='Preset 9'&&!!m.banks[5]&&!m.banks[9]);
  limpa('inverso');
  // inserir: 35-A (136, com cenas) antes de 33-B (129), empurrando 129..135 um lugar
  const antes=nomes(m,129,136);
  r=await ped.reordenar(O.plano(136,129,'antes'));
  t('inserir: ordem',JSON.stringify(nomes(m,129,136))===JSON.stringify([antes[7],...antes.slice(0,7)]),nomes(m,129,136));
  t('inserir: nenhum some',new Set(nomes(m,129,136)).size===8);
  t('inserir: cenas no destino',!!m.banks[129]&&!m.banks[136]);
  t('inserir: termina no arrastado',ped.p.pc===129&&ped.p.name===antes[7]);
  limpa('inserir');
  // inserir para baixo: 129 depois de 136 volta ao original
  await ped.reordenar(O.plano(129,136,'depois'));
  t('inserir p/ baixo: ordem original',JSON.stringify(nomes(m,129,136))===JSON.stringify(antes),nomes(m,129,136));
  limpa('inserir p/ baixo');

  // recusa antes de gravar: preset com codigo desconhecido no meio do caminho
  { const z=await boot({scenes:[]}); const b=z.m.slots[7]; const rec=z.m.at(b,20,x=>x[0]===2);
    new DataView(rec.buffer,rec.byteOffset,rec.byteLength).setUint32(4,0xE9FF1234,true);
    const antesN=nomes(z.m,5,9), rep=z.m.replaces||0;
    const e=await z.ped.reordenar(O.plano(9,5,'antes')).then(()=>null,x=>x);
    t('desconhecido: recusa',!!e&&e.code==='unknown',e&&e.message);
    t('desconhecido: nada gravado',(z.m.replaces||0)===rep&&JSON.stringify(nomes(z.m,5,9))===JSON.stringify(antesN));
    t('desconhecido: sim sem erro',z.m.bad.every(x=>/unresolved ID/.test(x)),z.m.bad.slice(0,3)); }   // abrir o preset com o codigo falso faz o simulador anotar isso
  // mudanca nao salva no preset aberto: recusa sem tocar em nada
  { const z=await boot({scenes:[]}); z.ped.setNum('pvol',77); await z.ped.idle();
    const e=await z.ped.reordenar(O.plano(3,4,'troca')).then(()=>null,x=>x);
    t('nao salvo: recusa',!!e&&e.code==='dirty',e&&e.message);
    t('nao salvo: nada gravado',!(z.m.replaces>0)); }
  // firmware original (sem cenas): troca funciona igual
  { const z=await boot({stock:1,flags:0,peq:false});
    await z.ped.reordenar(O.plano(2,6,'troca'));
    t('original: troca',nome(z.m,2)==='Preset 6'&&nome(z.m,6)==='Preset 2'&&z.ped.p.pc===6);
    t('original: sim sem erro',!z.m.bad.length,z.m.bad.slice(0,3)); }
  done();
})().catch(e=>{ console.log('ERRO',e.stack); process.exit(2); });
