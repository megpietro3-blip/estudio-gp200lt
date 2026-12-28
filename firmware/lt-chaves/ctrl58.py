"""Firmware 2.10 da GP-200LT: os CTRL 5 a 8 passam a funcionar nas chaves (toque, segurar e duas juntas).
O motor da pedaleira ja tem 8 CTRL e o MIDI usa os 8, mas a rotina das chaves da LT parava na funcao 22; os CTRL 5 a 8 sao as funcoes 23 a 26.
Entrada: a imagem que ../lt-leve/monta.py gera. So mexe em arquivo: nada de USB.   uso: python ctrl58.py <2.7.bin> <2.10.bin>   (precisa de keystone-engine)"""
import sys, struct, hashlib
from keystone import Ks, KS_ARCH_ARM, KS_MODE_THUMB
BASE_SHA = '677095ad0018c7db'
P2F = 0x22D15; v2f = lambda va: P2F + va - 0x80000000
ALVO, CODE = 0x80025D22, 0x80178000          # CODE: sobra da animacao de abertura original, que o firmware nao le mais
NOMES = 0x80189000 + 2 * 23                  # tabela de nomes das funcoes na tela
VERSAO = 0x801765A4                          # "mov fp, #27" em ../lt-efeitos/fx.c: a versao que o programa pergunta
ASM = '''cmp r1, #23
bhs novo
b.w 0x80025d26
novo: sub.w r0, r1, #19
cmp r0, #7
bhi fora
bl 0x80028db6
b.w 0x80025e6a
fora: b.w 0x80025df4'''
def asm(s, a): return bytes(Ks(KS_ARCH_ARM, KS_MODE_THUMB).asm(s, a)[0])
def aplica(img):
    d = bytearray(img); assert hashlib.sha256(img).hexdigest().startswith(BASE_SHA), 'nao e a imagem 2.7'
    def troca(va, novo, velho): o = v2f(va); assert len(novo) == len(velho) and d[o:o + len(velho)] == velho, hex(va); d[o:o + len(novo)] = novo
    c = asm(ASM, CODE); troca(CODE, c, bytes.fromhex('8d6c618417d995417913dab85be2d61147e0215c509a5ed0055d008e0980965d')[:len(c)])
    troca(ALVO, asm('b.w 0x%x' % CODE, ALVO), bytes.fromhex('172966d2'))     # era: cmp r1,#23 / bhs sai
    troca(NOMES, struct.pack('<4H', 0x79, 0x7A, 0x7B, 0x7C), bytes(8))       # textos "CTRL 5" a "CTRL 8", que o firmware ja tem
    troca(VERSAO, bytes.fromhex('4ff0d20b'), bytes.fromhex('4ff01b0b'))      # 27 -> 210
    d[0x0E] = sum(d[0x30:]) & 0xFF; return bytes(d)
if __name__ == '__main__':
    n = aplica(open(sys.argv[1], 'rb').read()); open(sys.argv[2], 'xb').write(n); print(len(n), hashlib.sha256(n).hexdigest())
