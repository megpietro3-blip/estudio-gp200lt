"""Compila src/base.S : cada trecho no endereco do laco de fabrica -> base_blob.json {nome: [inicio, fim, hex, sha256 do original em f25.bin]}.  Python com ziglang e pyelftools."""
import sys, os, json, hashlib, subprocess, tempfile
from pathlib import Path
AQ = Path(__file__).resolve().parent
# nome: (inicio, fim do espaco, para onde segue)
T = dict(biq1=(0xBCD0, 0xBDB4, None), biq2=(0xBDB8, 0xBE9C, None), medidor=(0xCFFC, 0xD06A, 0xD06A), bateria0=(0x21D28, 0x21D2C, None), bateria=(0x21D7E, 0x21E0C, None),
         entrada=(0x17004, 0x1708A, 0x1708A), mistura1=(0x170F2, 0x17146, 0x17146), ganhoLR=(0x175B0, 0x175F4, 0x175F4), bat2=(0x17618, 0x17644, 0x17644), usbmix=(0x1770C, 0x17772, 0x17772),
         soma=(0x1777C, 0x177D6, 0x177D6), usb=(0x1783C, 0x17890, 0x17890), saida1=(0x178F4, 0x17956, 0x17956), dac=(0x179B8, 0x17A0C, 0x17A36), usbout=(0x1AAA4, 0x1AB30, 0x1AC5A))
def constroi():
    import ziglang; from elftools.elf.elffile import ELFFile
    zig = str(Path(ziglang.__file__).parent / ('zig.exe' if os.name == 'nt' else 'zig'))
    ld = 'SECTIONS {\n' + ''.join('. = 0x%X; .o%s : { *(.t.%s) }\n' % (a, n, n) for n, (a, b, f) in sorted(T.items(), key=lambda x: x[1][0])) + '/DISCARD/ : { *(.ARM.*) *(.comment*) } }\n' + ''.join('%s_fim = 0x%X;\n' % (n, f | 1) for n, (a, b, f) in T.items() if f)
    r = {}; orig = open(sys.argv[1], 'rb').read()   # a imagem 2.5
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); (t / 'l.ld').write_text(ld)
        subprocess.run([zig, 'clang', '-Wno-unused-command-line-argument', '-target', 'thumbv7em-none-eabihf', '-mcpu=cortex-m7', '-c', AQ / 'src/base.S', '-o', t / 'b.o'], check=True)
        subprocess.run([zig, 'ld.lld', '--no-undefined', '-e', 'biq1', '-T', 'l.ld', 'b.o', '-o', 'b.elf'], check=True, cwd=t)
        with open(t / 'b.elf', 'rb') as f:
            e = ELFFile(f)
            for n, (a, b, _) in T.items():
                s = e.get_section_by_name('.o' + n); assert s['sh_addr'] == a and a + s['sh_size'] <= b, (n, hex(s['sh_addr']), s['sh_size'], b - a); r[n] = [a, b, s.data().hex(), hashlib.sha256(orig[0x78 + a:0x78 + b]).hexdigest()]
    (AQ / 'base_blob.json').write_text(json.dumps(r)); return r
if __name__ == '__main__':
    for n, (a, b, x, _) in constroi().items(): print('%-9s %06X %3d de %3d bytes' % (n, a, len(x) // 2, b - a))
