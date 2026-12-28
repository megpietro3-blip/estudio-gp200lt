"""Compila src/base.S, cada trecho no endereco do laco original, e guarda em base_blob.json {nome: [inicio, fim, hex, sha256 do original]}.
uso: python constroi.py <imagem 2.4 da GP-200>   (Python com ziglang e pyelftools)"""
import sys, os, json, hashlib, subprocess, tempfile
from pathlib import Path
AQ = Path(__file__).resolve().parent
# nome: (inicio, fim do espaco, para onde segue)
T = dict(biq1=(0xC014, 0xC0F8, None), biq2=(0xC0FC, 0xC1E0, None), medidor=(0xD340, 0xD3AE, 0xD3AE), bateria0=(0x21D58, 0x21D5C, None), bateria=(0x21DAE, 0x21E3C, None),
         entrada=(0x17128, 0x171B6, 0x171B6), mistura1=(0x17224, 0x17278, 0x17278), ganhoLR=(0x176D8, 0x1771C, 0x1771C), bat2=(0x17740, 0x1776C, 0x1776C), usbmix=(0x17838, 0x1789E, 0x1789E),
         soma=(0x178A0, 0x178FE, 0x178FE), usb=(0x17968, 0x179BC, 0x179BC), saida1=(0x17A20, 0x17A82, 0x17A82), dac=(0x17AE4, 0x17B34, 0x17B62), usbout=(0x1ABEC, 0x1AC78, 0x1AC78))
def constroi(img):
    import ziglang; from elftools.elf.elffile import ELFFile
    zig = str(Path(ziglang.__file__).parent / ('zig.exe' if os.name == 'nt' else 'zig'))
    ld = 'SECTIONS {\n' + ''.join('. = 0x%X; .o%s : { *(.t.%s) }\n' % (a, n, n) for n, (a, b, f) in sorted(T.items(), key=lambda x: x[1][0])) + '/DISCARD/ : { *(.ARM.*) *(.comment*) } }\n' + ''.join('%s_fim = 0x%X;\n' % (n, f | 1) for n, (a, b, f) in T.items() if f)
    r = {}; orig = open(img, 'rb').read()
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); (t / 'l.ld').write_text(ld)
        subprocess.run([zig, 'clang', '-Wno-unused-command-line-argument', '-target', 'thumbv7em-none-eabihf', '-mcpu=cortex-m7', '-c', AQ / 'src/base.S', '-o', t / 'b.o'], check=True)
        subprocess.run([zig, 'ld.lld', '--no-undefined', '-e', 'biq1', '-T', 'l.ld', 'b.o', '-o', 'b.elf'], check=True, cwd=t)
        with open(t / 'b.elf', 'rb') as f:
            e = ELFFile(f)
            for n, (a, b, _) in T.items():
                s = e.get_section_by_name('.o' + n); assert s['sh_addr'] == a and a + s['sh_size'] <= b, (n, hex(s['sh_addr']), s['sh_size'], b - a)
                r[n] = [a, b, s.data().hex(), hashlib.sha256(orig[0x78 + a:0x78 + b]).hexdigest()]
    (AQ / 'base_blob.json').write_text(json.dumps(r)); return r
if __name__ == '__main__':
    for n, (a, b, x, _) in constroi(sys.argv[1]).items(): print('%-9s %06X %3d de %3d bytes' % (n, a, len(x) // 2, b - a))
