# junta os motores (pedaleira e computador) em src/engine/motores.js. uso: python gera.py <pasta do kit>
import sys,base64,struct,subprocess
from pathlib import Path
AQ=Path(__file__).resolve().parent; b=lambda p:base64.b64encode(p.read_bytes()).decode()
subprocess.run([sys.executable,AQ/'medir.py',sys.argv[1]],check=True); subprocess.run([sys.executable,AQ/'wasm.py',sys.argv[1]],check=True)
s='/* motores.js - gerado por efeitos/gera.py: motores proprios de delay e reverb, compilados com o FX Lab Open SDK 1.0 (MIT; o noite usa tambem a interface do ToneFX VFX SDK, MIT. Ver efeitos/LICENCAS.txt) */\n(function(r,o){ if(typeof module==="object"&&module.exports) module.exports=o; else r.MOTORES=o; })(typeof self!=="undefined"?self:this,{'
lv=lambda q:'' if not (AQ/'saida'/(q+'.leve.fxlab')).exists() else 'leve:"%s",'%b(AQ/'saida'/(q+'.leve.fxlab'))
s+=','.join('%s:{arm:"%s",%swasm:"%s"}'%(q,b(AQ/'saida'/(q+'.fxlab')),lv(q),b(AQ/'saida'/(q+'.wasm'))) for q in('eco','sala','livre','pedal','grave','noite','copia'))+'});\n'
for d in('src','gp200/src'): (AQ.parent/d/'engine/motores.js').write_text(s,encoding='utf8',newline='\n')
print('motores.js',len(s))
