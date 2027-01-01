const model=process.argv[2]||'gp8';
(async()=>{
  const {js,T,fim}=await require('./uibase')(model,false,'avisos');
  const result=await js('('+function(){
    const previous=Storage.prototype.setItem;
    const warn=console.warn;
    let logs=0;
    console.warn=(message)=>{ if(message.includes('3D')) logs++; };
    Storage.prototype.setItem=()=>{ throw new DOMException('Teste de escrita','QuotaExceededError'); };
    try{
      PALCO.liga(false);
      PALCO.liga(false);
      return {logs,notice:document.querySelector('#toast').textContent.includes('3D')};
    }finally{
      Storage.prototype.setItem=previous;
      console.warn=warn;
    }
  }+')()');
  T('erro visível sem interromper',result.notice);
  T('registro sem repetir o mesmo erro',result.logs===1);
  fim();
})();
