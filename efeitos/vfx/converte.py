# Transforma um efeito portatil do ToneFX VFX SDK (um .c com VFX_EFFECT) em .fxlab para a GP-200 e a GP-200LT.
# uso: python converte.py <pasta do kit FX Lab> <efeito.c> <saida.fxlab> [compact|balanced|performance]
# Os nomes e limites dos knobs vem do proprio efeito. Um programa pequeno e compilado so para ler essa ficha; o som do efeito nao e executado aqui.
import sys,json,shutil,tempfile,subprocess
from pathlib import Path
KIT=Path(sys.argv[1]).resolve(); FONTE=Path(sys.argv[2]).resolve(); SAIDA=Path(sys.argv[3]).resolve(); OPT=sys.argv[4] if len(sys.argv)>4 else 'balanced'
AQ=Path(__file__).resolve().parent; sys.path[:0]=[str(KIT),str(AQ.parent)]
argv,sys.argv=sys.argv,[sys.argv[0],str(KIT)]
import fxl,builder,medir
sys.argv=argv
FICHA='''#include <stdio.h>
#include "fonte.h"
int main(void){ const struct vfx_effect *e=&VFX_DESCRIPTOR; printf("{\\"magia\\":%u,\\"nome\\":\\"%s\\",\\"needs\\":%u,\\"rates\\":%u,\\"estado\\":%u,\\"mem\\":%u,\\"min\\":%u,\\"p\\":[",e->magic,e->name,e->needs,e->rates,e->state_size,e->buffer_size,e->buffer_min);
  for(int i=0;i<e->nparams;i++){ const struct vfx_param *p=e->params+i; printf("%s{\\"name\\":\\"%s\\",\\"min\\":%.9g,\\"max\\":%.9g,\\"step\\":%.9g,\\"default\\":%.9g,\\"index\\":%d}",i?",":"",p->name,p->min,p->max,p->step,p->def,i); } puts("]}"); }'''
with tempfile.TemporaryDirectory() as t:
    t=Path(t); zig=builder.compiler()
    for f in ('vfx_effect.h','vfx_math.h'): shutil.copy(AQ/f,t/f)
    shutil.copy(FONTE,t/'fonte.h'); (t/'ficha.c').write_text(FICHA)
    subprocess.run([zig,'cc','-O1','-I',t,t/'ficha.c','-o',t/'ficha.exe'],check=True,timeout=90); d=json.loads(subprocess.check_output([t/'ficha.exe'],timeout=20))
    if d['magia']!=0x32584656: raise SystemExit('isto nao e um efeito VFX')
    if d['needs']&3: raise SystemExit('este efeito pede algo que a GP-200 nao oferece (sinal limpo ou trabalho em segundo plano)')
    if d['rates'] and not d['rates']&1: raise SystemExit('este efeito nao aceita 44,1 kHz')
    mem=min((d['mem']+31)&~31,2097152); 
    if mem<(d['min'] or d['mem']): raise SystemExit('o efeito pede memoria demais')
    n=min(len(d['p']),15); src=t/'src'; src.mkdir(); shutil.copy(KIT/'include/fx.h',src); shutil.copy(FONTE,src/'fonte.h'); medir.vfx(src,mem,False)
    builder.compile_module(src,t/'bin',d['nome'][:15],mem,d['p'][:n],zig,OPT); b=(t/'bin/effect.fxlab').read_bytes(); SAIDA.write_bytes(b); i=fxl.inspect(b)['info']
    print(json.dumps({'nome':d['nome'],'knobs':[p['name'] for p in d['p'][:n]],'ocupa':i['stored'],'memoria':mem,'cabe na GP-200':i['stored']<=12288,'cabe na LT':i['stored']<=12224 and mem<=2097152},ensure_ascii=False))
