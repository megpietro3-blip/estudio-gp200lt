"""gera.py -> nam_leve.s -> nam_leve.o (zig clang) -> trechos.json"""
import subprocess,sys,json,base64,gera
from elftools.elf.elffile import ELFFile
open('nam_leve.s','w',newline='\n').write(gera.tudo())
r=subprocess.run([sys.executable,'-m','ziglang','clang','-target','thumbv7em-none-eabihf','-mcpu=cortex-m7','-c','nam_leve.s','-o','nam_leve.o'],capture_output=True,text=True)
if r.returncode: print(r.stderr[:3000]); sys.exit(1)
f=ELFFile(open('nam_leve.o','rb')); t=f.get_section_by_name('.text').data()
assert not f.get_section_by_name('.rel.text'),[ (x['r_offset']) for x in f.get_section_by_name('.rel.text').iter_relocations()]
sy={s.name:s['st_value'] for s in f.get_section_by_name('.symtab').iter_symbols() if s.name and not s.name.startswith('$')}
B=gera.BASE; lim=[(gera.PROC,sy['fim_a'],gera.FIMA),(gera.NET,sy['fim_net'],gera.L6),(gera.L6,sy['fim_l6'],gera.L15),(gera.L15,sy['fim_l'],gera.FIM)]
tr=[]
for a,b,c in lim:
    b+=B; print('%05X-%05X livre ate %05X: %d bytes, sobram %d'%(a,b,c,b-a,c-b)); assert b<=c
    tr.append([a,base64.b64encode(t[a-B:b-B]).decode()])
json.dump(dict(trechos=tr,sim={k:v+B for k,v in sy.items()}),open('trechos.json','w'))
