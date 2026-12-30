# compila os motores com o kit FX Lab e confere no processador emulado. uso: python medir.py <pasta do kit> [-Oz|-Os]
import sys,os,json,shutil,tempfile,subprocess,struct,math
from pathlib import Path
KIT=Path(sys.argv[1]).resolve(); AQ=Path(__file__).resolve().parent; sys.path.insert(0,str(KIT))
import fxl,builder
OPT=sys.argv[2] if len(sys.argv)>2 else 'compact'
HIST={'eco':1048576,'sala':9*8192*4+16384*8,'livre':1048576,'pedal':4096,'grave':4096,'noite':524288,'copia':4096}
NCS={'pedal':32}
VFX=('noite',) # escritos na forma portatil do ToneFX VFX SDK; efeitos/vfx/ponte.c liga o efeito a pedaleira
def vfx(src,mem,tabela=True):
    for f in ('vfx_effect.h','vfx_math.h'): shutil.copy(AQ/'vfx'/f,src/f)
    (src/'stddef.h').write_text('typedef __SIZE_TYPE__ size_t;\n#define NULL ((void*)0)\n') # o kit compila sem a biblioteca do C
    (src/'stdint.h').write_text(''.join('typedef __%s_TYPE__ %s_t;\n'%(x.upper(),x) for x in ('int8','uint8','int16','uint16','int32','uint32','int64','uint64','uintptr','intptr')))
    (src/'effect.c').write_text('#define VFX_FONTE "fonte.h"\n#define VFX_MEMORIA %du\n'%mem+('#define VFX_TABELA\n' if tabela else '')+(AQ/'vfx/ponte.c').read_text(encoding='utf8'),encoding='utf8')
def monta(qual,out,opt=OPT,fonte='effect.c'):
    with tempfile.TemporaryDirectory() as t:
        src=Path(t)/'src'; src.mkdir()
        for f in (KIT/'include/fx.h',AQ/'comum.h',AQ/'sobre.h'): shutil.copy(f,src/f.name)
        shutil.copy(AQ/qual/fonte,src/('fonte.h' if qual in VFX else 'effect.c'))
        if qual in VFX: vfx(src,HIST[qual])
        if qual=='livre': shutil.copy(AQ/'livre/des.h',src/'des.h')
        if qual=='copia': shutil.copy(AQ/'copia/cop.h',src/'cop.h')
        (src/'tab.c').write_text('#define NC 6\n#include "comum.h"\n#include "cop.h"\nconst Cop sx_native_cop={ {0x4F545345u,0x4F494455u,0x42415431u,6} };\n' if qual=='copia' else '#include "des.h"\nconst Des sx_native_des={ {0x4F545345u,0x4F494455u,0x42415431u,14} };\n' if qual=='livre' else '#define NC %d\n'%NCS.get(qual,16)+(AQ/'tab.c').read_text().replace('TABELA',','.join(['{0.f,0.f,-1}']*NCS.get(qual,16))))
        b=Path(t)/'bin'; builder.compile_module(src,b,qual,HIST[qual],[],builder.compiler(),opt)
        d=(b/'effect.fxlab').read_bytes(); Path(out).write_bytes(d); return d
if __name__=='__main__':
    (AQ/'saida').mkdir(exist_ok=True)
    # (motor, arquivo, modo, fonte): o .leve gasta menos processador; o outro cabe em todo lugar. O som e identico
    for q,n,o,f in (('eco','eco','balanced','effect.c'),('sala','sala','compact','pequeno.c'),('sala','sala.leve','balanced','effect.c'),('livre','livre','compact','effect.c'),('livre','livre.leve','balanced','effect.c'),('pedal','pedal','compact','effect.c'),('pedal','pedal.leve','performance','effect.c'),('grave','grave','compact','effect.c'),('grave','grave.leve','performance','effect.c'),('noite','noite','compact','effect.c'),('noite','noite.leve','performance','effect.c'),('copia','copia','compact','effect.c'),('copia','copia.leve','performance','effect.c')):
        OPT=o; d=monta(q,AQ/'saida'/(n+'.fxlab'),o,f); i=fxl.inspect(d); print(n,OPT,i['info'],'tabela em',d.find(struct.pack('<4I',0x4F545345,0x4F494455,0x42415431,6 if q=='copia' else NCS.get(q,16 if q!='livre' else 14))))
