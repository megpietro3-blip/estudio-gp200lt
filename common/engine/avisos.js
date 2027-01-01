(function(root){
  'use strict';
  function criar(log=(...args)=>console.warn(...args), agora=Date.now){
    const recentes=new Map();
    let exibir=null;
    return {
      configurar(toast){ exibir=toast; },
      erro(mensagem,erro){
        const t=agora();
        if(recentes.has(mensagem)&&t-recentes.get(mensagem)<10000) return;
        recentes.set(mensagem,t);
        log(mensagem,erro);
        if(exibir) exibir(mensagem,true);
      }
    };
  }
  if(typeof module==='object'&&module.exports) module.exports=criar;
  else root.AVISOS=criar();
})(globalThis);
