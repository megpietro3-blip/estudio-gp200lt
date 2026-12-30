// Tela "Criar/Importar": bloco, os quatro jeitos de pedir, conferencia e a volta depois de outra janela.  uso: node t_ui_criar.js lt [exe]  (lt = firmware emulado, LTBIN)
const V=process.argv[2]||'lt',EXE=process.argv[3]==='exe',base=require('./uibase.js');
(async()=>{const K=await base(V,EXE,'criar'),{T,js,until,idle,shot,fim,sleep}=K;
 const abre=async()=>{await js("document.querySelector('#b-cri').click()");return until("document.querySelector('#cri [data-bl]')",15000);};
 const q=s=>js(`!!document.querySelector(${JSON.stringify(s)})`),clica=async s=>{await js(`document.querySelector(${JSON.stringify(s)}).click()`);await idle();},txt=()=>js("document.querySelector('#cri')?document.querySelector('#cri').textContent:''");
 T('abre com os blocos',await abre());T('17 blocos',await js("document.querySelectorAll('#cri [data-bl]').length")===17);T('mostra a cadeia do preset',await q('#cri .cri-cad span'));await shot('blocos');
 await clica('[data-bl=amp]');T('quatro jeitos de pedir',await js("document.querySelectorAll('#cri [data-modo]').length")===4);T('cadeia marca o AMP',await js("[...document.querySelectorAll('#cri .cri-cad .alvo')].map(x=>x.textContent).join()==='AMP'"));
 T('sem login: procurar no site e arrastar',await q('#cbs')&&await q('#cbz')&&!(await q('#cbb')));await shot('nome');
 await clica('[data-modo=link]');await js("document.querySelector('#cbl').value='https://evil.com/tones/1';document.querySelector('#cbl').oninput()");await clica('#cbk');T('link de outro site recusado',await until("/TONE3000/.test(document.querySelector('#toast').textContent)",3000));
 // captura A2 Lite de verdade (a mesma dos outros testes de tela), com os dados de quem fez
 const X=require('../src/engine/nam_a2lite.js'),rec=require('./emu/u4.js').recs[0],pad=new Uint8Array(X.recordBytes);pad.set(rec);const mod=Object.assign(X.unpackRecord(pad,0).model,{metadata:{gear_type:'amp_cab',gear_make:'Teste',gear_model:'Limpo',modeled_by:'Ana'}});
 const nam='new TextEncoder().encode('+JSON.stringify(JSON.stringify(mod))+')';
 await js(`APP.CRI.abreBytes('limpo.nam',${nam})`);T('conferir',await until("/Conferir antes de gravar/.test(document.querySelector('#cri').textContent)",30000));const t=await txt();
 T('mostra o que e, autor e destino',/A2 Lite/.test(t)&&/Ana/.test(t)&&/Amplificador/.test(t)&&/NAM \d/.test(t),t.slice(0,300));T('avisa a caixa embutida',/já inclui a caixa/.test(t));T('escolhe o slot',await q('#csl'));await shot('conferir');
 await clica('#cpo');T('pede o nome (outra janela)',await until("document.querySelector('#nmx')",8000));await js("[...document.querySelectorAll('.dlg .ft button')].find(b=>b.textContent==='Cancelar').click()");
 T('cancelar volta para a conferencia',await until("document.querySelector('#cri')&&/Conferir antes/.test(document.querySelector('#cri').textContent)",8000));
 // IR, Helix e AIDA-X
 const wav=n=>`(()=>{const b=new Uint8Array(44+${n}*3),d=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));w(0,'RIFF');d.setUint32(4,36+${n}*3,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,48000,true);d.setUint32(28,144000,true);d.setUint16(32,3,true);d.setUint16(34,24,true);w(36,'data');d.setUint32(40,${n}*3,true);b[50]=9;return b;})()`;
 await js(`APP.CRI.abreBytes('v30.wav',${wav(900)})`);T('IR vai para a caixa',await until("document.querySelector('#cri')&&/IR \\d/.test(document.querySelector('#cri').textContent)&&/44,1/.test(document.querySelector('#cri').textContent)",90000),(await txt()).slice(0,600));T('IR troca o bloco para a caixa',!/Amplificador/.test(await txt()));
 await js(`APP.CRI.abreBytes('lead.hlx',new TextEncoder().encode(JSON.stringify({data:{meta:{name:'Lead'},tone:{dsp0:{block0:{'@model':'HD2_DistScream808'}}}}})))`);T('Helix converte e ainda oferece a IA',await until("/Helix/.test(document.querySelector('#cri').textContent)&&!!document.querySelector('.cri-hlx')&&!!document.querySelector('[data-modo2=descr]')&&!!document.querySelector('#cpo')",8000));
 await js(`APP.CRI.abreBytes('m.aidax',new TextEncoder().encode(JSON.stringify({model_data:{model:'SimpleRNN'},state_dict:{}})))`);T('AIDA-X nao grava e oferece caminho',await until("/AIDA-X/.test(document.querySelector('#cri').textContent)&&!!document.querySelector('[data-modo2=nome]')",8000));
 // descrever um delay abre os Efeitos com o pedido escrito
 await clica('#cvp');await clica('#cvb');await clica('[data-bl=delay]');await clica('[data-modo=descr]');await js("const a=document.querySelector('#cbd');a.value='eco de fita escuro';a.oninput()");await clica('#cbi');
 T('Efeitos abre com o pedido',await until("document.querySelector('#iap')&&/eco de fita escuro/.test(document.querySelector('#iap').value)",8000));await shot('efeitos');
 // Helix: o botao abre o preset convertido pelo mesmo caminho de um .prst (com a pedaleira ligada, pede o slot)
 await abre();await js(`APP.CRI.abreBytes('lead.hlx',new TextEncoder().encode(JSON.stringify({data:{meta:{name:'Lead'},tone:{dsp0:{block0:{'@model':'HD2_DistScream808','@position':0},block1:{'@model':'HD2_AmpBritPlexiBrt','@position':1}}}}})))`);
 T('Helix pronto para abrir',await until("!!document.querySelector('.cri-hlx')&&!!document.querySelector('#cpo')&&!document.querySelector('#cpo').disabled",8000));await shot('helix');
 await clica('#cpo');T('Helix abre o preset convertido',await until("!!document.querySelector('.dlg #sd')",8000),(await js("document.querySelector('.dlg')?document.querySelector('.dlg').textContent.slice(0,300):document.querySelector('#toast').textContent")));
 await js("const b=[...document.querySelectorAll('.dlg .ft button')].find(b=>b.textContent==='Cancelar');b&&b.click()");
 fim();})();
