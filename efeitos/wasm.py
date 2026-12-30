# compila os mesmos motores para rodar no programa (ouvir antes de instalar). uso: python wasm.py
import subprocess,shutil,tempfile,sys
from pathlib import Path
import ziglang
AQ=Path(__file__).resolve().parent; KIT=Path(sys.argv[1]); zig=Path(ziglang.__file__).parent/'zig.exe'
for q,h in (('eco',1048576),('sala',425984),('livre',1048576),('pedal',4096),('grave',4096),('noite',524288),('copia',4096)):
    with tempfile.TemporaryDirectory() as t:
        t=Path(t); s=(KIT/'include/fx.h').read_text(); a='*(volatile const unsigned short *)0x2025f492u'; assert a in s
        (t/'fx.h').write_text(s.replace(a,'sx_bpm').replace('#define FX_RATE','extern unsigned short sx_bpm;\n#define FX_RATE')); [shutil.copy(AQ/n,t) for n in ('comum.h','sobre.h')]
        fonte=(AQ/q/'effect.c').read_text(encoding='utf8')
        if q=='noite': (t/'fonte.h').write_text(fonte,encoding='utf8'); [shutil.copy(AQ/'vfx'/n,t) for n in ('vfx_effect.h','vfx_math.h')]; fonte='#define VFX_FONTE "fonte.h"\n#define VFX_MEMORIA %du\n#define VFX_TABELA\n'%h+(AQ/'vfx/ponte.c').read_text(encoding='utf8')
        (t/'m.c').write_text(fonte+'''
unsigned short sx_bpm=120; static float H[%d]; static State S; static float B[128], P[16]; static unsigned char ON=1; void *owner_history(void){ return H; }
%s
__attribute__((export_name("buf"))) float *buf(void){ return B; } __attribute__((export_name("par"))) float *par(void){ return P; } __attribute__((export_name("tab"))) void *tb(void){ return (char*)&%s+16; }
__attribute__((export_name("ini"))) void ini(void){ for(unsigned i=0;i<%d;i++) H[i]=0; sx_native_init(&S,P); } __attribute__((export_name("bpm"))) void bpm(unsigned b){ sx_bpm=b; }
__attribute__((export_name("vai"))) void vai(unsigned n,unsigned on){ ON=on; sx_native_audio(&S,B,n,P,&ON); }
'''%(h//4,{'livre':'Des sx_des_w;','copia':'Cop sx_cop_w;'}.get(q,'Tab sx_tab_w;'),{'livre':'sx_des_w','copia':'sx_cop_w'}.get(q,'sx_tab_w'),h//4),encoding='utf8')
        c=(t/'comum.h').read_text().replace('extern const Tab sx_native_tab __attribute__((visibility("hidden")));','extern Tab sx_tab_w;\n#define sx_native_tab sx_tab_w'); assert 'sx_tab_w' in c; (t/'comum.h').write_text(c)
        if q=='livre': (t/'des.h').write_text((AQ/'livre/des.h').read_text(encoding='utf8').replace('extern const Des sx_native_des __attribute__((visibility("hidden")));','extern Des sx_des_w;\n#define sx_native_des sx_des_w'),encoding='utf8')
        if q=='copia': (t/'cop.h').write_text((AQ/'copia/cop.h').read_text(encoding='utf8').replace('extern const Cop sx_native_cop __attribute__((visibility("hidden")));','extern Cop sx_cop_w;\n#define sx_native_cop sx_cop_w'),encoding='utf8')
        (AQ/'saida').mkdir(exist_ok=True); o=AQ/'saida'/(q+'.wasm')
        subprocess.run([zig,'cc','-target','wasm32-freestanding','-O2','-ffreestanding','-nostdlib','-I',t,t/'m.c','-Wl,--no-entry','-Wl,--strip-all','-o',o],check=True); print(q,o.stat().st_size)
