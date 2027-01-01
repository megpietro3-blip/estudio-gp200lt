// IAs com a chave da propria pessoa: cada uma recebe o pedido no formato dela e a resposta volta como texto. Sem internet (fetch simulado).
const P=require('../common/engine/provedores.js'), T=require('../common/engine/timbre.js'), S=require('../common/engine/esquema.js');
let ok=0, ruim=0; const v=(c,m)=>{ if(c) ok++; else { ruim++; console.log('FALHOU: '+m); } };
const RESP={google:{candidates:[{content:{parts:[{text:'{"a":1}'}]}}]},openai:{choices:[{message:{content:'{"a":1}'}}]},grok:{choices:[{message:{content:'{"a":1}'}}]},local:{choices:[{message:{content:'{"a":1}'}}]},
  claude:{content:[{type:'text',text:'{"a":1}'}]},perplexity:{output:[{type:'search_results',results:[]},{type:'message',content:[{type:'output_text',text:'{"a":1}'}]}]}};
const URL={google:/generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-3\.8-flash:generateContent$/,openai:/^https:\/\/api\.openai\.com\/v1\/chat\/completions$/,grok:/^https:\/\/api\.x\.ai\/v1\/chat\/completions$/,claude:/^https:\/\/api\.anthropic\.com\/v1\/messages$/,perplexity:/^https:\/\/api\.perplexity\.ai\/v1\/agent$/,local:/^http:\/\/localhost:11434\/v1\/chat\/completions$/};
const falso=(prov,st,corpo,log)=>async(u,o)=>{ log.push({u,o,b:JSON.parse(o.body)}); return {ok:st<300,status:st,json:async()=>corpo}; };
(async()=>{
  const img={mime:'image/png',b64:'iVBORw0KGgo='};
  for(const p of P.LISTA){ const log=[]; const x=await P.chamar({prov:p.id,chave:p.local?'':'chave-de-teste-1234567890',modelo:p.local?'llama':undefined,endereco:'http://localhost:11434',sistema:'sys',texto:'oi',esquema:{type:'OBJECT',properties:{a:{type:'NUMBER'}}},arquivo:img,buscar:falso(p.id,200,RESP[p.id],log)});
    v(x==='{"a":1}',p.id+': resposta'); v(log.length===1&&URL[p.id].test(log[0].u),p.id+': endereco '+(log[0]&&log[0].u)); const h=log[0].o.headers, b=log[0].b, s=JSON.stringify(b);
    v(s.includes('iVBORw0KGgo='),p.id+': foto vai junto');
    if(p.id==='google') v(h['x-goog-api-key']==='chave-de-teste-1234567890',p.id+': chave');
    else if(p.id==='claude') v(h['x-api-key']&&h['anthropic-version']&&h['anthropic-dangerous-direct-browser-access']==='true'&&b.model==='claude-sonnet-5-6'&&/JSON Schema/.test(b.system),'claude: cabecalhos e modelo');
    else if(p.id==='local') v(!h.Authorization&&b.model==='llama','local: sem chave, modelo da pessoa');
    else v(h.Authorization==='Bearer chave-de-teste-1234567890','bearer '+p.id);
    if(p.id==='openai'||p.id==='grok') v(b.response_format&&b.response_format.type==='json_object'&&b.model===p.modelo&&/"type":"object"/.test(b.messages[0].content),p.id+': json e esquema comum');
    if(p.id==='perplexity') v(b.effort==='fast'&&!b.model,'perplexity: esforco rapido');
    // erros
    const e401=await P.chamar({prov:p.id,chave:'k'.repeat(30),modelo:'m',endereco:'http://localhost:11434',sistema:'s',texto:'t',buscar:falso(p.id,401,{},[])}).catch(e=>e); v(e401.code==='chave',p.id+': chave recusada');
    const e429=await P.chamar({prov:p.id,chave:'k'.repeat(30),modelo:'m',endereco:'http://localhost:11434',sistema:'s',texto:'t',buscar:falso(p.id,429,{},[])}).catch(e=>e); v(e429.code==='cota',p.id+': cota');
  }
  // PDF: so Google e Claude
  for(const id of ['openai','grok','perplexity']){ const e=await P.chamar({prov:id,chave:'k'.repeat(30),sistema:'s',texto:'t',arquivo:{mime:'application/pdf',b64:'JVBERi0='},buscar:async()=>{ throw Error('nao devia chamar'); }}).catch(e=>e); v(e.code==='formato',id+': PDF recusado sem chamar'); }
  const lg=[]; await P.chamar({prov:'claude',chave:'k'.repeat(30),sistema:'s',texto:'t',arquivo:{mime:'application/pdf',b64:'JVBERi0='},buscar:falso('claude',200,RESP.claude,lg)}); v(lg[0].b.messages[0].content[0].type==='document','claude: PDF como documento');
  // IA local: so neste computador
  v(P.local('http://evil.example:11434')===null&&P.local('https://localhost.evil.com')===null&&P.local('http://127.0.0.1:1234')==='http://127.0.0.1:1234/v1','local: so este computador');
  const el=await P.chamar({prov:'local',modelo:'x',endereco:'http://10.0.0.2:1234',sistema:'s',texto:'t',buscar:async()=>{ throw Error('nao'); }}).catch(e=>e); v(el.code==='endereco','local: endereco de fora recusado');
  v((await P.chamar({prov:'openai',sistema:'s',texto:'t'}).catch(e=>e)).code==='chave','sem chave');
  // escolha guardada (versao antiga: so iaChave do Google)
  const m=new Map([['iaChave','g'.repeat(30)]]), ls={get:(k,d)=>m.has(k)?m.get(k):d,set:(k,x)=>m.set(k,x)};
  let e=P.escolha(ls); v(e.prov==='google'&&e.pronta&&e.modelo==='gemini-3.8-flash','escolha antiga continua Google');
  P.guarda(ls,'claude',{chave:'c'.repeat(30),modelo:''}); e=P.escolha(ls); v(e.prov==='claude'&&e.chave==='c'.repeat(30)&&e.modelo==='claude-sonnet-5-6'&&m.get('iaChave')==='g'.repeat(30),'troca para Claude sem perder a do Google');
  // timbre: a conversa passa pela IA escolhida
  const C=require('../src/core.js'), cat=new C.Catalog(JSON.parse(require('fs').readFileSync(__dirname+'/../src/catalog.json','utf8'))); const lt=[]; let usado=false;
  try{ await T.pedir({cat,pedido:'metal pesado',servidor:'',ia:{prov:'openai',chave:'o'.repeat(30),modelo:'gpt-6.2-sol'},buscar:async(u,o)=>{ usado=/api\.openai\.com/.test(u); lt.push(u); return {ok:true,status:200,json:async()=>({choices:[{message:{content:'{}'}}]})}; },pausa:0}); }catch(err){}
  v(usado&&lt.every(u=>/api\.openai\.com/.test(u)),'timbre: pedido foi para a OpenAI e para nenhum outro lugar');
  // esquema: leitura por outra IA
  const fx=JSON.parse(require('fs').readFileSync(__dirname+'/esquemas/od_diodos.json','utf8')); const ref=fx.net||fx;
  const lido=await S.ler({prov:'claude',chave:'c'.repeat(30),mime:'image/png',b64:'iVBORw0KGgo=',buscar:async()=>({ok:true,status:200,json:async()=>({content:[{type:'text',text:JSON.stringify({legibilidade:.9,componentes:(ref.componentes||[]).map(c=>Object.assign({conf:.9},c))})}]})})}).catch(e=>e);
  v(lido&&lido.net&&lido.net.componentes.length===(ref.componentes||[]).length,'esquema: leitura pelo Claude vira netlist '+(lido&&lido.message||''));
  // a chave de outra IA nunca sai como chave do Google (efeito, copiar som e banda usam ia.chave())
  { global.window=globalThis; window.TIMBRE=T; window.PROVEDORES=P; global.document=global.document||{createElement:()=>({})}; require('../common/engine/iatela.js'); const mm=new Map([['iaProv','openai'],['iaChave.openai','sk-'+'x'.repeat(30)],['iaMinha',true]]), l2={get:(k,d)=>mm.has(k)?mm.get(k):d,set:(k,x)=>mm.set(k,x)};
    const W=window.IATELA({dlg:async()=>null,esc:String,toast(){},ls:l2,cat:{},cor:[],aparelho:'lt',servidor:'https://srv.example/'}); v(W.chave()===''&&W.ia()&&W.ia().prov==='openai','iatela: chave() so do Google, ia() leva a OpenAI');
    mm.set('iaProv','google'); mm.set('iaChave','g'.repeat(30)); v(W.chave()==='g'.repeat(30)&&W.ia()===null,'iatela: Google continua pela chave'); }
  console.log(ruim?ruim+' falhas, '+ok+' ok':'provedores: '+ok+' conferencias ok'); process.exit(ruim?1:0);
})();
