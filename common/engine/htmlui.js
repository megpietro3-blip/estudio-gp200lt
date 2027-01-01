(function(root){
  'use strict';
  const nodes=new Set('a b br button canvas details div dt em h2 h3 h4 i img input label li ol optgroup option output p pre progress select small span sub summary table tbody td textarea th thead tr u ul'.split(' '));
  const drawings=new Set('svg circle defs ellipse g linearGradient path pattern rect stop text tspan'.toLowerCase().split(' '));
  const urlAttrs=new Set(['src','href','xlink:href']);
  const denied=new Set(['action','formaction','form','srcset','srcdoc','ping','is','autofocus']);
  function esc(value){
    return String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  }
  function urlOk(name,value){
    const v=value.trim();
    if(name==='src'&&/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(v)) return true;
    if(name==='src'&&/^blob:/i.test(v)) return true;
    if(v.startsWith('#')) return true;
    if(/[\x00-\x20\\]/.test(v)||v.startsWith('//')) return false;
    return !/^[a-z][a-z0-9+.-]*:/i.test(v)||/^https?:\/\//i.test(v);
  }
  function montar(element,markup,...values){
    // Os valores interpolados são texto. As telas legadas fornecem marcação já composta.
    if(Array.isArray(markup)) markup=markup.reduce((out,part,i)=>out+part+(i<values.length?esc(values[i]):''),'');
    if(!markup){ element.replaceChildren(); return; }
    const doc=element.ownerDocument;
    const inert=doc.createElement('template').content.ownerDocument;
    const context=inert.createElementNS(element.namespaceURI,element.localName);
    context.innerHTML=markup;
    for(const node of context.querySelectorAll('*')){
      const svg=node.namespaceURI==='http://www.w3.org/2000/svg';
      const html=node.namespaceURI==='http://www.w3.org/1999/xhtml';
      if(!(svg&&drawings.has(node.localName.toLowerCase())||html&&nodes.has(node.localName))){ node.remove(); continue; }
      for(const attr of Array.from(node.attributes)){
        const name=attr.name.toLowerCase();
        if(name.startsWith('on')||denied.has(name)||
          (urlAttrs.has(name)&&!urlOk(name,attr.value))||
          (name==='style'&&/url\s*\(|@import|\\/i.test(attr.value))) node.removeAttributeNode(attr);
      }
    }
    element.replaceChildren(...context.childNodes);
  }
  const ui={esc,montar};
  if(typeof module==='object'&&module.exports) module.exports=ui;
  else root.HTMLUI=ui;
})(globalThis);
