"""SnapTone leve na imagem da GP-200LT.  apply(image) -> image.  Troca o miolo dos 17 modulos (12 de AMP e 5 de DST). So mexe em bytes: nada de USB.
   uso: python snap_leve.py <entrada.bin> <saida.bin>.   Os bytes compilados estao em snap_blob.json (constroi.py)."""
import sys, json, struct, hashlib
from pathlib import Path
AQ = Path(__file__).resolve().parent
P2F = 0x22D15; v2f = lambda va: P2F + va - 0x80000000
def fnv(b):
    h = 0x811C9DC5
    for x in b: h = ((h ^ x) * 0x1000193) & 0xFFFFFFFF
    return h
def bw(de, para, link=0):
    o = para - (de + 4); assert -(1 << 24) <= o < 1 << 24; s = o < 0; i1, i2 = o >> 23 & 1, o >> 22 & 1
    return struct.pack('<HH', 0xF000 | s << 10 | o >> 12 & 0x3FF, (0xD000 if link else 0x9000) | (1 ^ i1 ^ s) << 13 | (1 ^ i2 ^ s) << 11 | o >> 1 & 0x7FF)
def mov(op, rd, x): return struct.pack('<HH', op | x >> 12 & 15 | (x >> 11 & 1) << 10, (x >> 8 & 7) << 12 | rd << 8 | x & 255)
N = 0x4E68
# tipo: soma do codigo de fabrica, memoria do modulo (ligacao), lista de ajustes, registros, quantos registros, quantos modulos
TIPOS = {'amp': (0x5EC272E9, 0x43470, 0x801C1F48, 0x80161C50, 12, 12), 'dst': (0x30797862, 0x20216808, 0x801A6DE8, 0x80160E10, 5, 5)}
CORTES = ((0x5A0, 0xD70), (0x1024, 0x1112), (0x113C, 0x1232), (0x124E, 0x1490), (0x2018, 0x3F08))   # trechos antigos que saem (0x1112 a 0x113C sao constantes e 0x1232 a 0x124E a saida do preparo)
def modulo(velho, mem, b):
    """codigo novo do modulo (mesmo tamanho) e os ajustes de endereco das entradas novas"""
    c = bytearray(velho); s = b['sim']; aj = []
    for a, z in CORTES: c[a:z] = bytes(z - a)
    def poe(a, x):
        assert not any(c[a:a + len(x)]); c[a:a + len(x)] = x
    r = bytes.fromhex(b['tab'])
    for a, x in b['partes'].items(): poe(int(a, 16), bytes.fromhex(x))
    c[0x4A68:0x4C68] = r + bytes(0x200 - len(r))
    # entradas: FIR B, FIR A e distorcao; r1 = memoria da parte
    for a, o, f in ((0x5A0, 0x9190, 'snap_conv'), (0x990, 0x280, 'snap_conv'), (0x3DA0, 0, 'snap_nl')):
        v = mem + o; poe(a, mov(0xF240, 1, v & 0xFFFF) + mov(0xF2C0, 1, v >> 16) + bw(a + 8, s[f])); aj.append((a, a + 4, v))
    # preparo: snap_ir(r9 = memoria) no lugar dos dois lacos
    poe(0x1024, struct.pack('<H', 0x4648) + bw(0x1026, s['snap_ir'], 1) + bw(0x102A, 0x1490))
    return bytes(c), aj
def lista(d, f, novo, aj):
    """lista de ajustes no arquivo (em f): saem os dos trechos cortados, entram os das entradas novas ; confere como o firmware confere ; devolve quantos ficaram"""
    L = [struct.unpack_from('<2HI', d, f + 8 * i) for i in range(32)]
    M = [x for x in L if not any(a <= x[0] & 0x7FFF < z for a, z in CORTES)] + [(a | 0x8000, z, v) for a, z, v in aj]; assert len(M) <= 32
    for lo, hi, v in M:
        lo &= 0x7FFF; hi &= 0x7FFF
        if hi:
            q = []
            for o in (lo, hi): h1, h2 = struct.unpack_from('<2H', novo, o); q.append((h1 & 15) << 12 | (h1 >> 10 & 1) << 11 | (h2 >> 12 & 7) << 8 | h2 & 255)
            w = q[0] | q[1] << 16
        else: w = struct.unpack_from('<I', novo, lo)[0]
        assert w == v, (hex(lo), hex(w), hex(v))
    for i in range(32): struct.pack_into('<2HI', d, f + 8 * i, *(M[i] if i < len(M) else (0, 0, 0)))
    return len(M)
def troca(d, tipos, a, z, v2f, arq=None):
    """d = bytearray da imagem ; tipos = {nome: (soma antiga, memoria, lista, registros, quantos registros, quantos modulos)} ; a..z = biblioteca no arquivo ; arq = endereco da lista -> arquivo"""
    b = json.loads((AQ / 'snap_blob.json').read_text())
    for tipo, (soma, mem, ls, reg, qtd, nm) in tipos.items():
        feitos = 0; at = a; novo = None
        while (at := d.find(struct.pack('<3I', 0x4F58, 0xF0, N), at, z)) >= 0:
            k = at - 4 + 0xF0; at += 4
            if fnv(d[k:k + N]) != soma: continue
            if novo is None: novo, aj = modulo(bytes(d[k:k + N]), mem, b)
            d[k:k + N] = novo; feitos += 1
        assert feitos == nm, '%s: %d modulos, esperava %d' % (tipo, feitos, nm)
        n = lista(d, (arq or v2f)(ls), novo, aj); h = fnv(novo)
        for i in range(qtd):
            r = v2f(reg) + 0x30 * i; assert struct.unpack_from('<4I', d, r) == (ls, 32, N, soma), 'registro diferente'
            struct.pack_into('<4I', d, r, ls, n, N, h)
def apply(image):
    d = bytearray(image)
    assert d[:4] == b'FRMW' and struct.unpack_from('<I', d, 4)[0] == len(d) - 0x30 and d[0x0E] == sum(d[0x30:]) & 0xFF, 'imagem invalida'
    a, n = struct.unpack_from('<2I', d, 0x38); troca(d, TIPOS, a + 0x30, a + 0x30 + n, v2f)
    d[0x0E] = sum(d[0x30:]) & 0xFF
    return bytes(d)
if __name__ == '__main__':
    n = apply(open(sys.argv[1], 'rb').read()); open(sys.argv[2], 'wb').write(n); print(len(n), hashlib.sha256(n).hexdigest())
