// Preset substituido volta pela janela, mesmo depois de recarregar; IR regravado com o mesmo nome so diz "gravado" com prova.  uso: node t_ui_copias.js lt|gp8 [exe]
const V=process.argv[2]||'gp8';(async()=>{const X=await require('./uibase.js')(V,process.argv.includes('exe'),'copias'),{T,js,until,idle,click,btn,shot,J,sleep,m}=X;
 const nome=()=>js('APP.ped.p.name'),abre=async()=>{await click('#b-bak');await until(`document.querySelector('#ov .ft button')`);await btn('Presets substituídos…');await until(`/Presets substituídos/.test(document.querySelector('#ov').innerText)`);await sleep(300);};
 await abre();T('comeca vazio',await js(`/Nenhum preset foi substituído/.test(document.querySelector('#ov').innerText)`));await js(`document.querySelector('#ov .ft button').click()`);await sleep(200);
 const pc=await js('APP.ped.p.pc'),a=await nome(),va=await js('APP.ped.p.pvol');
 await js(`(APP.ped.setText('name','Novo Nome'),APP.ped.setNum('pvol',${va===33?44:33}),0)`);await idle();const w=await js(`APP.ped.save(${pc}).then(r=>r.ok,e=>e.message)`);T('gravou por cima',w===true,w);await idle();T('nome novo',await nome()==='Novo Nome',await nome());
 // fecha e abre a pagina: o desfazer some, a copia fica
 await js('PACOTE.copias.lista().then(l=>l.length)');await X.cdp('Page.reload');await sleep(1500);T('reconecta',await until('window.APP&&APP.ped.isLive&&APP.ped.drum&&!APP.ped.busy',60000));await idle();T('desfazer sumiu',!(await js(`!!APP.ped.undo[${pc}]`)));
 await abre();const L=await js(`[...document.querySelectorAll('#ant option')].map(o=>o.textContent)`);T('a copia aparece com o nome de antes',L.length===1&&L[0].endsWith(a),[L,a]);await shot('lista');
 T('cabe na janela',await js(`(()=>{const s=document.querySelector('#ant'),r=s.getBoundingClientRect();return r.bottom<innerHeight&&r.height>100;})()`));
 await btn('Abrir este');T('pergunta o slot',await until(`document.querySelector('#sd')`));await btn('Gravar e abrir');T('voltou',await until(`APP.ped.p&&APP.ped.p.name===${J(a)}&&!APP.ped.busy`,40000),await nome());await idle();T('volume de antes',await js('APP.ped.p.pvol')===va);
 T('a versao trocada agora tambem ficou guardada',await js(`PACOTE.copias.lista().then(l=>l.length)`)===2);
 // IR: primeira gravacao tem prova (nome novo); o envio seguinte se perde no caminho
 const onda=(()=>{const n=2048,b=Buffer.alloc(44+n*2);b.write('RIFF');b.writeUInt32LE(36+n*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(44100,24);b.writeUInt32LE(88200,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)b.writeInt16LE(Math.round(20000*Math.exp(-i/90)*Math.cos(i/3)),44+2*i);return b.toString('base64');})();
 const poe=()=>js(`(window.__r=null,APP.KIND.ir.put(6,new File([Uint8Array.from(atob('${onda}'),c=>c.charCodeAt(0))],'Caixa.wav'),'Caixa').then(r=>{window.__r=r||'nada';},e=>{window.__r='erro '+e.message;}),0)`);
 await js('(__t=[],0)').catch(()=>0);await js(`(window.__t=[],new MutationObserver(l=>l.forEach(x=>x.addedNodes.forEach(n=>__t.push(n.textContent)))).observe(document.querySelector('#toast'),{childList:true}),0)`);
 await poe();T('IR novo: grava',await until('window.__r',30000)&&await js('__r')==='Caixa',await js('__r'));T('IR novo: diz gravado',await js(`__t.some(t=>/IR gravado/.test(t))`),await js('__t'));
 await js(`(()=>{window.__t.length=0;const l=APP.ped.link;window.__s=l.irSend;l.irSend=async()=>1;const q=l.irSlot;l.irSlot=async function(...a){const r=await q.apply(this,a);r.checksum=0;return r;};})()`);
 await poe();T('envio perdido: pede para ouvir',await until(`/Confira o som/.test((document.querySelector('#ov')||{}).innerText||'')`,30000));await shot('sem_prova');T('envio perdido: nao diz gravado',!(await js(`__t.some(t=>/IR gravado/.test(t))`)));await js(`document.querySelector('#ov .ft button').click()`);await until('window.__r');
 X.fim();})().catch(e=>{console.log(e.stack);process.exit(2);});
