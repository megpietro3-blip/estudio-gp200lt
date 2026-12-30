"""Poe o painel (painel.c) na imagem 2.8 da GP-200 comum. So mexe em arquivo: nada de USB.   uso: python monta.py <2.8.bin> <saida.bin>   (precisa de ziglang 0.13 e pyelftools)"""
import sys, os, struct, hashlib, subprocess, tempfile
from pathlib import Path
AQ = Path(__file__).resolve().parent; P2F = 0x22309; v2f = lambda va: P2F + va - 0x80000000 if va >= 0x80000000 else 0x78 + va
CODE, RAM, FIM = 0x80180A20, 0x80183A20, 0x80184A20      # os ultimos 16 KB do espaco da imagem ao ligar (o abertura.js para antes)
BASE = '70aade7d5a77745f'
def compila():
    import ziglang; from elftools.elf.elffile import ELFFile
    zig = str(Path(ziglang.__file__).parent / ('zig.exe' if os.name == 'nt' else 'zig'))
    ld = 'SECTIONS { . = 0x%X; .text : { *(.text*) *(.rodata*) } .data : { *(.data*) } . = 0x%X; .bss : { *(.bss*) *(COMMON) } /DISCARD/ : { *(.ARM.*) *(.comment*) } }' % (CODE, RAM)
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); (t / 'l.ld').write_text(ld)
        subprocess.run([zig, 'clang', '-Wall', '-Werror', '-Wno-unused-command-line-argument', '-target', 'thumbv7em-none-eabi', '-mcpu=cortex-m7', '-mfloat-abi=soft', '-Os', '-ffreestanding', '-fno-builtin', '-mlong-calls', '-DTRAVA_=0x6CDu', '-DSOLTA_=0x6D5u', '-DMANDA_=0x16111u', '-c', AQ / 'painel.c', '-o', t / 'p.o'], check=True)
        subprocess.run([zig, 'ld.lld', '--no-undefined', '-e', 'pn_usb', '-T', t / 'l.ld', t / 'p.o', '-o', t / 'p.elf'], check=True)
        with open(t / 'p.elf', 'rb') as f:
            e = ELFFile(f); x = e.get_section_by_name('.text'); b = e.get_section_by_name('.bss'); d = e.get_section_by_name('.data')
            assert x['sh_addr'] == CODE and not (d and d['sh_size']) and b['sh_addr'] >= RAM and b['sh_addr'] + b['sh_size'] <= FIM and CODE + x['sh_size'] <= RAM
            return x.data(), {s.name: s['st_value'] for s in e.get_section_by_name('.symtab').iter_symbols() if s.name.startswith(('pn_', 'vx_', 'pr_'))}, b['sh_size']
def mov(alvo, rd=12):      # movw/movt rd, #alvo
    r = b''
    for v, op in ((alvo & 0xFFFF, 0xF240), (alvo >> 16, 0xF2C0)): r += struct.pack('<HH', op | (v >> 11 & 1) << 10 | v >> 12, (v >> 8 & 7) << 12 | rd << 8 | v & 255)
    return r
def bl(de, para):
    v = para - de - 4; s = v >> 31 & 1; i1, i2 = v >> 23 & 1, v >> 22 & 1
    return struct.pack('<HH', 0xF000 | s << 10 | v >> 12 & 0x3FF, 0xD000 | (i1 ^ s ^ 1) << 13 | (i2 ^ s ^ 1) << 11 | v >> 1 & 0x7FF)
def aplica(img):
    d = bytearray(img); assert hashlib.sha256(img).hexdigest().startswith(BASE), 'nao e a imagem 2.8'
    def troca(va, novo, velho): o = v2f(va); assert len(novo) == len(velho) and d[o:o + len(velho)] == velho, (hex(va), d[o:o + len(velho)].hex()); d[o:o + len(novo)] = novo
    c, sy, bss = compila(); o = v2f(CODE); d[o:o + FIM - CODE] = c + bytes(FIM - CODE - len(c))
    troca(0x800D1DC4, bytes.fromhex('c1f60271'), bytes.fromhex('c0f20231'))         # aviso aos programas: bits 26 (luzes e palco), 27 (medidor) e 28 (protecao contra sobrecarga, 2.18) das capacidades (HELLO)
    troca(0x42FC, struct.pack('<I', sy['pr_proc_t'] | 1), struct.pack('<I', 0x8015565D))        # protecao: o processador de cada bloco passa por pr_proc (A/B e montagem do preset)
    troca(0x80156232, bl(0x80156232, sy['pr_proc']), bl(0x80156232, 0x8015565C))     # e o laco principal da cadeia, que chama direto
    troca(0x2A30, bytes.fromhex('dff800f0') + struct.pack('<I', sy['pr_fin'] | 1), bytes.fromhex('46f2790cc8f2010c'))   # e o fim da interrupcao de audio por pr_fin
    troca(0x80033A34, struct.pack('<I', sy['pn_usb'] | 1), bytes(4))                 # mensagem 0x1003, vaga na tabela
    troca(0x16208, struct.pack('<I', sy['vx_le'] | 1), struct.pack('<I', 0x162B1))                # comandos VFX: leitura do USB
    for o in (0x8006EDB4, 0x8006F12C): troca(o, struct.pack('<I', sy['vx_manda'] | 1), struct.pack('<I', 0x16111))   # e a resposta do FX Lab
    troca(0x113D0, mov(sy['pn_nivel'] | 1) + bytes.fromhex('6047'), bytes.fromhex('2de9f047334d8046d700')[:10])      # medidor (bx ip)
    troca(0x28A0, mov(sy['pn_grava'] | 1), mov(0x80022E85))
    troca(0x80021206, bl(0x80021206, sy['pn_afina']), bl(0x80021206, 0x80027ED8))
    troca(0x28AA, mov(sy['pn_le'] | 1), mov(0x80022C6D))
    for o, n, v in ((0x12A90, 'pn_muda', 0x8001EC0D), (0x12A98, 'pn_cria', 0x8001E959)): troca(o, struct.pack('<I', sy[n] | 1), struct.pack('<I', v))
    for o in (0x8001EB0E, 0x8001ED78, 0x8001F392): troca(o, bl(o, sy['pn_nome']), bl(o, 0x80026C58))
    d[0x0E] = sum(d[0x30:]) & 0xFF; return bytes(d), len(c), bss, sy
if __name__ == '__main__':
    n, c, b, sy = aplica(open(sys.argv[1], 'rb').read()); open(sys.argv[2], 'wb').write(n); open(sys.argv[2] + '.simbolos.json', 'w').write(__import__('json').dumps(sy)); print('codigo', c, 'ram', b, {k: hex(v) for k, v in sy.items()}, hashlib.sha256(n).hexdigest())
