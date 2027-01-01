// assinaturas dos textos que o servidor aceita. uso: node servidor/assina.js
const c=require('crypto'),T=require('../common/engine/timbre.js'),h=s=>c.createHash('sha256').update(s).digest('hex');
for(const d of ['../src','../gp200/src']){const C=require(d+'/core.js');console.log("'"+h(T.base(new C.Catalog(require(d+'/catalog.json'))))+"',");}
console.log("'"+h(require('../common/engine/efeito.js').base())+"',");
console.log("'"+h(require('../common/engine/banda.js').base())+"',");
