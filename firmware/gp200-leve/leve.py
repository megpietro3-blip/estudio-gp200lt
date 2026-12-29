"""NAM, CAB/IR, SnapTone e custo fixo mais leves na GP-200 comum.  apply(imagem 2.4, oficial 1.8.0) -> imagem.  So mexe em arquivo: nada de USB.
uso: python -I leve.py <2.4.bin> <oficial-1.8.0.bin> <saida.bin> [nam] [cab] [snap] [base] [aviso]    (sem os nomes: tudo menos snap, que entra na 2.12, depois do painel)
NAM e CAB sao os mesmos da GP-200LT (../lt-leve). Os lacos fixos sao da GP-200 (src/base.S -> base_blob.json)."""
import sys, json, struct, hashlib, base64, importlib.util
from pathlib import Path
AQ = Path(__file__).resolve().parent; LT = AQ.parent / 'lt-leve'
P2F = 0x22309
v2f = lambda va: P2F + va - 0x80000000 if va >= 0x80000000 else 0x78 + va
sha = lambda b: hashlib.sha256(bytes(b)).hexdigest()
def fnv(b):
    h = 0x811C9DC5
    for x in b: h = ((h ^ x) * 0x1000193) & 0xFFFFFFFF
    return h
# ---- NAM: imagem na SDRAM, copiada no boot para a ITCM 0x3E600
NAM = lambda va: v2f(0x801D5DE0) + va - 0x3E600
NAM_SHA = '8cd7d42544af2add936ef1e18d2473c4b889bdee26e80836755008a9de4aa4a3'
FAIXAS = [(0x3E8E4, 0x3F074), (0x3F6CA, 0x41F74)]
def nam(d):
    a, z = NAM(0x3E600), NAM(0x455A0); assert sha(d[a:z]) == NAM_SHA, 'NAM diferente do esperado'
    for a, b in FAIXAS: d[NAM(a):NAM(b)] = bytes(b - a)
    for a, x in json.loads((LT / 'nam/trechos.json').read_text())['trechos']:
        x = base64.b64decode(x); assert any(p <= a and a + len(x) <= q for p, q in FAIXAS); d[NAM(a):NAM(a) + len(x)] = x
# ---- CAB: o modulo de fabrica (que vem do 1.8.0 da pessoa) com o miolo leve, no lugar do modulo do Custom 0.8.4
MOD, HDR, N, SOMA_LT, SOMA_GT = 0x55BFC4, 0xB8, 0x32A4, 0x8A982748, 0x0C6069DC
REG, LISTA = 0x8015BC14, 0x80187204                   # registro do CAB ; lista de ajustes de fabrica, sem uso no Custom 0.8.4 (so os 2 ultimos pares sao lidos)
AJUSTES = (0x00E880E0, 0x2023D004, 0x043C8438, 0x2023D004, 0x19B699AE, 0x2023D004, 0x1A6A9A62, 0x2023D004, 0x0000801C, 0x2023D000)
def cab(d, oficial):
    e = importlib.util.spec_from_file_location('cab_leve', LT / 'cab/cab_leve.py'); c = importlib.util.module_from_spec(e); e.loader.exec_module(c)
    k = MOD + HDR; assert struct.unpack_from('<3I', d, MOD + 4) == (0x335C, HDR, N) and fnv(d[k:k + N]) == SOMA_GT, 'modulo CAB diferente do esperado'
    i = oficial.find(bytes(d[MOD:MOD + HDR])); assert i > 0; f = bytes(oficial[i + HDR:i + HDR + N]); assert fnv(f) == SOMA_LT, 'modulo de fabrica diferente do esperado'
    r = v2f(REG); assert struct.unpack_from('<12I', d, r) == (LISTA + 88, 1, N, SOMA_GT, 0x682D5, 0x68639, 0xA000000, 0x68200, 0x2023D000, 0x11800, 0, 0), 'registro do CAB diferente'
    l = v2f(LISTA); assert struct.unpack_from('<2I', d, l) == AJUSTES[:2] and struct.unpack_from('<2I', d, l + 88) == AJUSTES[-2:], 'lista de ajustes diferente'
    novo = c.modulo(f, json.loads((LT / 'cab/cab_blob.json').read_text())); assert len(novo) == N; d[k:k + N] = novo
    struct.pack_into('<10I', d, l, *AJUSTES); struct.pack_into('<4I', d, r, LISTA, len(AJUSTES) // 2, N, fnv(novo))
# ---- SnapTone: um modulo para os 5 de DST e outro para os 5 de AMP, com a lista de ajustes dentro da biblioteca
def snap(d):
    e = importlib.util.spec_from_file_location('snap_leve', LT / 'snap/snap_leve.py'); s = importlib.util.module_from_spec(e); e.loader.exec_module(s)
    a, n = struct.unpack_from('<2I', d, 0x38); a += 0x30; f2v = lambda f: 0x80000000 + f - P2F
    s.troca(d, {'dst': (0xD853DB84, 0x20216808, 0x81442D5C, f2v(0x17CF2D), 5, 1), 'amp': (0x70435CFF, 0x43470, 0x8150CA9C, f2v(0x17DD6D), 5, 1)}, a, a + n, v2f, lambda v: a + v - 0x813BA000)
# ---- custo fixo
def base(d):
    for n, (a, z, x, s) in json.loads((AQ / 'base_blob.json').read_text()).items():
        x = bytes.fromhex(x); assert len(x) <= z - a and sha(d[v2f(a):v2f(z)]) == s, 'trecho %s diferente do esperado' % n
        d[v2f(a):v2f(a) + len(x)] = x                  # o resto do trecho antigo fica como estava, sem uso
# ---- aviso aos programas: bit 25 das capacidades (HELLO), ao lado do bit 24 dos knobs
def aviso(d):
    o = v2f(0x800D1DC4); assert d[o:o + 4] == bytes.fromhex('c0f20211'), 'capacidades diferentes do esperado'; d[o:o + 4] = bytes.fromhex('c0f20231')
def apply(image, oficial, partes=('nam', 'cab', 'base', 'aviso')):
    d = bytearray(image); assert d[:4] == b'FRMW' and struct.unpack_from('<I', d, 4)[0] == len(d) - 0x30 and d[14] == sum(d[0x30:]) & 255, 'imagem invalida'
    if 'nam' in partes: nam(d)
    if 'cab' in partes: cab(d, oficial)
    if 'snap' in partes: snap(d)
    if 'base' in partes: base(d)
    if 'aviso' in partes: aviso(d)
    d[14] = sum(d[0x30:]) & 255; return bytes(d)
if __name__ == '__main__':
    n = apply(open(sys.argv[1], 'rb').read(), open(sys.argv[2], 'rb').read(), sys.argv[4:] or ('nam', 'cab', 'base', 'aviso')); open(sys.argv[3], 'wb').write(n); print(len(n), sha(n))
