/* painel.js - cor da luz de cada chave e tela de palco, guardadas na propria pedaleira (mensagem 0x1003 versao 5). Igual nos dois programas. So medidor() mexe na tela.
   No programa uma cor e sempre: 0 = apagada, 1 a 7 = cor, 8 = a cor original. Cada pedaleira guarda do seu jeito (ver firmware/lt-painel e firmware/gp200-painel). */
(function(root,f){ if(typeof module==='object'&&module.exports) module.exports=f(); else root.PAINEL=f(); })(typeof self!=='undefined'?self:this,function(){
'use strict';
const TIPO=0x1003, V=5, FABRICA=8;
const NOMES=['Apagada','Vermelho','Verde','Amarelo','Azul','Magenta','Ciano','Branco','Cor original'], TOM=['#151312','#ff3b30','#2fd158','#ffd60a','#3b82ff','#ff3bd4','#28e0e0','#ffffff',''];
/** gp: a GP-200 comum guarda 0 = original, 1 = apagada, 2 a 8 = cor. */
const MODELO={ lt:{n:4,vai:c=>c,vem:x=>x}, gp:{n:8,vai:c=>c===FABRICA?0:c+1,vem:x=>x?x-1:FABRICA} };
const M=k=>{ const m=MODELO[k]; if(!m) throw Error('pedaleira desconhecida'); return m; };
const ler=tag=>{ const v=new Uint8Array(16); v[0]=V; v[2]=tag; return v; };
function trocar(k,tag,cor){ const m=M(k); if(!Array.isArray(cor)||cor.length!==m.n||!cor.every(c=>Number.isInteger(c)&&c>=0&&c<=FABRICA)) throw Error('cor inválida'); const v=ler(tag); v[1]=1; cor.forEach((c,i)=>{ v[4+i]=m.vai(c); }); return v; }
/** Resposta da pedaleira; undefined se nao for a deste pedido. */
function resposta(k,x,op,tag){ const m=M(k); if(x.length!==16||x[0]!==V||x[1]!==op||x[2]!==tag) return undefined; const cor=[...x.slice(4,4+m.n)].map(m.vem); return {st:x[3],cor:cor.every(c=>c>=0&&c<=FABRICA)?cor:null, palco:x[12]===1, tempo:k==='lt'&&x[9]===1}; }
/** Liga ou desliga a tela de palco (nome do preset e cena bem grandes na tela inicial). */
function palco(tag,liga){ const v=ler(tag); v[1]=2; v[12]=liga?1:0; return v; }
/** So na GP-200LT, firmware 2.18: tempo global, o BPM do tap vale em todos os presets. A resposta traz o estado no 10o byte. */
function tempo(tag,liga){ const v=ler(tag); v[1]=4; v[12]=liga?1:0; return v; }
/** Pergunta o pico do som desde a ultima vez (firmware 2.12). A pedaleira so mede enquanto alguem pergunta. */
const medir=tag=>{ const v=ler(tag); v[1]=3; return v; };
/** {e, l, r}: maior valor na entrada e nas duas saidas; 1 = limite. null = este firmware nao mede; undefined = nao e a resposta deste pedido. */
function pico(x,tag){ if(x.length!==16||x[0]!==V||x[1]!==3||x[2]!==tag) return undefined; if(x[3]) return null; const d=new DataView(Uint8Array.from(x).buffer), f=i=>{ const a=d.getFloat32(4+4*i,true); return a>=0&&a<1e6?a:a>=1e6?1e6:0; }; return {e:f(0),l:f(1),r:f(2)}; }
/** Medidor de entrada e saida no rodape. ouvindo() = pode perguntar agora. */
function medidor({ped,$,ls,ouvindo}){ const b=$('vu'), L=[['e','Entrada'],['s','Saída']]; let liga=ls.get('vu',1)!==0, cheio={e:0,s:0}, topo={e:[-99,0],s:[-99,0]};
  HTMLUI.montar(b, L.map(([k,n])=>'<span>'+n+'</span><i data-vu="'+k+'"><b></b><u></u></i><em data-vt="'+k+'"></em>').join('')+'<button id="vu-b"></button>'); const bt=$('vu-b'), q=(a,k)=>b.querySelector('['+a+'="'+k+'"]'), pct=v=>Math.max(0,Math.min(100,(v+60)/.6));
  function estado(){ b.classList.toggle('hidden',!ped.isLive||!ped.temMedidor); b.classList.toggle('para',!liga); bt.textContent=liga?'Parar':'Medir volume'; bt.title='Mostra o volume que entra da guitarra e o que sai da pedaleira. Vermelho = passou do limite e distorce'; }
  function poe(m){ const t=Date.now(); for(const [k] of L){ const a=k==='e'?m.e:Math.max(m.l,m.r), v=a>0?20*Math.log10(a):-99; if(a>=.99) cheio[k]=t; if(v>=topo[k][0]||t-topo[k][1]>1500) topo[k]=[v,t]; const i=q('data-vu',k), r=t-cheio[k]<2000; i.classList.toggle('cheio',r); i.querySelector('b').style.width=pct(v)+'%'; i.querySelector('u').style.left=pct(topo[k][0])+'%'; q('data-vt',k).textContent=r?'Estourou':topo[k][0]<-60?'':topo[k][0].toFixed(0).replace('-','−')+' dB'; } }
  bt.onclick=()=>{ liga=!liga; ls.set('vu',liga?1:0); poe({e:0,l:0,r:0}); estado(); }; ped.on('pico',poe).on('state',estado).on('change',estado); estado();
  setInterval(()=>{ if(liga&&ouvindo()) ped.medPoll(); },100); return {estado,poe}; }
/** O que pode sair do programa: leituras com tudo zerado, ou troca so com cores validas. */
function pode(k,v){ const m=M(k); if(v.length!==16||v[0]!==V||v[1]>4||v[3]||(v[1]===4&&k!=='lt')) return false; if(v[1]===2||v[1]===4) return v[12]<2&&v.every((c,i)=>i<3||i===12||!c); for(let i=4;i<16;i++) if(v[1]===1&&i<4+m.n?v[i]>FABRICA:v[i]) return false; return true; }

/** Cor pela funcao da chave (o que ela faz ao pisar), nao pela chave. A pedaleira guarda cor por
    chave; quem traduz funcao -> cor e o programa, ao aplicar. Categorias e cor de fabrica de cada uma
    (0 apagada, 1 a 7 cor, 8 original, como no resto deste arquivo). */
const CATEGORIAS=[
  {id:'boost',nome:'Boost, drive e amp',pad:1},
  {id:'ambiencia',nome:'Ambiência (delay e reverb)',pad:4},
  {id:'modulacao',nome:'Modulação e wah',pad:5},
  {id:'cena',nome:'Cena',pad:6},
  {id:'tempo',nome:'Tempo (TAP, looper, bateria)',pad:3},
  {id:'preset',nome:'Banco e preset',pad:2},
  {id:'mista',nome:'CTRL com funções misturadas',pad:8},
  {id:'outra',nome:'Outra função',pad:8}];
const FAM_CAT={0:'boost',2:'boost',3:'boost',10:'boost',11:'boost',8:'ambiencia',9:'ambiencia',1:'modulacao',7:'modulacao'};
/** Categoria da funcao fn. ctrl = os 8 CTRL do preset aberto ({mask}); fams[k] = familia do bloco k
    (0 PRE, 1 WAH, 2 DST, 3 AMP, 7 MOD, 8 DLY, 9 RVB, 10 VOL, 11 NAM) ou null se vazio/desconhecido. */
function categoria(fn,ctrl,fams){
  const ci=fn>=1&&fn<=4?fn-1:fn>=23&&fn<=26?fn-19:-1;
  if(ci>=0){
    const mask=ctrl&&ctrl[ci]?ctrl[ci].mask>>>0:0, cats=new Set();
    for(let k=0;k<11;k++) if(mask>>>k&1&&fams&&FAM_CAT[fams[k]]) cats.add(FAM_CAT[fams[k]]);
    return cats.size===1?[...cats][0]:cats.size>1?'mista':'outra';
  }
  if(fn>=27&&fn<=30||fn>=47&&fn<=50) return 'cena';
  if(fn===5||fn===6||fn===8||fn===18||fn===19) return 'tempo';
  if(fn>=9&&fn<=17) return 'preset';
  return 'outra';
}
/** Cores das chaves a partir das funcoes ao pisar. escolha = {categoria: cor}; o que faltar ou
    estiver fora de 0..8 usa a cor de fabrica da categoria. */
function coresPorFuncao(fns,ctrl,fams,escolha){
  return (fns||[]).map(fn=>{
    const cat=categoria(fn,ctrl,fams), c=escolha&&escolha[cat];
    return Number.isInteger(c)&&c>=0&&c<=FABRICA?c:CATEGORIAS.find(x=>x.id===cat).pad;
  });
}
/** Tabela para a tela de ajustes. null = o firmware da pedaleira ainda nao tem isto. */
function html(cor,versao){ const t='<h4>Cor da luz de cada chave</h4>'; if(!cor) return t+'<p class="mut">Para escolher a cor, instale o nosso firmware '+versao+' na pedaleira (botão <b>Firmware</b>).</p>';
  const L=NOMES.map((n,i)=>[i,n]), op=c=>L.map(([i,n])=>'<option value="'+i+'" '+(i===c?'selected':'')+'>'+n+'</option>').join('');
  return t+'<table>'+cor.map((c,i)=>'<tr><td>Chave '+(i+1)+'</td><td><i style="display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:9px;vertical-align:-2px;border:1px solid #8a8178;background:'+(TOM[c]||'conic-gradient(#ff3b30,#ffd60a,#2fd158,#28e0e0,#3b82ff,#ff3bd4,#ff3b30)')+'"></i><select data-luz="'+i+'">'+op(c)+'</select></td></tr>').join('')+'<tr><td>Todas de uma vez</td><td><select data-luz="t"><option value="" selected>Escolher…</option>'+L.map(([i,n])=>'<option value="'+i+'">'+n+'</option>').join('')+'</select></td></tr></table><p class="mut">A luz acende na cor escolhida quando a função da chave está ligada. “Apagada” deixa a chave sempre sem luz.</p>'; }
const htmlPalco=(liga,versao)=>'<h4>Tela de palco</h4><p class="mut">Troca a tela inicial da pedaleira pelo número, o nome do preset e a cena, bem grandes, para ler em pé no palco. Fica guardada na pedaleira.</p>'+(liga===null?'<p class="mut">Para usar, instale o nosso firmware '+versao+' na pedaleira (botão <b>Firmware</b>).</p>':'<div class="row"><label>Tela de palco</label><select data-palco="1"><option value="0">Desligada</option><option value="1"'+(liga?' selected':'')+'>Ligada</option></select></div>');
const htmlTempo=(liga,versao)=>'<h4>Tempo global</h4><p class="mut">Ligado, o BPM que você der no tap, no knob ou aqui no programa continua valendo quando você troca de preset. O delay sincronizado acompanha. Desligado, cada preset usa o tempo gravado nele. Fica guardado na pedaleira.</p>'+(liga===null?'<p class="mut">Para usar, instale o nosso firmware '+versao+' na pedaleira (botão <b>Firmware</b>).</p>':'<div class="row"><label>Tempo global</label><select data-tempo="1"><option value="0">Desligado</option><option value="1"'+(liga?' selected':'')+'>Ligado</option></select></div>');
return {TIPO,FABRICA,NOMES,CATEGORIAS,categoria,coresPorFuncao,medir,pico,medidor,ler,trocar,resposta,pode,html,palco,htmlPalco,tempo,htmlTempo,quantas:k=>M(k).n};
});
