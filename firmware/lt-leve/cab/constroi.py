"""Compila src/ex.c + src/macx.S no lugar do codigo antigo do modulo CAB e guarda os bytes em cab_blob.json.  Rodar com o python que tem ziglang e pyelftools."""
import sys, os, json, subprocess, tempfile, struct
from pathlib import Path
AQ = Path(__file__).resolve().parent; S = AQ / 'src'
LB = 0x68200                                        # endereco de ligacao do modulo
AUD, AUD_FIM = 0x438, 0x19A8                         # processamento + cfft antigos
TAB, TAB_FIM = 0x2EA4, 0x30A4                        # so a tabela de 64 da FFT antiga troca de ordem; as de 128 (0x2AA4) e da separacao (0x30A4) ficam
LD = '''SECTIONS { . = 0x%X; .text : { mac.o(.text) *(.text*) } . = 0x%X; .rodata : { *(.rodata*) } /DISCARD/ : { *(.ARM.*) *(.comment*) } }
cab_alto = 0x%X; cab_baixo = 0x%X; tab128 = 0x%X; tabreal = 0x%X;''' % (LB + AUD, LB + TAB, LB + 0x19A8 | 1, LB + 0x1A5C | 1, LB + 0x2AA4, LB + 0x30A4)
def constroi(opt='-Os -DP2R=AI', saida=AQ / 'cab_blob.json', src=S):
    import ziglang; from elftools.elf.elffile import ELFFile
    zig = str(Path(ziglang.__file__).parent / ('zig.exe' if os.name == 'nt' else 'zig')); src = Path(src)
    cc = [zig, 'clang', '-Wall', '-Wno-unused-command-line-argument', '-target', 'thumbv7em-none-eabihf', '-mcpu=cortex-m7']
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); (t / 'l.ld').write_text(LD)
        subprocess.run(cc + [*opt.split(), '-ffp-contract=off', '-fno-math-errno', '-ffreestanding', '-fropi', '-fno-unwind-tables', '-fno-asynchronous-unwind-tables', '-c', src / 'ex.c', '-o', t / 'cab.o'], check=True)
        subprocess.run(cc + ['-c', src / 'macx.S', '-o', t / 'mac.o'], check=True)
        subprocess.run([zig, 'ld.lld', '--no-undefined', '-e', 'cab_entra', '-T', 'l.ld', 'mac.o', 'cab.o', '-o', 'm.elf'], check=True, cwd=t)
        with open(t / 'm.elf', 'rb') as f:
            e = ELFFile(f); x = e.get_section_by_name('.text'); r = e.get_section_by_name('.rodata')
            sy = {s.name: s['st_value'] & ~1 for s in e.get_section_by_name('.symtab').iter_symbols() if s.name in ('cab_entra', 'cab_ir', 'cab_audio', 'mac', 'direta')}
            extra = [s.name for s in e.iter_sections() if s['sh_flags'] & 2 and s['sh_size'] and s.name not in ('.text', '.rodata')]
            assert not extra, extra
            assert x['sh_addr'] == LB + AUD and r['sh_addr'] == LB + TAB
            assert len(x.data()) <= AUD_FIM - AUD and len(r.data()) <= TAB_FIM - TAB, (len(x.data()), len(r.data()))
            b = dict(texto=x.data().hex(), tab=r.data().hex(), sim={k: v - LB for k, v in sy.items()})
        (t / 'r.ld').write_text('SECTIONS { . = 0x80176F00; .text : { *(.text*) } /DISCARD/ : { *(.ARM.*) } } volta_zero = 0x8019074B; volta_segue = 0x8019071D; soma = 0x11111111; marca = 0x22222222;')
        subprocess.run(cc + ['-c', src / 'reg.S', '-o', t / 'reg.o'], check=True)
        subprocess.run([zig, 'ld.lld', '--no-undefined', '-e', 'cab_reg', '-T', 'r.ld', 'reg.o', '-o', 'r.elf'], check=True, cwd=t)
        with open(t / 'r.elf', 'rb') as f: b['reg'] = ELFFile(f).get_section_by_name('.text').data().hex()
    Path(saida).write_text(json.dumps(b)); return b
if __name__ == '__main__':
    b = constroi(*sys.argv[1:2]); print('codigo', len(b['texto']) // 2, 'de', AUD_FIM - AUD, 'tabelas', len(b['tab']) // 2, 'de', TAB_FIM - TAB, {k: hex(v) for k, v in b['sim'].items()})
