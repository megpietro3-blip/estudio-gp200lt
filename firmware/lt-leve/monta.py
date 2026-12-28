"""Firmware 2.7 da GP-200LT: NAM, CAB, IR e cadeia vazia com menos instrucoes e a mesma saida, bit a bit.
Entrada: a imagem que ../lt-efeitos/monta.py gera. So mexe em arquivo: nada de USB.   uso: python monta.py <entrada.bin> <2.7.bin>"""
import sys, hashlib
from pathlib import Path
A = Path(__file__).resolve().parent; sys.path[:0] = [str(A / 'nam'), str(A / 'cab')]
import nam_leve, cab_leve
n = cab_leve.apply(nam_leve.apply(open(sys.argv[1], 'rb').read())); open(sys.argv[2], 'xb').write(n); print(len(n), hashlib.sha256(n).hexdigest())
