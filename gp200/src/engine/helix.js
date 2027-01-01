// Dependências de Node específicas do modelo. A interface usa common/.
const f=require('../../../common/engine/helix.js');
if(typeof module==='object'&&module.exports) module.exports=f(require('../../../common/engine/timbre.js'),()=>require('../core.js'));
