// Um limite so para o pedido da IA: 400 na IA gratis do programa (o servidor corta em 400), 2000 com a chave ou a IA da propria pessoa. Sem internet: respostas falsas.
'use strict';
const T=require('../common/engine/timbre.js');
let ok=0,ko=0;const t=(n,c,x)=>{if(c)ok++;else{ko++;console.log('FALHOU',n,x===undefined?'':JSON.stringify(x));}};
t('servidor: 400',T.maxp({})===400&&T.maxp(null)===400&&T.maxp({ia:{prov:'google'}})===400);
t('chave do Google: 2000',T.maxp({chave:'k'})===2000);
t('outra IA: 2000',T.maxp({ia:{prov:'openai'}})===2000&&T.maxp({ia:{prov:'local'}})===2000);
t('limite do servidor igual ao do servidor de verdade',require('fs').readFileSync(__dirname+'/../servidor/worker.js','utf8').includes('.slice(0, '+T.MAXP+')'));
const longo='a'.repeat(1500)+' fim';
t('limpa corta no limite pedido',T.limpa(longo,2000).length===1504&&T.limpa(longo).length===400);
(async()=>{
  const ped=[];const resp={nome:'X',explicacao:'y',blocos:[]};
  const buscar=async(u,o)=>{ped.push({u,b:JSON.parse(o.body)});return {ok:true,status:200,json:async()=>/googleapis/.test(u)?{candidates:[{content:{parts:[{text:JSON.stringify(resp)}]}}]}:/chat\/completions/.test(u)?{choices:[{message:{content:JSON.stringify(resp)}}]}:{texto:JSON.stringify(resp)}};};
  const base=JSON.stringify({sistema:'s',esquema:{type:'OBJECT'}}), conferir=r=>r;
  await T.conversar({base,pedido:longo,servidor:'https://srv.test/',buscar,conferir});
  t('IA gratis: o pedido vai com 400',ped[0].b.pedido.length===400,ped[0].b.pedido.length);
  await T.conversar({base,pedido:longo,chave:'k',servidor:'https://srv.test/',buscar,conferir});
  t('chave do Google: o pedido vai inteiro',/ fim$/.test(ped[1].b.contents[0].parts[0].text),ped[1].b.contents[0].parts[0].text.slice(-20));
  await T.conversar({base,pedido:longo,ia:{prov:'local',endereco:'http://localhost:1234/v1',modelo:'m'},servidor:'https://srv.test/',buscar,conferir});
  const m=ped[2].b.messages; t('IA no computador: o pedido vai inteiro',/ fim$/.test(m[m.length-1].content),String(m[m.length-1].content).slice(-20));
  console.log('limite: '+ok+' ok, '+ko+' falhas'); process.exit(ko?1:0);
})().catch(e=>{console.log('ERRO',e);process.exit(1);});
