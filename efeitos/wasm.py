# compila os mesmos motores para rodar no programa (ouvir antes de instalar). uso: python wasm.py
import subprocess,shutil,tempfile,sys
from pathlib import Path
import ziglang
AQ=Path(__file__).resolve().parent; KIT=Path(sys.argv[1]); zig=Path(ziglang.__file__).parent/'zig.exe'
for q,h in (('eco',1048576),('sala',425984)):
    with tempfile.TemporaryDirectory() as t:
        t=Path(t); s=(KIT/'include/fx.h').read_text(); a='*(volatile const unsigned short *)0x2025f492u'; assert a in s
        (t/'fx.h').write_text(s.replace(a,'sx_bpm').replace('#define FX_RATE','extern unsigned short sx_bpm;\n#define FX_RATE')); shutil.copy(AQ/'comum.h',t)
        (t/'m.c').write_text((AQ/q/'effect.c').read_text(encoding='utf8')+'''
unsigned short sx_bpm=120; static float H[%d]; static State S; static float B[128], P[16]; static unsigned char ON=1; void *owner_history(void){ return H; }
Tab sx_tab_w;
__attribute__((export_name("buf"))) float *buf(void){ return B; } __attribute__((export_name("par"))) float *par(void){ return P; } __attribute__((export_name("tab"))) Ctl *tb(void){ return sx_tab_w.c; }
__attribute__((export_name("ini"))) void ini(void){ for(unsigned i=0;i<%d;i++) H[i]=0; sx_native_init(&S,P); } __attribute__((export_name("bpm"))) void bpm(unsigned b){ sx_bpm=b; }
__attribute__((export_name("vai"))) void vai(unsigned n,unsigned on){ ON=on; sx_native_audio(&S,B,n,P,&ON); }
'''%(h//4,h//4),encoding='utf8')
        c=(t/'comum.h').read_text().replace('extern const Tab sx_native_tab __attribute__((visibility("hidden")));','extern Tab sx_tab_w;\n#define sx_native_tab sx_tab_w'); assert 'sx_tab_w' in c; (t/'comum.h').write_text(c)
        (AQ/'saida').mkdir(exist_ok=True); o=AQ/'saida'/(q+'.wasm')
        subprocess.run([zig,'cc','-target','wasm32-freestanding','-O2','-ffreestanding','-nostdlib','-I',t,t/'m.c','-Wl,--no-entry','-Wl,--strip-all','-o',o],check=True); print(q,o.stat().st_size)
