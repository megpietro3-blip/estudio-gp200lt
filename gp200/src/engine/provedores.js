/* provedores.js - as IAs que a pessoa pode usar com a propria chave. Igual nos dois programas.
   Cada chamada vai direto do computador da pessoa para a empresa escolhida, com a chave dela. Nada passa pelo nosso servidor.
   chamar(o) devolve o texto da resposta (JSON em texto). o = {prov, chave, modelo, endereco, sistema, texto, esquema, arquivo:{mime,b64}, buscar, ms, sinal}. */
(function(raiz,f){ if(typeof module!=='undefined'&&module.exports) module.exports=f(); else raiz.PROVEDORES=f(); })(typeof self!=='undefined'?self:this,function(){'use strict';
const LISTA=[
  {id:'google',nome:'Google Gemini',modelo:'gemini-3.8-flash',criar:'https://aistudio.google.com/api-keys',gratis:true,foto:true,pdf:true},
  {id:'openai',nome:'OpenAI (ChatGPT)',modelo:'gpt-6.2-sol',criar:'https://platform.openai.com/api-keys',foto:true,pdf:false},
  {id:'claude',nome:'Claude (Anthropic)',modelo:'claude-sonnet-5-6',criar:'https://console.anthropic.com/settings/keys',foto:true,pdf:true},
  {id:'grok',nome:'Grok (xAI)',modelo:'grok-4.7',criar:'https://console.x.ai',foto:true,pdf:false},
  {id:'perplexity',nome:'Perplexity',modelo:'',criar:'https://www.perplexity.ai/account/api',foto:true,pdf:false},
  {id:'local',nome:'IA no meu computador (Ollama, LM Studio)',modelo:'',criar:'',local:true,foto:true,pdf:false}];
const POR=Object.fromEntries(LISTA.map(p=>[p.id,p]));
const erro=(code,m,x)=>Object.assign(new Error(m),{code},x||{});
/** Endereco da IA local: so http(s) neste computador (localhost ou 127.0.0.1). Devolve a base sem barra no fim, ou null. */
function local(u){ const m=/^(https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?)(\/[\w./-]*)?$/i.exec(String(u||'').trim()); if(!m) return null; let b=(m[1]+(m[2]||'')).replace(/\/+$/,''); if(!/\/v1$/.test(b)) b+='/v1'; return b; }
/** Esquema no formato do Google (OBJECT, STRING...) -> JSON Schema comum (object, string...). */
function comum(e){ if(Array.isArray(e)) return e.map(comum); if(!e||typeof e!=='object') return e; const o={}; for(const [k,v] of Object.entries(e)) o[k]=k==='type'&&typeof v==='string'?v.toLowerCase():comum(v); return o; }
const textoSistema=(o)=>o.sistema+(o.esquema?'\n\nAnswer with one JSON object only, no other text, following this JSON Schema:\n'+JSON.stringify(comum(o.esquema)):'');
async function manda(o,url,op){ const F=o.buscar||((u,x)=>fetch(u,x)), a=new AbortController(), t=setTimeout(()=>a.abort(),o.ms||90000), pare=()=>a.abort();
  if(o.sinal){ if(o.sinal.aborted) a.abort(); else o.sinal.addEventListener('abort',pare); }
  let r; try{ r=await F(url,Object.assign({},op,{signal:a.signal})); }
  catch(e){ if(o.sinal&&o.sinal.aborted) throw erro('parou','parou'); if(a.signal.aborted) throw erro('ia','a IA demorou demais. Tente de novo',{tenta:true}); throw erro('rede',o.prov==='local'?'não achei a IA no seu computador. Confira se ela está aberta e o endereço':'sem conexão com a IA agora. Confira a internet e tente de novo',{tenta:o.prov!=='local'}); }
  finally{ clearTimeout(t); if(o.sinal) o.sinal.removeEventListener('abort',pare); }
  let j=null; try{ j=await r.json(); }catch(e){}
  if(!r.ok){ const n=(POR[o.prov]||{}).nome||'IA'; if(r.status===401||r.status===403) throw erro('chave',n+' não aceitou a chave. Confira se copiou inteira'+' (HTTP '+r.status+')'); if(r.status===429) throw erro('cota','a cota da sua chave em '+n+' acabou por agora, ou falta crédito na conta. Tente mais tarde'+' (HTTP '+r.status+')');
    if(r.status===404) throw erro('modelo',n+' não achou o modelo “'+(o.modelo||'')+'”. Confira o nome do modelo nas opções'+' (HTTP '+r.status+')'); if(r.status===400||r.status===413) throw erro('ia',n+' recusou este pedido. Tente uma foto menor ou outro modelo'+' (HTTP '+r.status+')'); throw erro('ia',n+' não conseguiu responder agora. Tente de novo'+' (HTTP '+r.status+')',{tenta:r.status>=500}); }
  return j||{}; }
const dados=a=>'data:'+a.mime+';base64,'+a.b64;
function semPdf(o){ if(o.arquivo&&/pdf/.test(o.arquivo.mime)&&!POR[o.prov].pdf) throw erro('formato',POR[o.prov].nome+' não lê PDF por aqui. Mande uma foto (PNG, JPG) da página do esquema'); }
/** Google: generateContent com esquema de resposta. */
async function google(o){ const parts=[{text:o.texto}]; if(o.arquivo) parts.unshift({inline_data:{mime_type:o.arquivo.mime,data:o.arquivo.b64}});
  const j=await manda(o,'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(o.modelo)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':o.chave},body:JSON.stringify({systemInstruction:{parts:[{text:o.sistema}]},contents:[{role:'user',parts}],generationConfig:Object.assign({responseMimeType:'application/json'},o.esquema?{responseSchema:o.esquema}:{})})});
  const c=j.candidates&&j.candidates[0]; return c&&c.content?(c.content.parts||[]).filter(z=>!z.thought).map(z=>z.text||'').join(''):''; }
/** OpenAI e as compativeis (Grok, IA local): chat/completions com resposta em JSON. */
async function compat(o,base){ const conteudo=o.arquivo?[{type:'text',text:o.texto},{type:'image_url',image_url:{url:dados(o.arquivo)}}]:o.texto, h={'Content-Type':'application/json'}; if(o.chave) h.Authorization='Bearer '+o.chave;
  const corpo={model:o.modelo,messages:[{role:'system',content:textoSistema(o)},{role:'user',content:conteudo}]}; if(o.prov!=='local') corpo.response_format={type:'json_object'};
  const j=await manda(o,base+'/chat/completions',{method:'POST',headers:h,body:JSON.stringify(corpo)}); const m=j.choices&&j.choices[0]&&j.choices[0].message; return m?(typeof m.content==='string'?m.content:(m.content||[]).map(z=>z.text||'').join('')):''; }
/** Claude: Messages API. A chamada direta do navegador precisa do cabecalho proprio da Anthropic. */
async function claude(o){ const c=[]; if(o.arquivo) c.push(/pdf/.test(o.arquivo.mime)?{type:'document',source:{type:'base64',media_type:'application/pdf',data:o.arquivo.b64}}:{type:'image',source:{type:'base64',media_type:o.arquivo.mime,data:o.arquivo.b64}}); c.push({type:'text',text:o.texto});
  const j=await manda(o,'https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json','x-api-key':o.chave,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:o.modelo,max_tokens:16000,system:textoSistema(o),messages:[{role:'user',content:c}]})});
  return (j.content||[]).filter(z=>z.type==='text').map(z=>z.text||'').join(''); }
/** Perplexity: Agent API (a antiga de chat foi encerrada). Sem modelo: usa o esforco "fast". */
async function perplexity(o){ const conteudo=[{type:'input_text',text:textoSistema(o)+'\n\n'+o.texto}]; if(o.arquivo) conteudo.push({type:'input_image',image_url:dados(o.arquivo)});
  const corpo={effort:'fast',input:[{role:'user',content:conteudo}]}; if(o.modelo) corpo.model=o.modelo;
  const j=await manda(o,'https://api.perplexity.ai/v1/agent',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+o.chave},body:JSON.stringify(corpo)});
  if(typeof j.output_text==='string') return j.output_text; return (j.output||[]).filter(z=>z.type==='message').flatMap(z=>z.content||[]).filter(z=>z.type==='output_text').map(z=>z.text||'').join(''); }
async function chamar(o){ const p=POR[o.prov]; if(!p) throw erro('semia','falta escolher a IA'); o=Object.assign({},o,{modelo:String(o.modelo||p.modelo||'').trim()});
  if(!p.local&&!o.chave) throw erro('chave','falta a sua chave de '+p.nome); if(p.local&&!o.modelo) throw erro('modelo','escreva o nome do modelo que está aberto no seu computador');
  semPdf(o); let x;
  if(p.id==='google') x=await google(o); else if(p.id==='claude') x=await claude(o); else if(p.id==='perplexity') x=await perplexity(o);
  else if(p.id==='openai') x=await compat(o,'https://api.openai.com/v1'); else if(p.id==='grok') x=await compat(o,'https://api.x.ai/v1');
  else { const b=local(o.endereco); if(!b) throw erro('endereco','o endereço da IA local tem que ser deste computador, por exemplo http://localhost:11434'); x=await compat(o,b); }
  if(!x) throw erro('ia','a IA não respondeu a esse pedido. Tente de novo'); return x; }
/** Escolha guardada: ls com get/set. Chave do Google continua em iaChave (versoes antigas). */
function escolha(ls){ const prov=POR[ls.get('iaProv','')]?ls.get('iaProv',''):'google', ch=prov==='google'?ls.get('iaChave',''):ls.get('iaChave.'+prov,'');
  return {prov,chave:ch,modelo:ls.get('iaModelo.'+prov,'')||POR[prov].modelo,endereco:ls.get('iaEnd','http://localhost:11434'),nome:POR[prov].nome,pronta:POR[prov].local?!!ls.get('iaModelo.'+prov,''):!!ch}; }
function guarda(ls,prov,c){ if(!POR[prov]) return; ls.set('iaProv',prov); if('chave' in c) ls.set(prov==='google'?'iaChave':'iaChave.'+prov,c.chave||''); if('modelo' in c) ls.set('iaModelo.'+prov,c.modelo||''); if('endereco' in c) ls.set('iaEnd',c.endereco||''); }
return {LISTA,POR,chamar,escolha,guarda,local,comum};
});
