"""Ganho e Volume no bloco NAM da GP-200 (base: Custom 0.8.4 R1 do Goaltoday, GPL-3.0). apply(imagem) -> imagem.
So manipula arquivo: nao fala com pedaleira nenhuma.  Uso: python -I motor.py <0.8.4.bin> <saida.bin>   (nunca sobrescreve)"""
import sys, os, re, struct, json, hashlib, math
HERE = os.path.dirname(os.path.abspath(__file__))
BASE_SHA = 'e314706bd53abd22970dcedfaf88806ae7d90c0fb71cb743a523cbd333f275da'
P2F = 0x22309
OLD, OLD_END = 0x800D30E8, 0x800D6040            # tabela de tom antiga (3 x 101 x 5 double): sem uso com este motor
CODE, CODE_END, VOICE, EQT, DEFCAL, POLY, STATE, COUNT = 0x800D3100, 0x800D4300, 0x800D4300, 0x800D4720, 0x800D5320, 0x800D53F0, 0x800D5440, 0x800D5C40
NV, VMAX, NE = 26, 1.5, 51
f2i = lambda v: struct.unpack('<I', struct.pack('<f', v))[0]
off = lambda va: P2F + va - 0x80000000

def lt_source():
    """pega do motor da LT (nosso) o miolo de audio; o resto e proprio da GP-200"""
    s = open(os.path.join(HERE, 'motor.s'), encoding='utf8').read()
    return s

def source(K):
    fl = lambda v: '0x%08X' % f2i(v)
    blk = 64 / 44100
    sub = dict(DEFCAL='0x%08X' % DEFCAL, POLY='0x%08X' % POLY, STATE='0x%08X' % STATE, VOICE='0x%08X' % VOICE, VOICE2='0x%08X' % (VOICE + NV * 20), EQT='0x%08X' % EQT,
        VSCALE=fl((NV - 1) / VMAX / 50), CEILR=fl(math.exp(-blk / K['ceilTau'])), GUARDR=fl(math.exp(-blk / K['guardTau'])), FLOOR=fl(1e-9), GUARD=fl(K['guard']),
        DCA=fl(1 - math.exp(-2 * math.pi * K['dcHz'] / 44100)), QUIET0=fl(K['quiet0']), QUIETS=fl(1 / (K['quiet1'] - K['quiet0'])), INIT='0x8022DA65', ENGINE='0x801582A9')
    s = re.sub('@(\\w+)@', lambda m: sub[m[1]], lt_source()); s = re.sub(r'//[^\n]*', '', s)
    return re.sub(r'\bli (r\d+),(0x[0-9A-Fa-f]+|0)\b', lambda m: 'movw %s,#%d\nmovt %s,#%d' % (m[1], int(m[2], 0) & 0xffff, m[1], int(m[2], 0) >> 16), s)

def assemble(K):
    from keystone import Ks, KS_ARCH_ARM, KS_MODE_THUMB, KS_MODE_V8
    ks = Ks(KS_ARCH_ARM, KS_MODE_THUMB | KS_MODE_V8); s = source(K); L = ['kinit', 'krun', 'kchk', 'kcal', 'kpre', 'kpost']
    code = bytes(ks.asm(s, CODE)[0]); t = bytes(ks.asm(s + '\n.balign 4\n' + '\n'.join('.word %s' % l for l in L), CODE)[0])
    sy = {l: a & ~1 for l, a in zip(L, struct.unpack('<%dI' % len(L), t[-4 * len(L):]))}
    assert CODE + len(code) <= CODE_END, len(code)
    return code, sy

def bw(frm, to):
    o = to - (frm + 4); s = (o >> 24) & 1; i1 = (o >> 23) & 1; i2 = (o >> 22) & 1
    return struct.pack('<HH', 0xF000 | s << 10 | (o >> 12) & 0x3FF, 0x9000 | ((i1 ^ s) ^ 1) << 13 | ((i2 ^ s) ^ 1) << 11 | (o >> 1) & 0x7FF)

def flat(t): return b''.join(struct.pack('<5f', *c) for c in t)

def apply(img, check=True):
    d = bytearray(img)
    if check: assert hashlib.sha256(img).hexdigest() == BASE_SHA, 'nao e o Custom 0.8.4 R1'
    assert d[:4] == b'FRMW' and d[14] == sum(d[0x30:]) & 255
    J = json.load(open(os.path.join(HERE, 'knobs.json'))); code, sy = assemble(J['K'])
    r = bytearray(OLD_END - OLD)
    def at(va, b, lim): 
        assert va + len(b) <= lim and not any(r[va - OLD:va - OLD + len(b)]); r[va - OLD:va - OLD + len(b)] = b
    at(CODE, code, CODE_END); at(VOICE, flat(J['voice'][0]) + flat(J['voice'][1]), EQT); at(EQT, b''.join(flat(t[::2]) for t in J['eq']), DEFCAL)
    h = J['generic']; s16 = lambda v: v - 65536 if v > 32767 else v; g = bytearray(0xC8); struct.pack_into('<2f', g, 0x10, 1.0, h[43] / 1000)
    struct.pack_into('<42f', g, 0x20, *[2 ** (s16(v) / 2048) for v in h[1:43]]); at(DEFCAL, bytes(g), POLY)
    at(POLY, struct.pack('<8f', *[math.log(2) ** n / math.factorial(n) for n in range(7, -1, -1)]), STATE)
    d[off(OLD):off(OLD_END)] = r
    def put(va, old, new): assert bytes(d[off(va):off(va) + len(old)]) == old and len(old) == len(new), hex(va); d[off(va):off(va) + len(new)] = new
    old = lambda va, n=4: bytes(d[off(va):off(va) + n])
    assert old(0x800D2A50).hex() == '46f2400c' and old(0x800D2A62).hex() == 'd0b502af', (old(0x800D2A50).hex(), old(0x800D2A62).hex())
    put(0x800D2A50, old(0x800D2A50), bw(0x800D2A50, sy['kinit'])); put(0x800D2A62, old(0x800D2A62), bw(0x800D2A62, sy['krun']))
    put(0x800D30B8, b'Input\0Output\0', b'Gain\0\0Volume\0'); put(0x80159E04, b'Input\0Output\0', b'Gain\0\0Volume\0')   # nomes na tela
    put(0x800D1DC4, bytes.fromhex('c0f20201'), bytes.fromhex('c0f20211'))     # avisa os programas: bit 24 das capacidades (movt r1,#0x102)
    d[14] = sum(d[0x30:]) & 255
    return bytes(d), sy, len(code)

if __name__ == '__main__':
    o, sy, n = apply(open(sys.argv[1], 'rb').read()); open(sys.argv[2], 'xb').write(o)
    print(len(o), hashlib.sha256(o).hexdigest(), 'codigo', n, {k: hex(v) for k, v in sy.items()})
