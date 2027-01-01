const model=process.argv[2]||'gp8';
(async()=>{
  const {js,T,fim}=await require('./uibase')(model,false,'html');
  const checks=await js('('+function(){
    const host=document.createElement('div');
    const text='<b>texto</b> & "aspas"';
    HTMLUI.montar(host,['<p title="','">','</p>'],text,text);
    const p=host.firstChild;
    const escaped=p.textContent===text&&p.title===text&&p.children.length===0;
    HTMLUI.montar(host,'<script></script><a href="data:text/plain,teste" onmouseover="">texto</a><svg><circle r="3"></circle></svg>');
    const filtered=!host.querySelector('script')&&!host.querySelector('a').hasAttribute('href')&&!host.querySelector('a').hasAttribute('onmouseover');
    const svg=host.querySelector('circle').namespaceURI==='http://www.w3.org/2000/svg';
    const table=document.createElement('table');
    HTMLUI.montar(table,'<tr><td>conteúdo</td></tr>');
    const select=document.createElement('select');
    HTMLUI.montar(select,'<option value="1">opção</option>');
    return {escaped,filtered,svg,table:table.rows[0].cells[0].textContent==='conteúdo',select:select.value==='1'};
  }+')()');
  for(const [name,ok] of Object.entries(checks)) T(name,ok);
  fim();
})();
