/* base.S - custo fixo do audio da GP-200LT, com os MESMOS bits: cada trecho entra no lugar do laco de fabrica, sem usar memoria nova.
   A economia vem de guardar em registrador o que o laco de fabrica relia da memoria a cada amostra e de ler/gravar aos pares.
   As contas e a ordem delas sao as de fabrica (vmla/vmls arredondam duas vezes e continuam vmla/vmls).
   Cada TRECHO tem o endereco de inicio e o de fim; constroi_base.py confere que cabe. */
    .syntax unified
    .thumb
    .cpu cortex-m7
    .fpu fpv5-sp-d16
.macro TRECHO nome
    .section .t.\nome, "ax"
    .globl \nome
    .thumb_func
\nome:
.endm

/* ---- 1. filtro de 2a ordem estereo, no lugar (estado r0, sinal r1, amostras r2 par) : 0xBCD0 e 0xBDB8 so mudam a tabela */
TRECHO biq1
    ldr r3, [pc, #(0xBDB4 - 0xBCD4)]
biq:
    cmp r2, #0
    it le
    bxle lr
    vldmia r3, {s0-s5}          /* b0 b1 b2 a0 a1 a2 */
    vldr d3, [r0, #4]           /* E: x1 x2 */
    vldr d4, [r0, #0x10]        /*    y1 y2 */
    vldr d5, [r0, #0x1C]        /* D: x1 x2 */
    vldr d6, [r0, #0x28]
.macro BI off, x1, x2, y1, y2, X1, X2, Y1, Y2, um=0
    vldr s14, [r1, #\off]
    vldr s15, [r1, #\off+4]
    vmul.f32 s14, s14, s0
    vmul.f32 s15, s15, s0
    vmla.f32 s14, \x1, s1
    vmla.f32 s15, \X1, s1
    vmla.f32 s14, \x2, s2
    vmla.f32 s15, \X2, s2
    vmls.f32 s14, \y1, s4
    vldr \x2, [r1, #\off]
    vmls.f32 s15, \Y1, s4
    vldr \X2, [r1, #\off+4]
    vmls.f32 s14, \y2, s5
    vmls.f32 s15, \Y2, s5
.if \um
    vmov.f32 \y2, s14
    vmov.f32 \Y2, s15
.else
    vdiv.f32 \y2, s14, s3
    vdiv.f32 \Y2, s15, s3
.endif
    vstr \y2, [r1, #\off]
    vstr \Y2, [r1, #\off+4]
.endm
1:  BI 0, s6, s7, s8, s9, s10, s11, s12, s13
    BI 8, s7, s6, s9, s8, s11, s10, s13, s12
    subs r2, #2
    add.w r1, r1, #16
    bgt 1b
    vstr s6, [r0]
    vstr d3, [r0, #4]
    vstr s8, [r0, #0xC]
    vstr d4, [r0, #0x10]
    b.w biq_fim
TRECHO biq2
    cmp r2, #0
    it le
    bxle lr
    ldr r3, [pc, #(0xBE9C - 0xBDC0)]
    ldr r12, [r3, #12]
    cmp.w r12, #0x3F800000      /* a0 = 1.0 (e o caso desta tabela): dividir por 1 nao muda nenhum bit, sai o vdiv */
    bne.w biq
    vldmia r3, {s0-s5}
    vldr d3, [r0, #4]
    vldr d4, [r0, #0x10]
    vldr d5, [r0, #0x1C]
    vldr d6, [r0, #0x28]
1:  BI 0, s6, s7, s8, s9, s10, s11, s12, s13, 1
    BI 8, s7, s6, s9, s8, s11, s10, s13, s12, 1
    subs r2, #2
    add.w r1, r1, #16
    bgt 1b
    vstr s6, [r0]
    vstr d3, [r0, #4]
    vstr s8, [r0, #0xC]
    vstr d4, [r0, #0x10]
biq_fim:
    vstr s10, [r0, #0x18]
    vstr d5, [r0, #0x1C]
    vstr s12, [r0, #0x24]
    vstr d6, [r0, #0x28]
    bx lr

/* ---- 2. medidor de nivel (0xCFFC) : r0 sinal, r1 amostras, r2 -> {subida, descida, E, D} */
TRECHO medidor
    vldmia r2, {s4-s7}
.macro MED x, e
    vabs.f32 \x, \x
    vcmpe.f32 \e, \x
    vmrs APSR_nzcv, fpscr
    vsub.f32 \e, \e, \x
    ite lo
    vmlalo.f32 \x, s4, \e
    vmlahs.f32 \x, s5, \e
    vmov.f32 \e, \x
.endm
1:  vldmia r0!, {s0, s1}
    MED s0, s6
    MED s1, s7
    subs r1, #1
    bne 1b
    vstr d3, [r2, #8]
    b.n medidor_fim

/* ---- 3. bateria (0x21D28 pula para ca) : soma so os canais tocando, direto da amostra; canal parado soma zero.
   r4 contadores, r5 saida (64 inteiros), r6 ponteiros */
TRECHO bateria0
    b.n bateria
TRECHO bateria
    movs r2, #0
    movs r3, #0
    movs r7, #0
    mov.w r8, #0
    mov r0, r5
    movs r1, #16
1:  subs r1, #1
    stmia.w r0!, {r2, r3, r7, r8}
    bne 1b
    ldr.w r8, [pc, #(0x21E1C - 0x21D98)]
    mov.w r9, #0
2:  ldrh.w r0, [r4, r9, lsl #1]
    cbz r0, 5f
    subs r0, #1
    strh.w r0, [r4, r9, lsl #1]
    ldrb.w r7, [r8, r9, lsl #1]
    ldr.w r1, [r6, r9, lsl #2]
    and r7, r7, #0x7F
    mov r0, r5
    movs r2, #32
4:  ldr r3, [r1], #4            /* duas amostras; a copia de fabrica ja lia a palavra assim, alinhada ou nao */
    ldrd r10, r11, [r0]
    smlabb r10, r3, r7, r10
    smlatb r11, r3, r7, r11
    subs r2, #1
    strd r10, r11, [r0], #8
    bne 4b
    str.w r1, [r6, r9, lsl #2]
5:  add.w r9, r9, #1
    cmp.w r9, #16
    bne 2b
    pop.w {r4-r12, pc}

/* ---- 4. entrada (0x17004) : r3 conversor (6 inteiros por amostra) -> r5 e r8 (pares) ; ganhos s1 s0 s17 */
TRECHO entrada
    mov lr, r5
    mov.w r9, #0x40
1:  ldmia.w r3!, {r0, r1, r2, r6, r7, r12}
    add.w r6, r6, r6, lsr #31
    add.w r0, r0, r0, lsr #31
    asrs r6, r6, #1
    add.w r7, r7, r7, lsr #31
    sub.w r0, r6, r0, asr #1
    add.w r1, r1, r1, lsr #31
    asrs r7, r7, #1
    rsbs r2, r2, #0
    sub.w r1, r7, r1, asr #1
    rsb.w r12, r12, #0
    vmov s4, s5, r0, r1
    vmov s6, s7, r2, r12
    vcvt.f32.s32 s4, s4
    vcvt.f32.s32 s5, s5
    vcvt.f32.s32 s6, s6
    vcvt.f32.s32 s7, s7
    vmul.f32 s4, s4, s1
    vmul.f32 s5, s5, s0
    vmul.f32 s6, s6, s17
    vmul.f32 s7, s7, s17
    subs.w r9, r9, #1
    vstmia lr!, {s4, s5}
    vstmia r8!, {s6, s7}
    bne 1b
    sub.w r8, r8, #0x200
    b.n entrada_fim

/* ---- 5. soma do retorno com rampa de volume (0x170F2) : r0 e ip somam, r3 = 2o par ; saidas r0, r2, zeros em r1 ; degrau s2 */
TRECHO mistura1
    vldr s0, [r10, #0xC]
    vmov.f32 s10, s16
    vmov.f32 s11, s16
1:  vldr s4, [r0]
    vldmia r12!, {s12, s13}
    vldmia r3!, {s14, s15}
    vadd.f32 s0, s0, s2
    vadd.f32 s4, s4, s12
    subs r5, #1
    vmul.f32 s6, s4, s0
    vadd.f32 s8, s6, s14
    vmov.f32 s7, s6
    vmov.f32 s9, s8
    vstmia r0!, {s6, s7}
    vstmia r2!, {s8, s9}
    vstmia r1!, {s10, s11}
    bne 1b
    vstr s0, [r10, #0xC]
    b.n mistura1_fim

/* ---- 6. volume/pan com rampa (0x175B0) : r0 sinal, degraus em [r2+0x100], ganhos em [sl+0x10] */
TRECHO ganhoLR
    vldr d1, [r2, #0x100]
    vldr d0, [r10, #0x10]
1:  vldmia r0, {s4, s5}
    vadd.f32 s0, s0, s2
    vadd.f32 s1, s1, s3
    subs r1, #1
    vmul.f32 s4, s4, s0
    vmul.f32 s5, s5, s1
    vstmia r0!, {s4, s5}
    bne 1b
    vstr d0, [r10, #0x10]
    b.n ganhoLR_fim

/* ---- 7. soma a bateria (0x17618) : r0 sinal, r1 inteiros, s2 escala */
TRECHO bat2
1:  vldmia r1!, {s0}
    vldmia r0, {s4, s5}
    vcvt.f32.s32 s0, s0
    subs r2, #1
    vmul.f32 s0, s0, s2
    vadd.f32 s4, s4, s0
    vadd.f32 s5, s5, s0
    vstmia r0!, {s4, s5}
    bne 1b
    b.n bat2_fim

/* ---- 8. gravacao USB com o retorno somado (0x1770C) : r7 r6 r8 r5 -> r9 (4 de cada 6) ; ganhos s0 s16 */
TRECHO usbmix
    mov r0, r7
    mov r1, r6
    mov r2, r8
    mov r3, r5
    mov.w r12, #0x40
1:  vldmia r2!, {s2, s3}
    vldr s4, [r0]
    vldr s5, [r1]
    vldmia r3!, {s6, s7}
    vadd.f32 s4, s2, s4
    vadd.f32 s5, s3, s5
    vadd.f32 s6, s2, s6
    vadd.f32 s7, s3, s7
    vmul.f32 s4, s4, s0
    vmul.f32 s5, s5, s0
    adds r0, #8
    vmul.f32 s6, s6, s16
    adds r1, #8
    vmul.f32 s7, s7, s16
    subs.w r12, r12, #1
    vstmia r9, {s4-s7}
    add.w r9, r9, #24
    bne 1b
    b.n usbmix_fim

/* ---- 9. soma [sp+0x600] em [sp] (0x1777C) */
TRECHO soma
    mov r0, sp
    add.w r1, sp, #0x600
    movs r2, #32
1:  vldmia r1!, {s0-s3}
    vldmia r0, {s4-s7}
    vadd.f32 s4, s4, s0
    vadd.f32 s5, s5, s1
    vadd.f32 s6, s6, s2
    subs r2, #1
    vadd.f32 s7, s7, s3
    vstmia r0!, {s4-s7}
    bne 1b
    b.n soma_fim

/* ---- 10. gravacao USB (0x1783C) : r7 r6 [sp] -> r0 (4 de cada 6) ; ganhos [sp+0x900] e s16 */
TRECHO usb
    add.w r3, sp, #0x800
    movs r2, #0x40
    mov r1, sp
    vldr s6, [r3, #0x100]
1:  vldmia r1!, {s2, s3}
    vldr s0, [r7]
    vldr s1, [r6]
    vmul.f32 s2, s2, s16
    adds r7, #8
    vmul.f32 s3, s3, s16
    adds r6, #8
    vmul.f32 s0, s0, s6
    subs r2, #1
    vmul.f32 s1, s1, s6
    vstmia r0, {s0-s3}
    add.w r0, r0, #24
    bne 1b
    b.n usb_fim

/* ---- 11. entrada auxiliar e retorno USB na saida (0x178F4) : r0 sinal, r3 aux, r2 USB, r1 gravacao ; ganhos s0 s16 */
TRECHO saida1
1:  vldmia r3!, {s4, s5}
    vldmia r0, {s6, s7}
    vldmia r2, {s8, s9}
    vadd.f32 s6, s6, s4
    vadd.f32 s7, s7, s5
    adds r2, #16
    vmla.f32 s6, s8, s0
    vmla.f32 s7, s9, s0
    subs.w r12, r12, #1
    vmul.f32 s4, s6, s16
    vmul.f32 s5, s7, s16
    vstmia r0!, {s6, s7}
    vstmia r1, {s4, s5}
    add.w r1, r1, #24
    bne 1b
    b.n saida1_fim

/* ---- 12. saida para o conversor (0x179B8) : r1 sinal, r3 fones/2a saida -> r0 {E, 2a, D, 0} ; rampa [sl+0x20] */
TRECHO dac
    add.w r2, sp, #0x800
    vldr s0, [r10, #0x20]
    vldr d1, [r2, #0x100]
    vmov s7, r5
1:  vldmia r1!, {s8, s9}
    vldr s10, [r3]
    vadd.f32 s0, s0, s2
    adds r3, #8
    vmul.f32 s4, s8, s0
    vmul.f32 s5, s10, s3
    vmul.f32 s6, s9, s0
    vcvt.s32.f32 s4, s4
    vcvt.s32.f32 s5, s5
    vcvt.s32.f32 s6, s6
    subs.w r12, r12, #1
    vstmia r0!, {s4-s7}
    bne 1b
    vstr s0, [r10, #0x20]
    b.n dac_fim

/* ---- 13. gravacao USB em inteiros (0x1AAA4) : r5 -> r3, 6 canais, ganhos r2 */
TRECHO usbout
    vldmia r2, {s0-s5}
    add.w r0, r5, r1, lsl #2
    add.w r12, r3, r1, lsl #2
1:  vldmia r0!, {s6-s11}
    adds r1, #6
    vmul.f32 s6, s6, s0
    vmul.f32 s7, s7, s1
    vmul.f32 s8, s8, s2
    vmul.f32 s9, s9, s3
    vmul.f32 s10, s10, s4
    vmul.f32 s11, s11, s5
    vcvt.s32.f32 s6, s6
    vcvt.s32.f32 s7, s7
    vcvt.s32.f32 s8, s8
    vcvt.s32.f32 s9, s9
    vcvt.s32.f32 s10, s10
    vcvt.s32.f32 s11, s11
    cmp r4, r1
    vstmia r12!, {s6-s11}
    bhi 1b
    b.n usbout_fim
