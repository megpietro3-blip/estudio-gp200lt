// Pedidos de inscrito (2.28): tabela dos CTRL com o efeito real, Limpar patch com Desfazer de uma vez, envio e retorno do FX loop arrastados.  uso: node t_ui_patch.js lt|gp8 [exe]
const V=process.argv[2]||'gp8';(async()=>{const X=await require('./uibase.js')(V,process.argv.includes('exe'),'patch'),{T,js,until,idle,click,btn,shot,sleep}=X;
const cheios=`APP.ped.p.blocks.map((b,k)=>{const x=APP.ped.info(k);return x.d&&!x.none?k:-1;}).filter(k=>k>=0)`, ids=`APP.ped.p.blocks.map(b=>b.id>>>0).join()`;
if(await js('APP.ped.dirty'))await js('APP.ped.select(0)');await idle();
// CTRL: cada coluna diz o efeito que esta no bloco e a posicao dele
await click('#b-set');T('CTRL mostra o efeito real do bloco',await until(`[...document.querySelectorAll('.ct th small')].some(s=>/º · /.test(s.textContent)&&!/^\\d+º · (Vazio|\\?)$/.test(s.textContent))`,5000),await js(`[...document.querySelectorAll('.ct th small')].map(s=>s.textContent)`));
await shot('1_ctrl');await js(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);await sleep(300);if(await js(`!document.querySelector('#ov').classList.contains('hidden')`))await js(`[...document.querySelectorAll('#ov .ft button')].pop().click()`);await sleep(300);
// Limpar patch
const antes=await js(ids), n0=(await js(cheios)).length;T('o preset tem efeitos para limpar',n0>0,n0);
await click('#h-lim');T('pede confirmacao',await until(`/Limpar o patch/.test(document.querySelector('#ov').innerText)`,4000));await btn('Cancelar');await sleep(300);T('Cancelar nao mexe',await js(ids)===antes);
await click('#h-lim');await until(`/Limpar o patch/.test(document.querySelector('#ov').innerText)`,4000);await btn('Limpar');
const grava=`(k=>!!(APP.ped.needsSave&&APP.ped.needsSave(k,k,APP.ped.cat.count(k))))`;
T('Limpar deixa vazios todos os blocos que nao pedem gravacao',await until(`${cheios}.filter(k=>!${grava}(k)).length===0&&!APP.HIST?.ocupado`,30000),await js(cheios));
T('nao abre o aviso de gravar o preset',await js(`!/gravando o preset/.test(document.querySelector('#ov').classList.contains('hidden')?'':document.querySelector('#ov').innerText)`));await idle();await sleep(800);await shot('2_limpo');
await click('#h-des');T('um Desfazer volta tudo',await until(`${ids}===${JSON.stringify(antes)}`,40000),[await js(ids),antes]);await idle();await sleep(800);
// FX loop: arrasta o envio para antes do 3o bloco e o retorno para o fim
const fx=()=>js('[APP.ped.p.fx.p1,APP.ped.p.fx.p2]'),f0=await fx(),solta=(q,alvo)=>js(`(()=>{const d=new DataTransfer(),s=document.querySelector('#chain [data-fx="${q}"]'),a=document.querySelector(${JSON.stringify(alvo)});if(!s||!a)return false;s.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:d}));a.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:d}));a.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:d}));return true;})()`);
if(await js(`document.querySelectorAll('#chain .lane').length>1`)){T('com A/B ligado nao aparece marcador para arrastar',await js(`!document.querySelector('#chain [data-fx]')`));console.log('A/B ligado neste preset: envio e retorno ficam nos Ajustes do preset');return X.fim();}
const alvo=f0[0]===2?3:2;T('envio arrastado',await solta('p1','#chain .bk[data-i="'+alvo+'"] .ic'));T('envio no lugar novo',await until(`APP.ped.p.fx.p1===${alvo}`,5000),await fx());
T('retorno arrastado para o fim',await solta('p2','#chain .fxfim'));T('retorno no fim',await until(`APP.ped.p.fx.p2===APP.ped.p.chain.length`,5000),await fx());await idle();await sleep(800);await shot('3_fx');
await click('#h-des');await idle();await sleep(800);await click('#h-des');T('Desfazer volta o FX loop',await until(`APP.ped.p.fx.p1===${f0[0]}&&APP.ped.p.fx.p2===${f0[1]}`,15000),[await fx(),f0]);
X.fim();})();
