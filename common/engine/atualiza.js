/* atualiza.js - avisa que saiu versao nova e troca o programa quando a pessoa clica. So no Windows: no Mac quem faz isso e o abridor.
   Ate a 2.16 o .exe so sabia trocar a tela: ficava antigo por baixo, sem as funcoes novas. r.exe e a versao do .exe; quem nao responde isso e um desses. */
(function(root){'use strict';
const menor=(a,b)=>{ const [x,y]=[a,b].map(v=>v.split('.').map(Number)); return x[0]-y[0]||x[1]-y[1]; };
root.GPUP={
  /** o: {ver, dlg, toast, leave, disconnect, post, esc, box} */
  start(o){
    const b=document.createElement('button'); b.id='b-up'; b.className='hidden pri'; o.box.prepend(b); let last=null;
    const rotulo=r=>r.nova?'Atualizar para '+r.nova:'Completar atualização';
    const look=async()=>{ let r; try{ r=await (await fetch('/api/update')).json(); }catch(e){ r={err:'sem resposta'}; } last=r; r.velho=!!r.atual&&!r.exe; r.meio=r.velho||!!r.exe&&menor(r.exe,r.atual)<0;
      const up=!!r.nova||r.meio; b.classList.toggle('hidden',!up); if(up){ b.textContent=rotulo(r); b.title=r.nova?'Saiu uma versão nova do programa':'A tela está atualizada, mas o arquivo do programa ainda é antigo'; } return r; };
    const baixar=async r=>{ if(await o.dlg({small:true,title:'Baixe o programa uma última vez',html:'<p>A sua tela já é nova, mas o arquivo do programa (.exe) ainda é antigo. Por isso algumas funções, como abrir plugins, ficam desligadas.</p><p>Na página que vai abrir, baixe o arquivo <b>Windows</b> da sua pedaleira, feche este programa e abra o arquivo novo. Seus presets e ajustes continuam.</p><p class="mut">Depois disso, o botão de atualizar troca o programa inteiro sozinho.</p>',buttons:[['Agora não',null],['Abrir a página',1,'pri']]})) o.post('/api/site').catch(()=>0); };
    b.onclick=async()=>{ const r=last; if(!r||!r.nova&&!r.meio) return; if(r.velho&&(!r.nova||!r.pode)) return baixar(r);
      const v=r.nova||r.atual; if(!await o.dlg({small:true,title:'Atualizar para a versão '+v,html:'<p>O programa baixa a versão nova do nosso GitHub, confere o arquivo e abre de novo sozinho. Seus presets e ajustes ficam como estão.</p><p class="mut">Isto atualiza o programa do computador. Não mexe no firmware da pedaleira.</p>',buttons:[['Agora não',null],['Atualizar',1,'pri']]})||!await o.leave()) return;
      b.disabled=true; b.textContent='Baixando…'; let q={};
      if(!r.velho){ try{ q=await o.post('/api/programa'); }catch(e){ q={}; } if(q.ok){ b.textContent='Abrindo de novo…'; o.disconnect(); return; } }
      const err=q.err; if(r.nova&&r.pode){ try{ q=await o.post('/api/update'); }catch(e){ q={}; } if(q.ok){ o.disconnect(); location.reload(); return; } }
      b.disabled=false; b.textContent=rotulo(r); o.toast('Não atualizou: '+(err||q.err||'sem resposta')+'. O programa continua na versão '+r.atual+'.',true); };
    fetch('/api/ok',{method:'POST',headers:{'X-Token':o.token||''}}).catch(()=>0);
    setTimeout(look,1500); return {look,button:b,baixar}; } };
})(self);
