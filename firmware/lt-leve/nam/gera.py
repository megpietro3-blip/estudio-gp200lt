"""Gera nam_leve.s (Thumb-2/VFPv5) : novo processo de bloco, reamostragem e rede A2 Lite.
Mesma conta, na mesma ordem e com as mesmas instrucoes FP (vfma nas camadas, vmla no resto) -> saida identica bit a bit."""
import sys
O=[]; e=lambda *a:[O.append('  '+x.strip()) for s in a for x in s.split(';') if x.strip()]
lab=lambda n:O.append(n+':')
_n=[0]
def new(p='L'): _n[0]+=1; return '.%s%d'%(p,_n[0])
S=lambda a,n:'{s%d-s%d}'%(a,a+n-1) if n>1 else '{s%d}'%a
BASE=0x3E8E0; PROC=0x3E8E4; FIMA=0x3F074; NET=0x3F6CA; L6=0x3FE04; L15=0x40E7C; FIM=0x41F74; CURVA=0x41F74; TAB=0x42108
def org(a): O.append('  .org 0x%X, 0x00'%(a-BASE))
def alinha(): O.append('  .p2align 3')      # BASE e multiplo de 8: laco quente em 8 bytes, busca de 64 bits da ITCM
# ------------------------------------------------------------------ pecas da camada
def tap(p):
    """4 amostras x 3 saidas x 3 entradas; peso em r7, dado em p"""
    e('vldmia r7!,'+S(12,9))
    for h in (0,2):
        e('vldmia %s!,'%p+S(21,6))
        for c in range(3):
            for j in range(2):
                for o in range(3): e('vfma.f32 s%d,s%d,s%d'%(3*(h+j)+o,21+3*j+c,12+3*c+o))
def bias4():
    for j in range(4): e('vldmia r8%s,'%('!' if j==3 else '')+S(3*j,3))
def fim_grupo(u,out,conv,last):
    e('vldmia r11!,'+S(12,4),'vldmia r8!,'+S(16,3))
    for j in range(4):
        for o in range(3): e('vfma.f32 s%d,s%d,s%d'%(3*j+o,12+j,16+o))
    for i in range(12): e('vmul.f32 s%d,s%d,s31'%(12+i,i))
    for i in range(12): e('vmaxnm.f32 s%d,s%d,s%d'%(i,i,12+i))
    e('vldmia r10,'+S(12,12))
    for i in range(12): e('vadd.f32 s%d,s%d,s%d'%(12+i,12+i,i))
    e('vstmia r10!,'+S(12,12))
    if last: e('sub r8,r8,#0x18')
    else:
        e('vldmia r8!,'+S(18,9),'sub.w %s,%s,#48'%(u,u))
        for h in (0,1):
            e('vldmia r8,'+S(12,3),'vldmia r8,'+S(15,3))
            for c in range(3):
                for j in range(2):
                    for o in range(3): e('vfma.f32 s%d,s%d,s%d'%(12+3*j+o,6*h+3*j+c,18+3*c+o))
            e('vldmia %s!,'%u+S(6*h,6))
            for i in range(6): e('vadd.f32 s%d,s%d,s%d'%(12+i,12+i,6*h+i))
            e('vstmia %s!,'%out+S(12,6))
        e('sub.w r8,r8,#0x3C')
    e('sub.w r7,r7,#%d'%conv)
def espelho(carrega=True):
    """anel com 8 amostras repetidas depois do fim. r3=anel, r1=posicao escrita, r2=tamanho"""
    B,X,F=new('E'),new('E'),new('E')
    if carrega: e('ldr r1,[r0,#0x34]','ldr r2,[r0,#0x14]','ldr r3,[r0,#8]')
    e('sub.w r12,r2,#8','cmp r1,#8','blo '+B,'cmp r1,r12','bls '+F)
    e('add.w r2,r2,r2,lsl #1','add.w r2,r3,r2,lsl #2','vldmia r2,'+S(0,24),'vstmia r3,'+S(0,24),'b '+F)
    lab(B); e('add.w r2,r2,r2,lsl #1','cmp r1,r12','add.w r2,r3,r2,lsl #2','bhi '+X)
    e('vldmia r3,'+S(0,24),'vstmia r2,'+S(0,24),'b '+F)
    lab(X); e('vldmia r2,'+S(0,6),'vstmia r3,'+S(0,6),'adds r3,#72','adds r2,#72','vldmia r3,'+S(0,6),'vstmia r2,'+S(0,6))
    lab(F)
def entrada_camada(last,out):
    e('ldmia.w r0,{r1,r2,r3,r7,r8,r9,r12}','add.w r4,r12,#8','subs r5,r4,r7','it lt','movlt r5,r4','str r5,[r0,#0x18]')
    if not last: e('ldr r%d,[r0,#0x34]'%out,'add.w r{0},r{0},r{0},lsl #1'.format(out),'add.w r{0},r3,r{0},lsl #2'.format(out))
    e('add.w r8,r8,r8,lsl #1','add.w r7,r7,r7,lsl #1','add.w r12,r12,r12,lsl #1')
def nucleo6(nome,last):
    lab(nome); e('push {lr}','mov lr,r12'); L=new(); G=new(); lab(L)
    entrada_camada(last,9)
    e('add.w r6,r2,r12,lsl #2')
    for r in (5,4,3): e('subs.w r12,r12,r8','it mi','addmi r12,r7','add.w r%d,r2,r12,lsl #2'%r)
    e('subs.w r12,r12,r8','it mi','addmi r12,r7','subs.w r8,r12,r8','it mi','addmi r8,r7')
    e('mov r7,r1','add.w r1,r2,r8,lsl #2','add.w r2,r2,r12,lsl #2','add.w r8,r7,#0xD8','movs.w r12,#2')
    alinha(); lab(G); bias4()
    for p in range(6): tap('r%d'%(p+1))
    fim_grupo('r6','r9',0xD8,last); e('subs.w r12,r12,#1','bne.w '+G)
    e('sub.w r10,r10,#96','sub.w r11,r11,#32')
    if last: e('pop {pc}'); return
    espelho(); e('adds r0,#0x1C','subs.w lr,lr,#1','bne.w '+L,'pop {pc}')
def nucleo15(nome):
    """tabela de 15 ponteiros em [sp] de quem chama (sp+4 aqui)"""
    lab(nome); e('push {lr}','mov lr,r12'); L=new(); G=new(); lab(L)
    entrada_camada(False,6); e('mov r9,r1','add.w r4,sp,#%d'%(4+60))
    for k in range(15):
        e('add.w r1,r2,r12,lsl #2','str r1,[r4,#-4]!')
        if k<14: e('subs.w r12,r12,r8','it mi','addmi r12,r7')
    e('mov r7,r9','add.w r8,r7,#540','mov r9,r4','movs.w r12,#2')
    alinha(); lab(G); bias4()
    for b in range(3):
        e('ldmia.w r9,{r1,r2,r3,r4,r5}')
        for p in range(5): tap('r%d'%(p+1))
        e('stmia.w r9!,{r1,r2,r3,r4,r5}')
    fim_grupo('r5','r6',540,False); e('sub.w r9,r9,#60','subs.w r12,r12,#1','bne.w '+G)
    e('sub.w r10,r10,#96','sub.w r11,r11,#32'); espelho(); e('adds r0,#0x1C','subs.w lr,lr,#1','bne.w '+L,'pop {pc}')
SALVA=('push.w {r4,r5,r6,r7,r8,r9,r10,r11,lr}','sub sp,#4','vpush {d8-d15}')
VOLTA=('vpop {d8-d15}','add sp,#4','pop.w {r4,r5,r6,r7,r8,r9,r10,r11,pc}')
def rede():
    lab('rede_pub'); e(*SALVA); e('ldr r1,[r1]','ldr r2,[r2]','bl rede'); e(*VOLTA)
    # rede(r0=ctx, r1=8 entradas, r2=8 saidas, pode ser o mesmo lugar)
    lab('rede'); e('push {r0,r1,r2,lr}','sub sp,#60','mov r11,r1')
    e('ldrd r4,r3,[r0,#0x3D4]','ldr r5,[r0,#0x18]','vldmia r4,'+S(0,3),'add.w r6,r5,r5,lsl #1','add.w r6,r3,r6,lsl #2')
    for h in (0,1):
        e('vldmia r1!,'+S(3,4))
        for j in range(4):
            for o in range(3): e('vmul.f32 s%d,s%d,s%d'%(7+3*j+o,o,3+j))
        e('vstmia r6!,'+S(7,12))
    e('mov r1,r5','ldr r2,[r0,#0xC]'); espelho(False)
    e('add.w r10,r0,#0x354','movs r1,#0')
    for d in range(4): e('vmov d%d,r1,r1'%d)
    e('mov r2,r10','vstmia r2!,'+S(0,8),'vstmia r2!,'+S(0,8),'vstmia r2!,'+S(0,8),'vldr s31,.Kslope1')
    e('mov.w r12,#14','bl camada6','mov.w r12,#2','bl camada15','mov.w r12,#6','bl camada6','bl camada6f')
    e('ldr r0,[sp,#60]','ldr r5,[sp,#68]','add.w r1,r0,#0x2A0','ldr.w r4,[r0,#0x3D4]','movw r6,#0x1C74','add r4,r6','add.w r3,r4,#0xC0','vldmia r3,'+S(28,2),'movs r6,#2')
    H=new(); lab(H); e('mov r2,r4','mov r3,r1')
    for j in range(4): e('vmov.f32 s%d,s28'%j)
    e('vldmia r3!,'+S(4,12))
    for t in range(16):
        if t%4==0: e('vldmia r2!,'+S(16,12))
        for c in range(3):
            for j in range(4): e('vmla.f32 s%d,s%d,s%d'%(j,4+3*((t+j)%4)+c,16+3*(t%4)+c))
        if t<15: e('vldmia r3!,'+S(4+3*(t%4),3))
    for j in range(4): e('vmul.f32 s%d,s29,s%d'%(j,j))
    e('vstmia r5!,'+S(0,4),'adds r1,#48','subs r6,#1','bne.w '+H)
    e('sub.w r2,r1,#96','vldmia r1!,'+S(0,24),'vstmia r2!,'+S(0,24),'vldmia r1,'+S(0,21),'vstmia r2,'+S(0,21))
    e('add sp,#72','pop {pc}'); O.append('  .balign 4'); O.append('.Kslope1: .word 0x3C23D70A')
def camadas_pub():
    lab('c6_pub'); e(*SALVA); e('ldr r2,[r0,#8]','ldrd r11,r10,[r1]','vldr s31,.Kslope','mov.w r12,#1','cbz r2,1f','bl camada6','b 2f'); lab('1'); e('bl camada6f'); lab('2'); e(*VOLTA)
    lab('c15_pub'); e(*SALVA); e('sub sp,#60','ldrd r11,r10,[r1]','vldr s31,.Kslope','mov.w r12,#1','bl camada15','add sp,#60'); e(*VOLTA)
    O.append('  .balign 4'); O.append('.Kslope: .word 0x3C23D70A')
# ------------------------------------------------------------------ reamostragem: 4 saidas de cada vez
def volta(st,sinal,n):
    """n rodadas de 3 coeficientes x 4 saidas; r0-r3 coef (centro), r4-r7 dado (um depois do mais novo)"""
    L=new(); e('movs.w r8,#%d'%n); alinha(); lab(L)
    for k in range(4): e('vldmdb r%d!,'%(4+k)+S(16+3*k,3))
    for k in range(4):
        for t in range(3): e('vldr s%d,[r%d,#%d]'%(4+3*k+t,k,sinal*(t-1)*st))
        e('%sw r%d,r%d,#%d'%('add' if sinal>0 else 'sub',k,k,3*st))
    for t in range(3):
        for k in range(4): e('vmla.f32 s%d,s%d,s%d'%(k,4+3*k+t,16+3*k+2-t))
    e('subs.w r8,r8,#1','bne.w '+L)
def sobe4():
    """r9 fase, r10 dado (um depois), r11 tabela+640, r12 saida; s28=160 s30=0"""
    for k in range(4): e('add.w r%d,r11,r9,lsl #2'%k,'mov r%d,r10'%(4+k),'add.w r9,r9,#147','cmp.w r9,#160','itt hs','subhs.w r9,r9,#160','addhs.w r10,r10,#4')
    for k in range(4): e('vmov.f32 s%d,s30'%k)
    volta(640,1,7); e('ldr.w r8,.Kesp')
    for k in range(4): e('sub.w r%d,r8,r%d'%(k,k))
    volta(640,-1,7); e('sub.w r8,r11,#1280')
    for k in range(4):
        X=new(); e('cmp.w r%d,r8'%k,'bne '+X,'vldr s4,[r11,#-640]','vldr s5,[r%d,#-4]'%(4+k),'vmla.f32 s%d,s4,s5'%k); lab(X)
    for k in range(4): e('vmul.f32 s%d,s%d,s28'%(k,k))
    e('vstmia r12!,'+S(0,4))
def desce4():
    """r9 fase, r10 dado, r11 tabela+588; s28=147 s30=0; lr preservado em [sp,#0x14]"""
    for k in range(4): e('add.w r%d,r11,r9,lsl #2'%k,'mov r%d,r10'%(4+k),'add.w r9,r9,#13','cmp.w r9,#147','itt hs','subhs.w r9,r9,#147','addhs.w r10,r10,#4','add.w r10,r10,#4')
    for k in range(4): e('vmov.f32 s%d,s30'%k)
    volta(588,1,7); e('ldr.w r8,.Kesp2','ldr.w lr,.Kmeio')
    for k in range(4): e('vldmdb r%d!,'%(4+k)+S(16+3*k,3))
    for k in range(4):
        a=4+3*k; e('vldr s%d,[r%d,#-588]'%(a,k),'cmp r%d,lr'%k,'it ls','vldrls s%d,[r%d]'%(a+1,k),'sub.w r%d,r8,r%d'%(k,k),'it hi','vldrhi s%d,[r%d]'%(a+1,k),'vldr s%d,[r%d,#-588]'%(a+2,k),'subw r%d,r%d,#1764'%(k,k))
    for t in range(3):
        for k in range(4): e('vmla.f32 s%d,s%d,s%d'%(k,4+3*k+t,16+3*k+2-t))
    volta(588,-1,7); e('subw r8,r11,#1176')
    for k in range(4): e('cmp.w r%d,r8'%k,'ittt hs','vldrhs s4,[r%d,#588]'%k,'vldrhs s5,[r%d,#-4]'%(4+k),'vmlahs.f32 s%d,s4,s5'%k)
    for k in range(4): e('vmul.f32 s%d,s%d,s28'%(k,k))
# ------------------------------------------------------------------ processo de um bloco
def ganho(dst,off):
    """botao 0..100 -> ganho pela curva, igual ao original (NaN/inf -> 50, limita 0..100)"""
    A,B=new(),new()
    e('vldr s0,.K50','cmp r3,#0','vmov.f32 s2,s0','it ne','vldrne s2,[r3,#%d]'%off,'vmov r0,s2','and r0,r0,#0x7F800000','cmp.w r0,#0x7F800000','vseleq.f32 s2,s0,s2','vldr s0,.K100','vcmp.f32 s2,#0','vmrs apsr_nzcv,fpscr','it mi','vmovmi.f32 s2,s30','vcmp.f32 s2,s0','vmrs apsr_nzcv,fpscr','vselgt.f32 s2,s0,s2','vcvt.u32.f32 s4,s2','vmov r6,s4','cmp r6,#0x63','bls '+A,'vldr s%d,.Kmax'%dst,'b '+B)
    lab(A); e('vcvt.f32.u32 s4,s4','ldr r0,.Kcurva','add.w r6,r0,r6,lsl #2','vldr s%d,[r6]'%dst,'vsub.f32 s2,s2,s4','vldr s4,[r6,#4]','vsub.f32 s4,s4,s%d'%dst,'vmla.f32 s%d,s2,s4'%dst); lab(B)
def processo():
    # pilha: 0 I, 4 buf, 8 n, C estado r7, 10 resta/M, 14 livre(lr), 18 fase, 1C dado, 20 escritas do anel, 24 r12, 28 ganho alvo saida, 2C livre
    lab('processo'); e('push.w {r4,r5,r6,r7,r8,r9,r10,r11,lr}','sub sp,#4','ldr r7,[sp,#40]','cbz r7,1f','ldrb r7,[r7]','cbz r7,9f'); lab('1')
    e('add.w r7,r0,#0x13C00','add.w r7,r7,#0x1F4','ldr r4,[r7,#0x10]','cbz r4,9f','ldr r4,[r7,#0x14]','cbnz r4,9f','cmp r2,#0x40','bls 2f','movs r4,#1'); lab('8'); e('str r4,[r7,#0x14]'); lab('9'); e('add sp,#4','pop.w {r4,r5,r6,r7,r8,r9,r10,r11,pc}')
    O.append('  .balign 4')
    for n,v in (('K50','0x42480000'),('K100','0x42C80000'),('Kmax','0x417D953A'),('Kcoef1','0x3B14707A')): O.append('.%s: .word %s'%(n,v))
    lab('2'); e('ldr r4,.Kcan','ldmia.w r0,{r5,r6,r8,r9}','cmp r5,r4','ittt eq','cmpeq r6,r4','cmpeq r8,r4','cmpeq r9,r4','bne 3f','ldmia.w r7,{r5,r6,r8,r9}','cmp r5,r4','ittt eq','cmpeq r6,r4','cmpeq r8,r4','cmpeq r9,r4','beq 4f'); lab('3'); e('movs r4,#2','b 8b')
    lab('4'); e('vpush {d8-d15}','sub sp,#0x30','stmia.w sp,{r0,r1,r2,r7}','movs r5,#0','vmov s30,r5'); ganho(20,0); ganho(16,4)
    e('cmp r2,#0','beq.w .Lsai','vstr s16,[sp,#0x28]')
    # entrada: suaviza o ganho e guarda no anel duplo de 128
    e('ldr r0,[sp]','add.w r3,r0,#0x13C00','add.w r3,r3,#0x214','vldr s0,[r7,#0x18]','vldr s22,.Kcoef1','ldr.w r4,[r7,#0x420]','add.w r5,r4,r2','and r5,r5,#127','str.w r5,[r7,#0x420]','ldr.w r5,[r7,#0xC88]','add r5,r2','str.w r5,[r7,#0xC88]')
    e('adds r4,#1','and r4,r4,#127','add.w r5,r3,r4,lsl #2','add.w r10,r5,#4','cmp r4,#44','it lo','addlo.w r10,r10,#512','mov r6,r2')
    lab('5'); e('cmp r6,#8','blo 6f','cmp r4,#120','bhi 6f')
    for i in range(8): e('vldr s%d,[r1,#%d]'%(8+i,8*i))
    for i in range(8): e('vsub.f32 s2,s20,s0','vmla.f32 s0,s2,s22','vmul.f32 s%d,s%d,s0'%(8+i,8+i))
    e('add.w r8,r5,#512','vstmia r5!,'+S(8,8),'vstmia r8,'+S(8,8),'adds r1,#64','adds r4,#8','subs r6,#8','b 7f')
    lab('6'); e('vsub.f32 s2,s20,s0','vmla.f32 s0,s2,s22','vldr s8,[r1]','adds r1,#8','vmul.f32 s8,s8,s0','vstr s8,[r5,#512]','vstmia r5!,{s8}','adds r4,#1','subs r6,#1')
    lab('7'); e('beq 1f','cmp r4,#128','bne 5b','movs r4,#0','mov r5,r3','b 5b'); lab('1'); e('vstr s0,[r7,#0x18]')
    # quantas amostras de 48 kHz: M = ceil((160n - fase)/147)
    e('ldr.w r9,[r7,#0x424]','movs r0,#160','mul r1,r2,r0','subs.w r1,r1,r9','add.w r0,r1,#146','movs r3,#147','udiv r0,r0,r3','mul r3,r0,r3','subs r3,r3,r1','str.w r3,[r7,#0x424]')
    e('movs r1,#0','str r1,[sp,#0x20]','ldr r1,[sp]','add.w r12,r1,#0x14600','add.w r12,r12,#0x2C','ldr.w r3,[r7,#0xC78]','add.w r12,r12,r3,lsl #2')
    lab('.Lsobe'); e('str r0,[sp,#0x10]','ldr.w r11,.Ktab640','vldr s28,.K160','vmov.f32 s30,s31' if 0 else 'movs r1,#0','vmov s30,r1','bl sobe4','ldr r0,[sp,#0x10]','ldr r1,[sp]','add.w r1,r1,#0x14600','adds r1,#0x2C','subs r0,#4','it mi','addmi.w r12,r12,r0,lsl #2','sub.w r2,r12,r1','cmp r2,#32','blo.w .Lmenos')
    e('str r0,[sp,#0x10]','strd r9,r10,[sp,#0x18]','str.w r12,[sp,#0x24]','ldr r0,[sp]','adds r0,#0x10','mov r2,r1','bl rede')
    # tira o DC do silencio, guarda no anel duplo da descida
    e('ldr r7,[sp,#0xC]','ldr r0,[sp]','movs r5,#0','vmov s8,r5','add.w r1,r0,#0x16000','addw r1,r1,#0x7CC','ldrd r2,r3,[r1]','ldr r4,.Kmag','cmp r3,r4','it eq','vmoveq s8,r2')
    e('add.w r1,r0,#0x14600','adds r1,#0x2C','vldmia r1,'+S(0,8))
    for i in range(8): e('vsub.f32 s%d,s%d,s8'%(i,i))
    e('add.w r3,r1,#32','vldmia r3,'+S(8,4),'vstmia r1,'+S(8,4))
    e('add.w r3,r0,#0x14200','adds r3,#0x20','ldr.w r4,[r7,#0x82C]','add.w r5,r4,#8','and r5,r5,#127','str.w r5,[r7,#0x82C]','adds r4,#1','and r4,r4,#127','add.w r5,r3,r4,lsl #2','cmp r4,#120','bhi 1f','add.w r6,r5,#512','vstmia r5,'+S(0,8),'vstmia r6,'+S(0,8),'b 3f')
    lab('1'); e('sub.w sp,sp,#32','mov r6,sp','vstmia r6,'+S(0,8),'movs r2,#8'); lab('2'); e('ldr r1,[r6],#4','add.w r5,r3,r4,lsl #2','str r1,[r5]','str.w r1,[r5,#512]','adds r4,#1','and r4,r4,#127','subs r2,#1','bne 2b','add sp,#32')
    lab('3'); e('ldr r1,[sp,#0x20]','adds r1,#8','str r1,[sp,#0x20]','ldr.w r1,[r7,#0xC8C]','adds r1,#8','str.w r1,[r7,#0xC8C]','ldr r0,[sp,#0x10]','ldrd r9,r10,[sp,#0x18]','ldr.w r12,[sp,#0x24]','sub.w r12,r12,#32')
    lab('.Lmenos'); e('cmp r0,#0','bgt.w .Lsobe')
    e('ldr r7,[sp,#0xC]','ldr r0,[sp]','add.w r1,r0,#0x14600','adds r1,#0x2C','sub.w r1,r12,r1','lsrs r1,r1,#2','str.w r1,[r7,#0xC78]')
    # descida: M2 = ceil((147(n2-pula) - fase)/160)
    e('ldr r2,[sp,#0x20]','ldr.w r3,[r7,#0x834]','ldr.w r9,[r7,#0x830]','movs r5,#147','subs r1,r2,r3','mul r1,r1,r5','subs.w r1,r1,r9','mov.w lr,#0','mov.w r6,#160','ble 1f','add.w lr,r1,#159','udiv lr,lr,r6'); lab('1')
    e('mul r6,lr,r6','subs r6,r6,r1','udiv r4,r6,r5','mls r6,r4,r5,r6','str.w r6,[r7,#0x830]','str.w r4,[r7,#0x834]','cmp.w lr,#0','beq.w .Lsaida','str.w lr,[sp,#0x20]')
    # dado mais novo da 1a saida: (idx - n2 + 1 + pula) mod 128
    e('add.w r1,r0,#0x14200','adds r1,#0x20','ldr.w r4,[r7,#0x82C]','subs r4,r4,r2','add r4,r3','adds r4,#1','and r4,r4,#127','cmp r4,#47','it lo','addlo r4,#128','add.w r10,r1,r4,lsl #2','add.w r10,r10,#4')
    e('ldr.w r3,[r7,#0xC84]','add r3,lr','cmp.w r3,#256','bhi.w .Lcheio','str.w r3,[r7,#0xC84]','ldr.w r4,[r7,#0xC98]','cmp r3,r4','it hi','strhi.w r3,[r7,#0xC98]','ldr.w r4,[r7,#0xC90]','add r4,lr','str.w r4,[r7,#0xC90]')
    e('ldr.w r12,[r7,#0xC80]','add.w r3,r12,lr','uxtb r3,r3','str.w r3,[r7,#0xC80]','ldr.w r11,.Ktab588','vldr s28,.K147','movs r1,#0','vmov s30,r1')
    lab('.Ldesce'); e('bl desce4','ldr r1,[sp]','ldr.w lr,[sp,#0x20]','add.w r1,r1,#0x14600','adds r1,#0x6C','cmp.w lr,#4','blt 1f','cmp.w r12,#252','bhi 1f','add.w r2,r1,r12,lsl #2','vstmia r2,'+S(0,4),'add.w r12,r12,#4','uxtb.w r12,r12','subs.w lr,lr,#4','str.w lr,[sp,#0x20]','bne.w .Ldesce','b .Lsaida')
    lab('1'); e('sub.w r3,sp,#16' if 0 else 'add.w r3,sp,#0x10','vstr s0,[sp,#0x10]','vstr s1,[sp,#0x14]','vstr s2,[sp,#0x18]','vstr s3,[sp,#0x1C]','movs r4,#4'); lab('2'); e('ldr r5,[r3],#4','str.w r5,[r1,r12,lsl #2]','add.w r12,r12,#1','uxtb.w r12,r12','subs.w lr,lr,#1','beq .Lsaida','subs r4,#1','bne 2b','str.w lr,[sp,#0x20]','b.w .Ldesce')
    lab('.Lcheio'); e('movs r4,#4','b .Lerro')
    # saida: ganho suavizado, confere NaN/inf, escreve nos dois canais
    lab('.Lsaida'); e('ldr r7,[sp,#0xC]','ldmia.w sp,{r0,r1,r2}','add.w r3,r0,#0x14600','adds r3,#0x6C','ldr.w r4,[r7,#0xC7C]','ldr.w r5,[r7,#0xC84]','vldr s0,[r7,#0x1C]','vldr s16,[sp,#0x28]','vldr s22,.Kcoef','ldr.w r12,.Kinf','movs r6,#0')
    lab('1'); e('cmp r2,#4','blo 2f','cmp r5,#4','blo 2f','cmp r4,#252','bhi 2f','add.w r6,r3,r4,lsl #2','vldmia r6,'+S(4,4),'vmov.f32 s1,s0')
    for i in range(4): e('vsub.f32 s2,s16,s0','vmla.f32 s0,s2,s22','vmul.f32 s%d,s%d,s0'%(4+i,4+i))
    e('vmov r8,r9,s4,s5','vmov r10,r11,s6,s7')
    for r in (8,9,10,11): e('cmp.w r12,r%d,lsl #1'%r,'bls 3f')
    e('strd r8,r8,[r1],#8','strd r9,r9,[r1],#8','strd r10,r10,[r1],#8','strd r11,r11,[r1],#8','adds r4,#4','uxtb r4,r4','subs r5,#4','subs r2,#4','bne 1b','b .Lfeito')
    lab('3'); e('vmov.f32 s0,s1')   # refaz de um em um para parar na amostra exata
    lab('2'); e('cbz r5,4f','subs r5,#1','add.w r6,r3,r4,lsl #2','adds r4,#1','uxtb r4,r4','vldr s4,[r6]','vsub.f32 s2,s16,s0','vmla.f32 s0,s2,s22','vmul.f32 s4,s4,s0','vmov r8,s4','cmp.w r12,r8,lsl #1','bls 5f','strd r8,r8,[r1],#8','subs r2,#1','beq .Lfeito','b 1b')
    lab('4'); e('ldr.w r6,[r7,#0xC94]','adds r6,#1','str.w r6,[r7,#0xC94]','movs r6,#5','b 6f'); lab('5'); e('movs r6,#3'); lab('6'); e('str r6,[r7,#0x14]')
    lab('.Lfeito'); e('vstr s0,[r7,#0x1C]','str.w r4,[r7,#0xC7C]','str.w r5,[r7,#0xC84]')
    lab('.Lsai'); e('add sp,#0x30','vpop {d8-d15}','add sp,#4','pop.w {r4,r5,r6,r7,r8,r9,r10,r11,pc}')
    lab('.Lerro'); e('ldr r7,[sp,#0xC]','str r4,[r7,#0x14]','b .Lsai')
    O.append('  .balign 4')
    for n,v in (('Kcoef','0x3B14707A'),('K160','0x43200000'),('K147','0x43130000'),('Kcan','0x31415926'),('Kmag','0x53454544'),('Kinf','0xFF000000'),('Kcurva',hex(CURVA)),('Ktab640',hex(TAB+640)),('Ktab588',hex(TAB+588))): O.append('.%s: .word %s'%(n,v))
def tudo():
    O.extend(['.syntax unified','.cpu cortex-m7','.fpu fpv5-d16','.thumb','.text','.global processo'])
    org(PROC); processo(); lab('fim_a'); org(NET); rede(); lab('fim_net'); org(L6); e('b.w c6_pub'); nucleo6('camada6',False); nucleo6('camada6f',True)
    lab('sobe4'); sobe4(); e('bx lr'); O.append('  .balign 4'); O.append('.Kesp: .word %d'%(2*TAB+26880)); lab('fim_l6')
    org(L15); e('b.w c15_pub'); nucleo15('camada15'); camadas_pub(); lab('fim_l15')
    lab('desce4'); e('str.w lr,[sp,#0x14]'); desce4(); e('ldr.w pc,[sp,#0x14]'); O.append('  .balign 4'); O.append('.Kesp2: .word %d'%(2*TAB+26880)); O.append('.Kmeio: .word %d'%(TAB+13440)); lab('fim_l')
    return '\n'.join(O)+'\n'
if __name__=='__main__': open('nam_leve.s','w',newline='\n').write(tudo())
