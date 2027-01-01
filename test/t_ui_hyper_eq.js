// Mede os controles da tela renderizada, com MIDI simulado.
const model=process.argv[2]||'gp8';
(async()=>{
  const {js,T,m,fim}=await require('./uibase')(model,false,'hyper_eq');
  await js("APP.disconnect();");
  if(model==='lt-offline'){
    const data=[0,0,4,0,0,0,m.cur,0,...m.live];
    await js('APP.ped.p=APP.C.parseData(Uint8Array.from('+JSON.stringify(data)+'));');
  }
  for(const tri of [false,true]){
    const info=await js(`((async()=>{
      const {ped,cat,S}=APP;
      const m=cat.model(6,5), block=ped.p.blocks[6];
      block.id=cat.enc(6,6,m.i); block.fl[10]=100; S.sel=6;
      PALCO.ok=()=>${tri}; PALCO.mostra=()=>{};
      ped.emit('change'); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const panel=document.querySelector(${tri}?'#art':'#art .pan');
      const fields=[...document.querySelectorAll('#knobs .sl input[type=text]')];
      if(!panel)return {count:fields.length,inside:false, info:ped.info(6).m?.n, markup:document.querySelector('#art').className};
      const p=panel.getBoundingClientRect();
      return {count:fields.length,inside:fields.every(e=>{
        const r=e.getBoundingClientRect();
        return r.width>0&&r.left>=p.left&&r.right<=p.right&&r.top>=p.top&&r.bottom<=p.bottom;
      }),volume:fields.at(-1)?.value};
    }))()`);
    T('Hyper EQ '+(tri?'3D':'2D'),info.count===11&&info.inside&&parseFloat(info.volume)===100,info);
  }
  fim();
})();
