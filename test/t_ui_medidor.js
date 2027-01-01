// Medidor de entrada e saida no rodape.  uso: node t_ui_medidor.js lt|gp8|velho [exe]. lt = firmware emulado (LTBIN); gp8 = simulada com o firmware novo; velho = simulada sem isto
const V=process.argv[2]||'gp8',EXE=process.argv[3]==='exe',base=require('./uibase.js');
(async()=>{const K=await base(V==='velho'?'gp8':V,EXE,'medidor',V==='gp8'?{flags:0xF201FFF}:V==='velho'?{flags:0x7201FFF}:{}),{T,js,until,idle,shot,fim,sleep,m}=K,LT=V==='lt';
 const some=()=>js("getComputedStyle(document.querySelector('#vu')).display==='none'"),larg=k=>js(`parseFloat(document.querySelector('[data-vu=${k}] b').style.width)||0`),txt=k=>js(`document.querySelector('[data-vt=${k}]').textContent`);
 if(V==='velho'){T('firmware antigo: sem medidor',await some());await sleep(500);T('nada foi perguntado',!m.medido);return fim();}
 T('aparece',!(await some()));const antes=await js('APP.ped.dirty');
 if(LT){await js("(window.__m=0,APP.ped.on('pico',()=>{__m++;}),0)");T('a pedaleira responde',await until('__m>1',30000));T('silencio sem numero',await txt('e')===''||/dB/.test(await txt('e')),await txt('e'));}
 else{m.pico=[.5,.25,.1];T('entrada -6 dB',await until("document.querySelector('[data-vt=e]').textContent==='−6 dB'",5000),await txt('e'));T('saida pega o lado mais alto',await until("document.querySelector('[data-vt=s]').textContent==='−12 dB'",3000),await txt('s'));T('barra na altura',Math.abs(await larg('e')-90)<1&&Math.abs(await larg('s')-80)<1,[await larg('e'),await larg('s')]);await shot('normal');
  m.pico=[.5,1.3,1.3];T('avisa quando estoura',await until("document.querySelector('[data-vt=s]').textContent==='Estourou'",3000));T('so a saida fica vermelha',await js("document.querySelector('[data-vu=s]').classList.contains('cheio')&&!document.querySelector('[data-vu=e]').classList.contains('cheio')"));await shot('estourou');
  m.pico=[0,0,0];T('o aviso sai sozinho',await until("document.querySelector('[data-vt=s]').textContent===''",6000),await txt('s'));
  m.pico=[NaN,Infinity,-1];await sleep(400);T('valor estragado nao quebra',/Estourou|dB|^$/.test(await txt('s')),await txt('s'));}
 await js("(()=>{const p=APP.ped;p.live=false;p.emit('state');p._adoptAll(p.p)})()");
 T('volta ao adotar o patch depois da escrita',!(await some()));
 T('nao suja o preset',(await js('APP.ped.dirty'))===antes);
 await js("document.querySelector('#vu-b').click()");await idle();const n=LT?await js('__m'):m.medido;await sleep(700);T('parado nao pergunta',(LT?await js('__m'):m.medido)===n);T('some a barra e fica o botao',await js("getComputedStyle(document.querySelector('[data-vu=e]')).display==='none'&&document.querySelector('#vu-b').textContent==='Medir volume'"));await shot('parado');
 await js("document.querySelector('#vu-b').click()");T('volta a medir',await until(LT?'__m>'+n:`(${n},true)`,8000)&&(LT||(await sleep(500),m.medido>n)));
 if(!LT){const t0=m.medido;await sleep(2000);const r=(m.medido-t0)/2;T('no maximo 12 perguntas por segundo',r<=12,r);T('um pedido por vez nao trava os knobs',await js("(async()=>{const t=performance.now();await APP.ped.lerLuz();return performance.now()-t<1500;})()"));}
 if(!LT){
   await js("APP.ped.ab()||document.querySelector('#ab-on').click()");await idle();
   T('cadeia A/B ligada',await js("document.querySelector('#ab-on').classList.contains('on')"),await js('[APP.ped.abOk,APP.ped.ab(),APP.ped.p.fx]'));
   await js("APP.ped.setAB({...APP.ped.ab(),blend:10})");await idle();
   const count=m.medido;await sleep(700);
   T('medidor visível e recebendo após A/B',!await some()&&m.medido>count);
 }
 fim();})();
