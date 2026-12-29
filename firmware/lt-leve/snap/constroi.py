"""Compila src/snap.c + src/mac.S no lugar do codigo antigo do modulo SnapTone e guarda os bytes em snap_blob.json.  Rodar com o python que tem ziglang e pyelftools."""
import os, sys, json, subprocess, tempfile
from pathlib import Path
AQ = Path(__file__).resolve().parent; S = AQ / 'src'
LB = 0x3E600                                        # endereco de ligacao do modulo de AMP (o de DST muda so nas entradas, que snap_leve.py escreve)
COD, FIM = 0x2018, 0x3DA0                            # subida, descida, FFT e soma antigas
TAB = 0x4A68                                         # a tabela de 64 da FFT troca de ordem; as de 128 (0x4668) e da separacao (0x4C68) ficam
VAOS = (('v1', 0x5AC, 0x990), ('v2', 0x99C, 0xD70), ('text', COD, FIM))   # onde estavam FIR B, FIR A e o resto
LD = 'SECTIONS { ' + ''.join('. = 0x%X; .%s : { *(.%s*) } ' % (LB + a, n, n) for n, a, z in VAOS) + '. = 0x%X; .rodata : { *(.rodata*) } /DISCARD/ : { *(.ARM.*) *(.comment*) } }\n' % (LB + TAB)
LD += ''.join('%s = 0x%X; ' % (n, LB + o) for n, o in dict(exp_fabrica=0x40F8 | 1, tab128=0x4668, tabreal=0x4C68, et1=0x434C, et2=0x435C, et3=0x433C).items())
def constroi(opt='-Os'):
    import ziglang; from elftools.elf.elffile import ELFFile
    zig = str(Path(ziglang.__file__).parent / ('zig.exe' if os.name == 'nt' else 'zig'))
    cc = [zig, 'clang', '-Wall', '-Wno-unused-command-line-argument', '-target', 'thumbv7em-none-eabihf', '-mcpu=cortex-m7']
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); (t / 'l.ld').write_text(LD)
        subprocess.run(cc + [*opt.split(), '-ffp-contract=off', '-fno-math-errno', '-ffreestanding', '-fno-builtin-memset', '-fropi', '-fno-unwind-tables', '-fno-asynchronous-unwind-tables', '-c', S / 'snap.c', '-o', t / 'snap.o'], check=True)
        subprocess.run(cc + ['-c', S / 'mac.S', '-o', t / 'mac.o'], check=True)
        subprocess.run([zig, 'ld.lld', '--no-undefined', '-e', 'snap_conv', '-T', 'l.ld', 'mac.o', 'snap.o', '-o', 'm.elf'], check=True, cwd=t)
        with open(t / 'm.elf', 'rb') as f:
            e = ELFFile(f); r = e.get_section_by_name('.rodata'); partes = {}
            for n, a, z in VAOS:
                x = e.get_section_by_name('.' + n); assert x['sh_addr'] == LB + a; print(n, len(x.data()), 'de', z - a); assert len(x.data()) <= z - a; partes[hex(a)] = x.data().hex()
            sy = {s.name: (s['st_value'] & ~1) - LB for s in e.get_section_by_name('.symtab').iter_symbols() if s.name in ('snap_ir', 'snap_conv', 'snap_nl', 'mac', 'curva', 'sobe1', 'sobe2', 'desce1', 'desce2')}
            extra = [s.name for s in e.iter_sections() if s['sh_flags'] & 2 and s['sh_size'] and s.name not in ('.text', '.rodata', '.v1', '.v2')]
            assert not extra, extra
            assert r['sh_addr'] == LB + TAB and len(r.data()) <= 0x200, hex(len(r.data()))
            b = dict(partes=partes, tab=r.data().hex(), sim=sy)
    (AQ / 'snap_blob.json').write_text(json.dumps(b)); return b
if __name__ == '__main__':
    b = constroi(*sys.argv[1:2]); print({k: hex(v) for k, v in b['sim'].items()})
