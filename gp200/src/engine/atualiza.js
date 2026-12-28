/* atualiza.js - avisa que saiu versao nova e troca o conteudo do programa quando a pessoa clica. So no Windows: no Mac quem faz isso e o abridor. */
(function(root){'use strict';
root.GPUP={
  /** o: {ver, dlg, toast, leave, disconnect, post, esc, box} */
  start(o){
    const b=document.createElement('button'); b.id='b-up'; b.className='hidden'; b.style.cssText='background:#0f7f76;color:#fff'; o.box.prepend(b); let last=null;
    const look=async()=>{ let r; try{ r=await (await fetch('/api/update')).json(); }catch(e){ r={err:'sem resposta'}; } last=r; const up=!!r.nova; b.classList.toggle('hidden',!up); if(up){ b.textContent='Atualizar para '+r.nova; b.title='Saiu uma versão nova do programa'; } return r; };
    b.onclick=async()=>{ const r=last; if(!r||!r.nova) return;
      if(!r.pode){ if(await o.dlg({small:true,title:'Versão '+r.nova,html:'<p>Esta versão mudou uma parte do programa que não dá para trocar daqui. Baixe o arquivo novo na página do projeto e use no lugar deste.</p>',buttons:[['Agora não',null],['Abrir a página',1,'pri']]})) o.post('/api/site').catch(()=>0); return; }
      if(!await o.dlg({small:true,title:'Atualizar para a versão '+r.nova,html:'<p>Você está na '+o.esc(r.atual)+'. O programa baixa a versão nova do nosso GitHub, confere o arquivo e recarrega a janela. Seus presets e ajustes ficam como estão.</p><p class="mut">Isto atualiza o programa do computador. Não mexe no firmware da pedaleira.</p>',buttons:[['Agora não',null],['Atualizar',1,'pri']]})||!await o.leave()) return;
      b.disabled=true; b.textContent='Baixando…'; let q; try{ q=await o.post('/api/update'); }catch(e){ q={}; } if(q.ok){ o.disconnect(); location.reload(); return; }
      b.disabled=false; b.textContent='Atualizar para '+r.nova; o.toast('Não atualizou: '+(q.err||'sem resposta')+'. O programa continua na versão '+r.atual+'.',true); };
    fetch('/api/ok',{method:'POST',headers:{'X-Token':o.token||''}}).catch(()=>0);
    setTimeout(look,1500); return {look,button:b}; } };
})(self);
