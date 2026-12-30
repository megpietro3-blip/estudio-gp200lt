"""Poe o painel (painel.c) na imagem 2.10 da GP-200LT. So mexe em arquivo: nada de USB.   uso: python monta.py <2.10.bin> <saida.bin>   (precisa de ziglang 0.13 e pyelftools)"""
import sys, os, struct, hashlib, subprocess, tempfile
from pathlib import Path
AQ = Path(__file__).resolve().parent; P2F = 0x22D15; v2f = lambda va: P2F + va - 0x80000000 if va >= 0x80000000 else 0x78 + va
CODE, RAM, FIM = 0x80178100, 0x8017B800, 0x8017C800      # sobra da animacao de abertura original, que o firmware nao le mais
AB, AB_FIM = 0x80176AC8, 0x80176F00                       # fim da area de codigo dos efeitos proprios (../lt-efeitos usa ate 0x80176AC4; 0x80176F00 em diante e do CAB leve)
BASE = '0388c15ac0d8bf62'
def compila(usb0):
    import ziglang; from elftools.elf.elffile import ELFFile
    zig = str(Path(ziglang.__file__).parent / ('zig.exe' if os.name == 'nt' else 'zig'))
    # painel.c primeiro e inteiro (codigo e textos), como na 2.13: o que ja existia fica igual byte a byte. O A/B (ab.c) vem depois, com chamadas curtas e -Oz.
    # 2.16: o A/B cresceu e nao cabe mais todo junto do painel; o desenho da pagina (e os textos dele) vai para o fim livre da area dos efeitos proprios (AB..AB_FIM, zerado e sem dono na 2.10)
    ld = 'USB0 = 0x%X; SECTIONS { . = 0x%X; .text : { *p.o(.text*) *p.o(.rodata*) *a.o(.text) } .data : { *(.data*) } .ab 0x%X : { *a.o(.text.abd) *a.o(.rodata*) } . = 0x%X; .bss : { *(EXCLUDE_FILE(*a.o) .bss*) *(EXCLUDE_FILE(*a.o) COMMON) *(.bss*) *(COMMON) } /DISCARD/ : { *(.ARM.*) *(.comment*) } }' % (usb0 | 1, CODE, AB, RAM)
    cc = [zig, 'clang', '-Wall', '-Werror', '-Wno-unused-command-line-argument', '-target', 'thumbv7em-none-eabi', '-mcpu=cortex-m7', '-mfloat-abi=soft', '-ffreestanding', '-fno-builtin', '-c']
    with tempfile.TemporaryDirectory() as t:
        t = Path(t); (t / 'l.ld').write_text(ld)
        subprocess.run(cc + ['-Oz', '-mlong-calls', AQ / 'painel.c', '-o', t / 'p.o'], check=True)      # 2.18: -Oz em vez de -Os libera ~1,2 KB. So tela, USB e cenas: nada aqui mexe no som
        subprocess.run(cc + ['-Oz', AQ / 'ab.c', '-o', t / 'a.o'], check=True)
        subprocess.run([zig, 'ld.lld', '--no-undefined', '-e', 'pn_led', '-T', t / 'l.ld', t / 'p.o', t / 'a.o', '-o', t / 'p.elf'], check=True)
        with open(t / 'p.elf', 'rb') as f:
            e = ELFFile(f); x = e.get_section_by_name('.text'); b = e.get_section_by_name('.bss'); d = e.get_section_by_name('.data'); a = e.get_section_by_name('.ab')
            assert x['sh_addr'] == CODE and not (d and d['sh_size']) and b['sh_addr'] >= RAM and b['sh_addr'] + b['sh_size'] <= FIM and CODE + x['sh_size'] <= RAM
            assert a['sh_addr'] == AB and AB + a['sh_size'] <= AB_FIM, ('A/B nao cabe', a['sh_size'], AB_FIM - AB)
            return x.data(), {s.name: s['st_value'] for s in e.get_section_by_name('.symtab').iter_symbols() if s.name.startswith(('pn_', 'cn_', 'p_', 'vx_', 'ab_'))}, b['sh_size'], a.data()
def mov(alvo, rd=12):      # movw/movt rd, #alvo
    r = b''
    for v, op in ((alvo & 0xFFFF, 0xF240), (alvo >> 16, 0xF2C0)): r += struct.pack('<HH', op | (v >> 11 & 1) << 10 | v >> 12, (v >> 8 & 7) << 12 | rd << 8 | v & 255)
    return r
def bl(de, para):
    v = para - de - 4; s = v >> 31 & 1; i1, i2 = v >> 23 & 1, v >> 22 & 1
    return struct.pack('<HH', 0xF000 | s << 10 | v >> 12 & 0x3FF, 0xD000 | (i1 ^ s ^ 1) << 13 | (i2 ^ s ^ 1) << 11 | v >> 1 & 0x7FF)
def bw(de, para): h, l = struct.unpack('<HH', bl(de, para)); return struct.pack('<HH', h, l & ~0x4000)      # b.w
NOP, NOPW = bytes.fromhex('00bf'), bytes.fromhex('aff30080')
def cenas(d, troca, sy):
    """8 cenas (cenas.h): (onde, o que havia, o que entra). Uma peca chamada (bl) volta ao mesmo lugar; um desvio (b.w) segue sozinho."""
    H = bytes.fromhex
    def t(va, velho, *novo):
        r = b''; velho = H(velho)
        for n in novo: r += n if isinstance(n, bytes) else (bl if n[0] == 'bl' else bw)(va + len(r), sy[n[1]])
        while len(r) < len(velho): r += NOPW if len(velho) - len(r) >= 4 else NOP
        troca(va, r, velho)
    C, B = (lambda n: ('bl', n)), (lambda n: ('b', n)); rot = lambda va: bytes(d[v2f(va):v2f(va) + 4]).hex()
    # rotinas inteiras
    for va, n in ((0x8017FFD8, 'cn_sinc'), (0x80180C00, 'cn_suja'), (0x80182138, 'cn_vol')): t(va, 'f0b503af', B(n))
    t(0x80184600, '70b50446', B('cn_aceso')); t(0x80180D58, rot(0x80180D58), B('cn_codifica')); t(0x80180E9C, rot(0x80180E9C), B('cn_decodifica')); t(0x80174004, rot(0x80174004), C('cn_roda'))
    # pedido de cena
    t(0x801804F4, '072d', H('172d')); t(0x80180384, '032c03d8', H('620703d4'))
    t(0x8018051C, '032d1bd894f83c00b0b194f83c00e840c007ebd0', H('2846'), C('cn_acao'), H('0546ff2d'), bytes([(0x508 - 0x526 - 4 >> 1) & 255, 0xD0]), H('15f0040f'), bytes([(0x558 - 0x52C - 4) >> 1, 0xD1]))
    # primeira e segunda parte da troca
    t(0x80180672, '661e06f00301', C('p_pedido')); t(0x80180696, '11fb005000f14004', C('p_onde')); t(0x80180776, '4ff42670', H('a4f14000')); t(0x8018077C, '11fb0050')
    t(0x8018079A, bytes(d[v2f(0x8018079A):v2f(0x8018079A) + 4]).hex(), H('a4f14002')); t(0x801807AA, '95f83c1031b1012101fa00f2', C('cn_guardou'), H('0146'), H('13e0'))
    t(0x801808FC, '013800f003094ff4267019fb00404030', C('p_onde2')); t(0x8018182A, 'd9f80000', C('p_exp1')); t(0x80181966, '0299481e', C('p_exp2'))
    # preset: carregar e gravar aceitam a presenca de 4 e a de 8
    t(0x80181214, '0f2084f83c00', C('p_pres'))
    for va, v in ((0x80181EBC, 'e6d1'), (0x80181EFC, '07d1'), (0x80181F64, '04d1'), (0x80182170, '07d1')): t(va, '0f28' + v, H('0007'), H(v[:2] + 'd5'))      # lsls r0,#28 ; bpl
    # chaves do pe
    t(0x80189930, 'b8f11b0f39d3b8f11e0f36d8', C('p_pe_a'), H('39d2')); t(0x80189948, 'b8f11700', C('p_pe_guarda')); t(0x801899C0, 'b8f1200f', C('p_pe_b')); t(0x801899D8, 'b8f11e0f', C('p_pe_c')); t(0x801899F4, 'b8f11b01', C('p_pe_qual')); t(0x80189A06, '084601e0', B('p_pe_abre'))
    t(0x80189A0A, 'b8f11700', C('p_pe_guarda')); t(0x80189A22, 'b9f1040f', C('p_pe_foi')); t(0x80189A3C, 'b9f10401', C('p_pe_ult')); t(0x80189A4E, 'b8f1230f', C('p_pe_d'))
    # telas, LEDs e lista de funcoes
    t(0x80184046, '0428', H('0828')); t(0x80184724, '0329', H('0729')); t(0x80184400, '1b2a3dd3232a3bd8', B('p_tecla')); t(0x80184434, '1f2e28bfdff85c90', C('p_cor')); t(0x8018478C, '1b2f13d3232f11d8', B('p_casa')); t(0x80184A40, '1b2911d3232911d8', B('p_led')); t(0x80184B00, '1b2d0bd3232d09d8', B('p_led2'))
    t(0x80187080, '232a10d8162a01d91b2a0cd3', B('p_poe')); t(0x80188B54, '162803d91b2803d3232801d8', B('p_abre'))
    for va, v, n in ((0x8018743E, 'baf1200f', 'baf1240f'), (0x8018745A, 'baf1200f', 'baf1240f'), (0x8018746A, '4ff01f0a', '4ff0230a'), (0x8018781A, '202f', '242f'), (0x8018782E, '2030', '2430'), (0x80187830, '2028', '2428'), (0x80187834, '2038', '2438'), (0x801872E0, '2328', '3228'), (0x801872AA, '0828', '0c28')): t(va, v, H(n))
    t(0x801891E0, '00' * 4, bytes(range(47, 51))); t(0x80189048, '00' * 30, H('8100') * 11, struct.pack('<4H', *range(0xFFF9, 0xFFFD))); t(0x80189290, '00' * 64, b''.join(b'Scene %c'.ljust(17, b'\0') % x for x in b'EFGH'))
def aplica(img):
    d = bytearray(img); assert hashlib.sha256(img).hexdigest().startswith(BASE), 'nao e a imagem 2.10'
    def troca(va, novo, velho): o = v2f(va); assert len(novo) == len(velho) and d[o:o + len(velho)] == velho, (hex(va), d[o:o + len(velho)].hex()); d[o:o + len(novo)] = novo
    usb0 = struct.unpack_from('<I', d, v2f(0x80034588))[0]; c, sy, bss, ab = compila(usb0)
    o = v2f(CODE); d[o:o + FIM - CODE] = c + bytes(FIM - CODE - len(c))
    o = v2f(AB); assert not any(d[o:v2f(AB_FIM)]), 'a area do A/B nao esta livre'; d[o:o + len(ab)] = ab
    troca(0x801765A4, bytes.fromhex('4ff0da0b'), bytes.fromhex('4ff0d20b'))            # versao que o programa pergunta: 210 -> 218
    troca(0x110C8, mov(sy['pn_nivel'] | 1) + bytes.fromhex('6047'), bytes.fromhex('2de9f047334d8046d700')[:10])      # medidor (bx ip)
    troca(0x80034588, struct.pack('<I', sy['pn_usb'] | 1), struct.pack('<I', usb0))
    troca(0xAC78, mov(sy['pn_led'] | 1) + bytes.fromhex('6047'), bytes.fromhex('132828bf704730b40446'))        # bx ip
    troca(0x294C, mov(sy['pn_le'] | 1), mov(0x80023051))
    troca(0xA2C4, struct.pack('<I', sy['pn_carrega'] | 1), struct.pack('<I', 0x8018AF41))     # 2.18: carregar preset passa pelo tempo global
    troca(0x8002326C, struct.pack('<I', sy['pn_grava'] | 1), struct.pack('<I', 0x80188901))
    troca(0x80021656, bl(0x80021656, sy['pn_afina']), bl(0x80021656, 0x800288A4))
    for o, n, v in ((0x1278C, 'pn_muda', 0x8001EF85), (0x12794, 'pn_cria', 0x8001EC79)): troca(o, struct.pack('<I', sy[n] | 1), struct.pack('<I', v))
    for o in (0x8001EEA0, 0x8001F0F6, 0x8001F792): troca(o, bl(o, sy['pn_nome']), bl(o, 0x800275F8))
    troca(0x16118, struct.pack('<I', sy['vx_le'] | 1), struct.pack('<I', 0x161C1))                # comandos VFX: leitura do USB
    troca(0x801768E8, struct.pack('<I', sy['vx_manda'] | 1), struct.pack('<I', 0x16021))        # e a resposta do receptor de efeitos
    # cadeia A/B pela pedaleira (ab.h): giro dos botoes, pagina 3 e o nome A/B no FX Loop
    x = bytes.fromhex
    troca(0x800176B6, bl(0x800176B6, sy['pn_ab_k1']), x('b5f87200')); troca(0x800179E0, bl(0x800179E0, sy['pn_ab_k2']), x('b5f87200'))
    troca(0x80017B56, x('032803d1') + bl(0x80017B5A, sy['pn_ab_k3']) + x('00282fd082e0'), bytes(d[v2f(0x80017B56):v2f(0x80017B64)]))
    troca(0x80017F5A, bl(0x80017F5A, sy['pn_ab_pag']) + x('0146') + NOPW * 3 + NOP, x('b4f87200002814bfa4f87250a4f8721094f87210'))
    for o in range(0x80015000, 0x8002C000, 2):
        if bytes(d[v2f(o):v2f(o) + 4]) == bl(o, 0x80023B7C): troca(o, bl(o, sy['pn_ab_pinta']), bl(o, 0x80023B7C)); print('pagina', hex(o))
    troca(0x80018E70, bl(0x80018E70, sy['pn_ab_modo']), bl(0x80018E70, 0x80028DF6)); troca(0x80018E96, bl(0x80018E96, sy['pn_ab_texto']), bl(0x80018E96, 0x800150CA))
    o = next(o for o in range(0x12700, 0x12900, 4) if struct.unpack_from('<I', d, v2f(o))[0] == 0x801D1401); troca(o, struct.pack('<I', sy['pn_ab_tela'] | 1), struct.pack('<I', 0x801D1401))
    # 2.17: giro do PARA e botao Back da tela de Patch Settings passam por nos (tabela de eventos: pares funcao, codigo; 0x0003 = giro do PARA, 0x30A02 = Back)
    troca(0x800DE2E8, struct.pack('<I', sy['pn_ab_giro'] | 1), struct.pack('<I', 0x80017C89)); troca(0x800DE318, struct.pack('<I', sy['pn_ab_volta'] | 1), struct.pack('<I', 0x80017567))
    cenas(d, troca, sy)
    # 2.15: a lista de funcoes da tela Footswitch (0x80187800) escrevia o nome de cada linha com a rotina de texto de etiqueta (0x80000728), mas as linhas
    # 0x842-0x846 sao botoes: a rotina lia o campo errado, liberava um ponteiro de lixo e a pedaleira travava ao abrir a tela. O original usa a do botao (0x8000BBC6).
    troca(0x80187878, bl(0x80187878, 0x8000BBC6), bl(0x80187878, 0x80000728))
    d[0x0E] = sum(d[0x30:]) & 0xFF; return bytes(d), len(c) + len(ab), bss, sy
if __name__ == '__main__':
    n, c, b, sy = aplica(open(sys.argv[1], 'rb').read()); open(sys.argv[2], 'wb').write(n); print('codigo', c, 'ram', b, {k: hex(v) for k, v in sy.items()}, hashlib.sha256(n).hexdigest())
