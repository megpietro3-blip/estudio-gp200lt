// Tela "Chaves": cor da luz de cada footswitch.  uso: node t_ui_luz.js lt|gp8|velho [exe]. lt = firmware emulado (LTBIN); gp8 = simulada com o firmware novo; velho = simulada sem isto
const V=process.argv[2]||'gp8',EXE=process.argv[3]==='exe',base=require('./uibase.js');
(async()=>{const K=await base(V==='velho'?'gp8':V,EXE,'luz',V==='gp8'?{flags:0x7201FFF}:V==='velho'?{flags:0x3201FFF}:{}),{T,js,until,idle,set,shot,fim}=K,LT=V==='lt',n=LT?4:8;
 const abre=async()=>{await js("document.querySelector('#b-glob').click()");await until("document.querySelector('[data-t=fs]')",30000);await js("document.querySelector('[data-t=fs]').click()");await idle();},cor=()=>js("[...document.querySelectorAll('[data-luz]')].slice(0,-1).map(x=>+x.value)");
 await js("document.querySelector('#b-fw').click()");T('aviso do firmware',await until(V==='velho'?"/está com o nosso firmware 2\\.8\\. O novo traz/.test(document.querySelector('#ov').innerText)":"/já está com o (nosso )?firmware 2\\.11/.test(document.querySelector('#ov').innerText)",20000),await js("document.querySelector('#ov').innerText"));await js("[...document.querySelectorAll('#ov .ft button')].find(b=>b.textContent==='Fechar').click()");await idle();
 const antes=await js('APP.ped.dirty');if(process.env.ESPERA)await js('APP.ped.o.abMs='+process.env.ESPERA);
 await abre();await js("document.querySelector('[data-t=io]').click()");await idle();const pal=()=>js("(document.querySelector('[data-palco]')||{}).value");
 if(V==='velho')T('palco pede o firmware novo',await js("document.querySelector('#gb').textContent.includes('Tela de palco')")&&await pal()==null);
 else{T('palco comeca desligado',await pal()==='0');await set('[data-palco]',1);await idle();T('liga o palco',await pal()==='1'&&await js('APP.ped.palco')===true);await shot('palco');await js('APP.ped.lerLuz()');T('palco ficou na pedaleira',await js('APP.ped.palco')===true);await set('[data-palco]',0);await idle();T('desliga o palco',await js('APP.ped.palco')===false);await set('[data-palco]',1);await idle();}
 await js("document.querySelector('[data-t=fs]').click()");await idle();const txt=await js("document.querySelector('#gb').textContent");T('mostra a cor',txt.includes('Cor da luz de cada chave'));
 if(V==='velho'){T('pede o firmware novo',txt.includes('2.11')&&!(await cor()).length);T('nada foi perguntado',!K.m.log.some(f=>f[8]===0x11&&f[13]===0&&f[14]===3&&f[15]===1&&f[16]===0));return fim();}
 const pad=LT?0:8;T('padrao de cada pedaleira',(await cor()).join()===Array(n).fill(pad).join(),await cor());await shot('padrao');
 await set('[data-luz="0"]',4);await idle();T('muda so a chave 1',(await cor()).join()===[4,...Array(n-1).fill(pad)].join(),[await cor(),await js('__t')]);
 await set('[data-luz="2"]',0);await set('[data-luz="1"]',8);await idle();if((await cor())[1]!==8){await set('[data-luz="1"]',8);await idle();}
 const quer=[4,8,0,...Array(n-3).fill(pad)];T('original e apagada',(await cor()).join()===quer.join(),await cor());await shot('mudou');
 const lido=await js('APP.ped.lerLuz()');T('ficou na pedaleira',lido&&lido.join()===quer.join(),lido);
 if(!LT)T('no formato da GP-200',K.m.luz.join()===quer.map(c=>c===8?0:c+1).join(),K.m.luz);
 await set('[data-luz="t"]',0);await idle();T('todas de uma vez',(await cor()).every(c=>c===0),await cor());T('trocar cor nao mexe no palco',await js('APP.ped.palco')===true);
 T('trava recusa cor errada',await js(`(async()=>{try{await APP.ped.trocarLuz(Array(${n}).fill(9));return false;}catch(e){return true;}})()`));
 T('preset continua igual',await js('APP.ped.dirty')===antes);fim();})();
