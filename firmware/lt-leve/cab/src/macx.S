/* mac(Y, X, H, ini): soma das 16 particoes com os arredondamentos de fabrica: tmp = hr*xr - (hi*xi) ; soma = tmp + soma, da particao mais antiga para a mais nova.
   So passa pelas particoes que tem som (as de cima zeradas somariam zero).
   Dois pares de raias por vez (k e 128-k: a de cima usa o conjugado de X). A parte imaginaria ja sai com sinal trocado, que e o que a FFT inversa quer. */
    .syntax unified
    .thumb
    .cpu cortex-m7
    .fpu fpv5-sp-d16
    .text
    .p2align 2
/* entrada chamada pelo firmware: (buf, -, par, -, liga) ; o endereco da memoria e corrigido por quem carrega o modulo */
    .globl cab_entra
    .thumb_func
cab_entra:
    movw r12, #0xd004          /* endereco de ligacao: 0x2023D004 */
    movt r12, #0x2023
    mov r1, r0
    ldr r3, [sp]
    mov r0, r12
    b.w cab_audio

/* somas s0-s7 ; X d4 d5 ; H d6(k) d7(128-k) d8(k+1) d9(127-k) ; contas s20-s27 ; r6 = X, r7 = H, r5 = voltas de 4 particoes.
   ox, oh = onde esta a particao seguinte (ja e lida nesta, para as contas nao esperarem) */
.macro UMA ox, oh
    vmul.f32 s20, s13, s9       /* hi*xi */
    vmul.f32 s21, s12, s9       /* hr*xi */
    vmul.f32 s22, s15, s9
    vmul.f32 s23, s14, s9
    vmul.f32 s24, s17, s11
    vmul.f32 s25, s16, s11
    vmul.f32 s26, s19, s11
    vmul.f32 s27, s18, s11
    vfnms.f32 s20, s12, s8      /* re k      = hr*xr - hi*xi */
    vfnma.f32 s21, s13, s8      /* -im k     = -(hi*xr) - hr*xi */
    vfma.f32 s22, s14, s8       /* re 128-k  = hr*xr + hi*xi */
    vfms.f32 s23, s15, s8       /* -im 128-k = hr*xi - hi*xr */
    vldr d4, [r6, #\ox]
    vfnms.f32 s24, s16, s10
    vldr d6, [r7, #\oh]
    vfnma.f32 s25, s17, s10
    vldr d7, [r7, #\oh+8]
    vfma.f32 s26, s18, s10
    vfms.f32 s27, s19, s10
    vldr d5, [r6, #\ox+8]
    vadd.f32 s0, s0, s20
    vldr d8, [r7, #\oh+16]
    vadd.f32 s1, s1, s21
    vldr d9, [r7, #\oh+24]
    vadd.f32 s2, s2, s22
    vadd.f32 s3, s3, s23
    vadd.f32 s4, s4, s24
    vadd.f32 s5, s5, s25
    vadd.f32 s6, s6, s26
.endm
    .globl mac
    .thumb_func
mac:                            /* (Y, X da primeira particao, H da primeira particao, quantas: 4 8 12 16) */
    push {r4-r7, lr}
    vpush {d8-d13, d14, d15}
    vldr s31, zero
    mov.w lr, #32
2:
    vmov.f32 s0, s31
    mov r6, r1
    vmov.f32 s1, s31
    mov r7, r2
    vmov.f32 s2, s31
    lsrs r5, r3, #2
    vmov.f32 s3, s31
    vldr d4, [r6]
    vmov.f32 s4, s31
    vldr d5, [r6, #8]
    vmov.f32 s5, s31
    vldr d6, [r7]
    vmov.f32 s6, s31
    vldr d7, [r7, #8]
    vmov.f32 s7, s31
    vldr d8, [r7, #16]
    vldr d9, [r7, #24]
    .p2align 2
1:
    UMA 16, 32
    vadd.f32 s7, s7, s27
    UMA 32, 64
    vadd.f32 s7, s7, s27
    UMA 48, 96
    vadd.f32 s7, s7, s27
    adds r6, #64
    adds r7, #128
    UMA 0, 0
    subs r5, #1
    vadd.f32 s7, s7, s27
    bne.w 1b
    add.w r1, r1, #512
    add.w r2, r2, #512
    subs.w lr, lr, #1
    vstmia r0!, {d0-d3}
    bne.w 2b
    vpop {d8-d13, d14, d15}
    pop {r4-r7, pc}
    .p2align 2
zero: .word 0
