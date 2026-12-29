# compila os motores com o kit FX Lab e confere no processador emulado. uso: python medir.py <pasta do kit> [-Oz|-Os]
import sys,os,json,shutil,tempfile,subprocess,struct,math
from pathlib import Path
KIT=Path(sys.argv[1]).resolve(); AQ=Path(__file__).resolve().parent; sys.path.insert(0,str(KIT))
import fxl,builder
OPT=sys.argv[2] if len(sys.argv)>2 else 'compact'
HIST={'eco':1048576,'sala':9*8192*4+16384*8,'livre':1048576,'pedal':4096,'grave':4096}
NCS={'pedal':32}
def monta(qual,out,opt=OPT,fonte='effect.c'):
    with tempfile.TemporaryDirectory() as t:
        src=Path(t)/'src'; src.mkdir()
        for f in (KIT/'include/fx.h',AQ/'comum.h',AQ/'sobre.h'): shutil.copy(f,src/f.name)
        shutil.copy(AQ/qual/fonte,src/'effect.c')
        if qual=='livre': shutil.copy(AQ/'livre/des.h',src/'des.h')
        (src/'tab.c').write_text('#include "des.h"\nconst Des sx_native_des={ {0x4F545345u,0x4F494455u,0x42415431u,14} };\n' if qual=='livre' else '#define NC %d\n'%NCS.get(qual,16)+(AQ/'tab.c').read_text().replace('TABELA',','.join(['{0.f,0.f,-1}']*NCS.get(qual,16))))
        b=Path(t)/'bin'; builder.compile_module(src,b,qual,HIST[qual],[],builder.compiler(),opt)
        d=(b/'effect.fxlab').read_bytes(); Path(out).write_bytes(d); return d
if __name__=='__main__':
    (AQ/'saida').mkdir(exist_ok=True)
    # (motor, arquivo, modo, fonte): o .leve gasta menos processador; o outro cabe em todo lugar. O som e identico
    for q,n,o,f in (('eco','eco','balanced','effect.c'),('sala','sala','compact','pequeno.c'),('sala','sala.leve','balanced','effect.c'),('livre','livre','compact','effect.c'),('livre','livre.leve','balanced','effect.c'),('pedal','pedal','compact','effect.c'),('pedal','pedal.leve','performance','effect.c'),('grave','grave','compact','effect.c'),('grave','grave.leve','performance','effect.c')):
        OPT=o; d=monta(q,AQ/'saida'/(n+'.fxlab'),o,f); i=fxl.inspect(d); print(n,OPT,i['info'],'tabela em',d.find(struct.pack('<4I',0x4F545345,0x4F494455,0x42415431,NCS.get(q,16 if q!='livre' else 14))))
