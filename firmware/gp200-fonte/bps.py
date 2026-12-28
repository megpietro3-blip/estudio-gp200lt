"""Gera e aplica patches BPS. uso: bps.py criar ORIGEM ALVO PATCH | aplicar ORIGEM PATCH SAIDA"""
import sys,zlib
K=12
def num(n):
    o=bytearray()
    while True:
        x=n&127; n>>=7
        if n==0: o.append(x|128); return bytes(o)
        o.append(x); n-=1
def mlen(a,i,b,j):
    n=min(len(a)-i,len(b)-j); k=0; s=64
    while k<n:
        s=min(s,n-k)
        if a[i+k:i+k+s]==b[j+k:j+k+s]: k+=s; s=min(s*2,1<<16)
        elif s==1: break
        else: s=max(1,s//2)
    return k
def ops(S,T):
    ix={}
    for i in range(0,len(S)-K+1,4): ix.setdefault(S[i:i+K],i)
    t=lit=0; d=0; out=[]; tx={}; tp=0
    def flush():
        if t>lit: out.append(('L',lit,t-lit,0))
    while t<len(T):
        while tp+K<=t: tx.setdefault(T[tp:tp+K],tp); tp+=4
        best=(0,None,0)
        same=mlen(S,t,T,t) if t<len(S) and S[t]==T[t] else 0
        if same>=4: best=(same,'S',t)
        if best[0]<K and 0<=t+d<len(S) and S[t+d]==T[t]:
            n=mlen(S,t+d,T,t)
            if n>=6 and n>best[0]: best=(n,'C',t+d)
        if best[0]<K:
            w=T[t:t+K]
            for D,m,k in ((S,'C',ix.get(w)),(T,'R',tx.get(w)),(T,'R',t-1 if t and w==T[t-1:t]*K else None)):
                if k is not None and len(w)==K:
                    n=mlen(D,k,T,t)
                    if n>best[0]: best=(n,m,k)
        if best[1]:
            flush(); n,m,k=best; out.append((m,t,n,k)); t+=n; lit=t
            if m=='C': d=k-(t-n)
        else: t+=1
    flush(); return out
def criar(S,T):
    o=bytearray(b'BPS1'+num(len(S))+num(len(T))+num(0)); so=to=0; L=ops(S,T)
    for m,t,n,k in L:
        o+=num((n-1)<<2|'SLCR'.index(m))
        if m=='L': o+=T[t:t+n]
        elif m=='C': r=k-so; o+=num(abs(r)<<1|(r<0)); so=k+n
        elif m=='R': r=k-to; o+=num(abs(r)<<1|(r<0)); to=k+n
    for x in (S,T): o+=zlib.crc32(x).to_bytes(4,'little')
    o+=zlib.crc32(o).to_bytes(4,'little'); return bytes(o),L
def aplicar(S,P):
    if P[:4]!=b'BPS1' or zlib.crc32(P[:-4])!=int.from_bytes(P[-4:],'little'): raise ValueError('patch danificado')
    p=4
    def g():
        nonlocal p
        r=0; s=1
        while True:
            x=P[p]; p+=1; r+=(x&127)*s
            if x&128: return r
            s<<=7; r+=s
    a,b,c=g(),g(),g(); p+=c
    if len(S)!=a or zlib.crc32(S)!=int.from_bytes(P[-12:-8],'little'): raise ValueError('arquivo de origem errado')
    o=bytearray(); so=to=0
    while p<len(P)-12:
        x=g(); n=(x>>2)+1; m=x&3
        if m==0: o+=S[len(o):len(o)+n]
        elif m==1: o+=P[p:p+n]; p+=n
        else:
            r=g(); r=-(r>>1) if r&1 else r>>1
            if m==2: so+=r; o+=S[so:so+n]; so+=n
            else:
                to+=r
                for _ in range(n): o.append(o[to]); to+=1
    if len(o)!=b or zlib.crc32(o)!=int.from_bytes(P[-8:-4],'little'): raise ValueError('resultado errado')
    return bytes(o)
if __name__=='__main__':
    r=lambda f:open(f,'rb').read()
    if sys.argv[1]=='criar': open(sys.argv[4],'wb').write(criar(r(sys.argv[2]),r(sys.argv[3]))[0])
    else: open(sys.argv[4],'wb').write(aplicar(r(sys.argv[2]),r(sys.argv[3])))
