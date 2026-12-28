"""NAM mais leve: mesma rede, mesma ordem de contas, saida identica. apply(imagem) -> imagem.
So troca codigo dentro da imagem do NAM (SDRAM 0x801D1C00, copiada no boot para a ITCM 0x3E600). Nada fora dela."""
import os,json,base64,hashlib,struct,sys
AQUI=os.path.dirname(os.path.abspath(__file__))
ITCM0,SD0,P2F=0x3E600,0x801D1C00,0x22D15
off=lambda va:P2F+(SD0+va-ITCM0)-0x80000000
FAIXAS=[(0x3E8E4,0x3F074),(0x3F6CA,0x41F74)]            # (inicio, fim) trocados
FIXOS=[(0x3E600,0x3E8E4),(0x3F074,0x3F6CA),(0x41F74,0x455A0)]   # so conferidos: init, veneers, layout, curva, filtro
SHA=json.load(open(os.path.join(AQUI,'sha_orig.json'))) if os.path.exists(os.path.join(AQUI,'sha_orig.json')) else {}
sha=lambda b:hashlib.sha256(bytes(b)).hexdigest()
def apply(image):
    d=bytearray(image); u=lambda o:struct.unpack_from('<I',d,o)[0]
    assert d[:4]==b'FRMW' and u(4)==len(d)-0x30 and d[0x0E]==sum(d[0x30:])&0xFF,'imagem invalida'
    for a,b in FAIXAS+FIXOS: assert sha(d[off(a):off(b)])==SHA['%05X'%a],'trecho %05X nao e o esperado'%a
    J=json.load(open(os.path.join(AQUI,'trechos.json')))
    for a,b in FAIXAS: d[off(a):off(b)]=bytes(b-a)      # sobra zerada
    for a,x in J['trechos']:
        x=base64.b64decode(x); assert any(p<=a and a+len(x)<=q for p,q in FAIXAS); d[off(a):off(a)+len(x)]=x
    d[0x0E]=sum(d[0x30:])&0xFF
    return bytes(d)
if __name__=='__main__':
    src,dst=sys.argv[1:3]; b=open(src,'rb').read()
    if '--aprende' in sys.argv: json.dump({'%05X'%a:sha(b[off(a):off(z)]) for a,z in FAIXAS+FIXOS},open(os.path.join(AQUI,'sha_orig.json'),'w')); SHA.update(json.load(open(os.path.join(AQUI,'sha_orig.json'))))
    n=apply(b); open(dst,'wb').write(n); print(dst,sha(n),sum(x!=y for x,y in zip(b,n)),'bytes mudados')
