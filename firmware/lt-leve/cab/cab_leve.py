"""CAB/IR leve na imagem 2.5 da GP-200LT.  apply(image) -> image.  So mexe em bytes: nada de USB.
   uso: python cab_leve.py <entrada.bin> <saida.bin> [so-cab | so-base]
   Os bytes compilados estao em cab_blob.json e base_blob.json (gerados por constroi.py e constroi_base.py a partir de src/)."""
import sys, json, struct, hashlib
from pathlib import Path
AQ = Path(__file__).resolve().parent
P2F = 0x22D15
MOD, HDR, N = 0x57D480, 0xB8, 0x32A4                 # modulo CAB no arquivo: cabecalho e codigo
SOMA0 = 0x8A982748
REG0, REG = 0x80190718, 0x80161F50                   # funcao que acha o registro ; registro de fabrica do CAB
LIVRE, LIVRE_N = 0x80176F00, 0x100                   # fim (zerado e sem dono) da area dos efeitos proprios
v2f = lambda va: P2F + va - 0x80000000 if va >= 0x80000000 else 0x78 + va
def fnv(b):
    h = 0x811C9DC5
    for x in b: h = ((h ^ x) * 0x1000193) & 0xFFFFFFFF
    return h
def bw(de, para):
    o = para - (de + 4); assert -(1 << 24) <= o < 1 << 24; s = o < 0; i1, i2 = o >> 23 & 1, o >> 22 & 1
    return struct.pack('<HH', 0xF000 | s << 10 | o >> 12 & 0x3FF, 0x9000 | (1 ^ i1 ^ s) << 13 | (1 ^ i2 ^ s) << 11 | o >> 1 & 0x7FF)
def bl(de, para): a, b = struct.unpack('<HH', bw(de, para)); return struct.pack('<HH', a, b | 0x4000)
def modulo(velho, b):
    """codigo novo do modulo (mesmo tamanho) a partir do antigo"""
    c = bytearray(velho); t = bytes.fromhex(b['texto']); r = bytes.fromhex(b['tab']); s = b['sim']
    def poe(a, fim, x): assert len(x) <= fim - a; c[a:fim] = x + bytes(fim - a - len(x))
    poe(0x438, 0x19A8, t)                             # processamento, FFT e soma novos
    poe(0x1B14, 0x1C0C, b'')                          # a multiplicacao antiga sai
    poe(0x2EA4, 0x30A4, r)                            # giros de 64 na ordem nova
    # preparo da IR: no lugar do laco das 16 FFTs, cab_ir(memoria, amostras)
    assert c[0x238:0x23C] == bytes.fromhex('002100bf'), c[0x238:0x23C].hex()
    poe(0x238, 0x2CA, struct.pack('<HH', 0x4620, 0x6831) + bl(0x23C, s['cab_ir']) + bw(0x240, 0x2CA))
    return bytes(c)
def base(d):
    """lacos fixos do audio (empty chain): troca no lugar, sem memoria nova; d = bytearray da imagem"""
    for n, (a, z, x, sha) in json.loads((AQ / 'base_blob.json').read_text()).items():
        x = bytes.fromhex(x); assert len(x) <= z - a and hashlib.sha256(d[v2f(a):v2f(z)]).hexdigest() == sha, 'trecho %s diferente do esperado' % n
        d[v2f(a):v2f(a) + len(x)] = x                  # o resto do trecho antigo fica como estava, sem uso
def apply(image, com_cab=True, com_base=True):
    d = bytearray(image)
    assert d[:4] == b'FRMW' and struct.unpack_from('<I', d, 4)[0] == len(d) - 0x30 and d[0x0E] == sum(d[0x30:]) & 0xFF, 'imagem invalida'
    if com_cab: cab(d)
    if com_base: base(d)
    d[0x0E] = sum(d[0x30:]) & 0xFF
    return bytes(d)
def cab(d):
    b = json.loads((AQ / 'cab_blob.json').read_text())
    k = MOD + HDR
    assert struct.unpack_from('<3I', d, MOD + 4) == (0x335C, HDR, N) and fnv(d[k:k + N]) == SOMA0, 'modulo CAB diferente do esperado'
    assert struct.unpack_from('<12I', d, v2f(REG)) == (0x801C23F0, 14, N, SOMA0, 0x682D5, 0x68639, 0xA000000, 0x68200, 0x2023D000, 0x11800, 0, 0), 'registro do CAB diferente'
    assert d[v2f(REG0):v2f(REG0) + 6] == bytes.fromhex('0a2816d8421f'), 'funcao de registro diferente'
    f = v2f(LIVRE); assert not any(d[f:f + LIVRE_N]), 'area livre ocupada'
    novo = modulo(bytes(d[k:k + N]), b); assert len(novo) == N; d[k:k + N] = novo
    g = bytearray.fromhex(b['reg']); assert len(g) <= LIVRE_N
    for v, w in ((0x11111111, fnv(novo)), (0x22222222, struct.unpack_from('<I', novo, 0x438)[0])):
        p = struct.pack('<I', v); assert g.count(p) == 1; i = g.index(p); g[i:i + 4] = struct.pack('<I', w)
    d[f:f + len(g)] = g; d[v2f(REG0):v2f(REG0) + 4] = bw(REG0, LIVRE)
if __name__ == '__main__':
    n = apply(open(sys.argv[1], 'rb').read(), 'so-base' not in sys.argv, 'so-cab' not in sys.argv); open(sys.argv[2], 'wb').write(n); print(len(n), hashlib.sha256(n).hexdigest())
