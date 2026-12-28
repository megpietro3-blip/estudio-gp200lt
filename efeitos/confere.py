# roda os .fxlab no Cortex-M7 emulado do kit: limites de memoria, igualdade com o computador e gasto. uso: python confere.py <kit> <pasta> <i> [i...]
import sys,json,math,struct
from pathlib import Path
sys.path.insert(0,sys.argv[1]); import arm,fxl
d=Path(sys.argv[2]); L=json.loads((d/'lista.json').read_text()); x=(d/'entrada.f32').read_bytes()
for i in map(int,sys.argv[3:]):
    f=d/f'{i}.fxlab'; inf=fxl.inspect(f.read_bytes()); t=arm.Rig(f,120); nb=len(x)//512; y=b''.join(t.run(x[k*512:k*512+512]) for k in range(nb)); w=arm.floats((d/f'{i}.f32').read_bytes()[:len(y)]); y=arm.floats(y)
    e=math.sqrt(sum((a-b)**2 for a,b in zip(y,w))/len(y)); s=math.sqrt(sum(b*b for b in w)/len(w)); dif=20*math.log10(max(e,1e-12)/s)
    dry=arm.signal(1); assert t.run(dry,False)==dry
    P=[c[1:] for c in inf['controls']]; pk=0
    for q in (0,1):
        t.init([c[q] for c in P]); 
        for k in range(200): t.run(arm.signal(k)); 
    for n in (1,7,16,31,63,64): t.run(arm.signal(3)[:8*n])
    sp=[dict(min=c[0],max=c[1]) for c in P]; c=arm.dsp(f,16,sp,True); print(f"{L[i]:16} ocupa {inf['info']['stored']} destinos {len(inf['destinations'])} dif {dif:6.1f} dB pico {t.peak:.2f} gasto medio {c['tone']['meanPct']:.1f}% pior {max(v['peakPct'] for v in c.values()):.1f}%",flush=True)
