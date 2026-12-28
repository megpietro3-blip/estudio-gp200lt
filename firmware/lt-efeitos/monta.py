"""Poe os efeitos proprios na imagem 2.3 da GP-200LT. So mexe em arquivo: nada de USB.   uso: python monta.py <2.3.bin> <saida.bin>   (precisa de ziglang 0.13 e pyelftools)"""
import sys, os, struct, hashlib, subprocess, tempfile
from pathlib import Path
AQ = Path(__file__).resolve().parent; P2F = 0x22D15
v2f = lambda va: P2F + va - 0x80000000 if va >= 0x80000000 else 0x78 + va
CODE, CODE_END, RAM, RAM_END = 0x80176000, 0x80177000, 0x80177000, 0x80178000   # sobra da animacao de abertura, que o firmware nao le mais
BASE_SHA = 'c8d1ce3f5fe6f33e8ba04df2d7b0211a17f9388ee6fbb8bb35558f4296c47c09'; REGIAO_SHA = '7bf7d6e9e298c450e574cb7c969e71e300d860b46a97d0f7f16e3af10c51d8eb'
USB, INI, REGS = 0x80034588, 0x801D12FC, (0x8018D840, 0x8018E9B2)
LD = 'SECTIONS { . = 0x%X; .text : { *(.text*) *(.rodata*) } . = 0x%X; .bss : { *(.bss*) *(COMMON) } /DISCARD/ : { *(.ARM.*) *(.comment*) } }' % (CODE, RAM)

def compila():
    import ziglang; from elftools.elf.elffile import ELFFile
    zig = str(Path(ziglang.__file__).parent / ('zig.exe' if os.name == 'nt' else 'zig'))
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); (t / 'l.ld').write_text(LD)
        subprocess.run([zig, 'clang', '-Wall', '-Werror', '-Wno-unused-command-line-argument', '-target', 'thumbv7em-none-eabi', '-mcpu=cortex-m7', '-mfloat-abi=soft', '-Oz', '-ffreestanding', '-fno-builtin', '-fno-jump-tables', '-fno-pic', '-fno-unwind-tables', '-fno-asynchronous-unwind-tables', '-c', AQ / 'fx.c', '-o', t / 'fx.o'], check=True)
        subprocess.run([zig, 'ld.lld', '--no-undefined', '-e', 'fx_boot', '-T', t / 'l.ld', t / 'fx.o', '-o', t / 'fx.elf'], check=True)
        with open(t / 'fx.elf', 'rb') as f:
            e = ELFFile(f); x = e.get_section_by_name('.text'); b = e.get_section_by_name('.bss')
            assert x['sh_addr'] == CODE and b['sh_addr'] >= RAM and b['sh_addr'] + b['sh_size'] <= RAM_END and not [s.name for s in e.iter_sections() if s['sh_flags'] & 2 and s['sh_size'] and s.name not in ('.text', '.bss')]
            return x.data(), {s.name: s['st_value'] for s in e.get_section_by_name('.symtab').iter_symbols() if s.name.startswith('fx_')}, b['sh_size']

def bl(de, para):
    o = para - (de + 4); assert -(1 << 24) <= o < 1 << 24; s = o < 0; i1, i2 = o >> 23 & 1, o >> 22 & 1
    return struct.pack('<HH', 0xF000 | s << 10 | o >> 12 & 0x3FF, 0xD000 | (1 ^ i1 ^ s) << 13 | (1 ^ i2 ^ s) << 11 | o >> 1 & 0x7FF)

def aplica(img):
    d = bytearray(img); u32 = lambda o: struct.unpack_from('<I', d, o)[0]
    assert hashlib.sha256(img).hexdigest() == BASE_SHA, 'nao e a imagem 2.3'
    assert d[:4] == b'FRMW' and u32(4) == len(d) - 0x30 and d[0x0E] == sum(d[0x30:]) & 0xFF
    code, sy, bss = compila(); assert len(code) <= 0xF00, len(code)   # de 0x80176F00 em diante e do CAB leve (../lt-leve)
    f = v2f(CODE); n = RAM_END - CODE; assert hashlib.sha256(d[f:f + n]).hexdigest() == REGIAO_SHA, hashlib.sha256(d[f:f + n]).hexdigest()
    def troca(va, novo, velho): o = v2f(va); assert d[o:o + len(velho)] == velho and len(novo) == len(velho), hex(va); d[o:o + len(novo)] = novo
    d[f:f + n] = code + bytes(n - len(code))
    troca(USB, struct.pack('<I', sy['fx_usb'] | 1), struct.pack('<I', 0x80174D75))
    troca(INI, struct.pack('<I', sy['fx_boot'] | 1), struct.pack('<I', 0x80165001))
    for r in REGS: troca(r, bl(r, sy['fx_reg'] & ~1), bl(r, 0x80190718))
    d[0x0E] = sum(d[0x30:]) & 0xFF
    return bytes(d), len(code), bss, sy

if __name__ == '__main__':
    n, c, b, sy = aplica(open(sys.argv[1], 'rb').read()); open(sys.argv[2], 'wb').write(n)
    print('codigo', c, 'ram', b, {k: hex(v) for k, v in sy.items()}, hashlib.sha256(n).hexdigest(), len(n))
