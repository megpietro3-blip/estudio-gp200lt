/* painel.js - cor da luz de cada chave e tela de palco, guardadas na propria pedaleira (mensagem 0x1003 versao 5). Sem DOM. Igual nos dois programas.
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
function resposta(k,x,op,tag){ const m=M(k); if(x.length!==16||x[0]!==V||x[1]!==op||x[2]!==tag) return undefined; const cor=[...x.slice(4,4+m.n)].map(m.vem); return {st:x[3],cor:cor.every(c=>c>=0&&c<=FABRICA)?cor:null, palco:x[12]===1}; }
/** Liga ou desliga a tela de palco (nome do preset e cena bem grandes na tela inicial). */
function palco(tag,liga){ const v=ler(tag); v[1]=2; v[12]=liga?1:0; return v; }
/** O que pode sair do programa: leitura com tudo zerado, ou troca so com cores validas. */
function pode(k,v){ const m=M(k); if(v.length!==16||v[0]!==V||v[1]>2||v[3]) return false; if(v[1]===2) return v[12]<2&&v.every((c,i)=>i<3||i===12||!c); for(let i=4;i<16;i++) if(v[1]&&i<4+m.n?v[i]>FABRICA:v[i]) return false; return true; }
/** Tabela para a tela de ajustes. null = o firmware da pedaleira ainda nao tem isto. */
function html(cor,versao){ const t='<h4>Cor da luz de cada chave</h4>'; if(!cor) return t+'<p class="mut">Para escolher a cor, instale o nosso firmware '+versao+' na pedaleira (botão <b>Firmware</b>).</p>';
  const L=NOMES.map((n,i)=>[i,n]), op=c=>L.map(([i,n])=>'<option value="'+i+'" '+(i===c?'selected':'')+'>'+n+'</option>').join('');
  return t+'<table>'+cor.map((c,i)=>'<tr><td>Chave '+(i+1)+'</td><td><i style="display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:9px;vertical-align:-2px;border:1px solid #8a8178;background:'+(TOM[c]||'conic-gradient(#ff3b30,#ffd60a,#2fd158,#28e0e0,#3b82ff,#ff3bd4,#ff3b30)')+'"></i><select data-luz="'+i+'">'+op(c)+'</select></td></tr>').join('')+'<tr><td>Todas de uma vez</td><td><select data-luz="t"><option value="" selected>Escolher…</option>'+L.map(([i,n])=>'<option value="'+i+'">'+n+'</option>').join('')+'</select></td></tr></table><p class="mut">A luz acende na cor escolhida quando a função da chave está ligada. “Apagada” deixa a chave sempre sem luz.</p>'; }
const htmlPalco=(liga,versao)=>'<h4>Tela de palco</h4><p class="mut">Troca a tela inicial da pedaleira pelo número, o nome do preset e a cena, bem grandes, para ler em pé no palco. Fica guardada na pedaleira.</p>'+(liga===null?'<p class="mut">Para usar, instale o nosso firmware '+versao+' na pedaleira (botão <b>Firmware</b>).</p>':'<div class="row"><label>Tela de palco</label><select data-palco="1"><option value="0">Desligada</option><option value="1"'+(liga?' selected':'')+'>Ligada</option></select></div>');
return {TIPO,FABRICA,NOMES,ler,trocar,resposta,pode,html,palco,htmlPalco,quantas:k=>M(k).n};
});
