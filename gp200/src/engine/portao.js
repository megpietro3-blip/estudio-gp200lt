// Dependências de Node específicas do modelo. A interface usa common/.
const f=require('../../../common/engine/portao.js');
if(typeof module==='object'&&module.exports){ const fs=require('fs'), L=n=>{ let v; return ()=>v||(v=n()); };
    module.exports=f({CRIAR:L(()=>require('../../../common/engine/criar.js')),E:L(()=>require('../../../common/engine/efeito.js')),VFX:L(()=>require('../../../common/engine/vfx.js')),IN:L(()=>require('../../../common/engine/instala.js')),NAM:L(()=>require('../../../common/engine/nam_engine.js')),VOL:L(()=>require('../../../common/engine/volume.js')),C:L(()=>require('../core.js')),U:L(()=>require('./gp200usb.js')),
      IMP:L(()=>{ require('../../../common/engine/nam_a2lite.js'); const w={}; new Function('window','NamEngine',fs.readFileSync(__dirname+'/importers.js','utf8'))(w,require('../../../common/engine/nam_engine.js')); return w.IMP; })}); }
