kinit:                              // r0 contexto, r1 parametros, r2 pesos (registro + 0x40)
    push {r4,r5,r6,lr}
    mov r4,r0
    mov r5,r2
    movw r1,#0x3E04
    movt r1,#1
    movs r2,#0
    str r2,[r0,r1]                  // motor parado enquanto a calibracao e trocada
    dmb sy
    bl kstate
    mov r6,r0
    bl kcal
    movs r1,#0
    str r1,[r6,#8]                  // o proximo bloco assume os knobs na hora e limpa os filtros
    mov r0,r4
    movs r1,#0                      // sem parametros: o ganho e o volume do motor ficam em 1.0
    mov r2,r5
    li r12,@INIT@
    blx r12
    pop {r4,r5,r6,pc}
kcal:                               // r5 pesos, r6 estado: le a calibracao escondida no bit 0 dos 736 primeiros pesos
    push {r4,r7,lr}
    sub sp,#100
    mov r0,r5
    movs r1,#0
kc1: movs r2,#0
    movs r3,#0
kc2: ldrb r7,[r0],#4
    and r7,r7,#1
    lsls r7,r3
    orrs r2,r7
    adds r3,#1
    cmp r3,#16
    bne kc2
    add.w r7,sp,r1,lsl #1
    strh r2,[r7]
    adds r1,#1
    cmp r1,#46
    bne kc1
    li r7,@DEFCAL@
    str r7,[r6,#4]                  // sem calibracao: curva geral
    mov r0,sp
    bl kchk
    cmp r0,#0
    beq.w kc9
    add.w r7,r6,#0x110
    li r0,0x3F800000
    str r0,[r7,#0x10]
    ldrh.w r0,[sp,#86]
    vmov s0,r0
    vcvt.f32.u32 s0,s0
    li r0,0x3A83126F                // 0.001
    vmov s1,r0
    vmul.f32 s0,s0,s1
    vstr s0,[r7,#0x14]
    add.w r1,sp,#2
    add.w r7,r7,#0x20
    movs r4,#42
kc3: ldrsh r0,[r1],#2               // 2^(v/2048)
    asrs r2,r0,#11
    ubfx r0,r0,#0,#11
    vmov s1,r0
    vcvt.f32.u32 s1,s1
    li r0,0x3A000000                // 1/2048
    vmov s2,r0
    vmul.f32 s1,s1,s2
    li r3,@POLY@
    vldmia r3!,{s0}
    movs r0,#7
kc4: vldmia r3!,{s2}
    vmla.f32 s2,s0,s1
    vmov.f32 s0,s2
    subs r0,#1
    bne kc4
    vmov r0,s0
    add.w r0,r0,r2,lsl #23
    str r0,[r7],#4
    subs r4,#1
    bne kc3
    add.w r7,r6,#0x110
    str r7,[r6,#4]
kc9: add sp,#100
    pop {r4,r7,pc}
kchk:                               // r0 = 46 palavras -> 1 valida / 0
    push {r4,r5,lr}
    ldrh r1,[r0]
    movw r2,#0x4B47
    cmp r1,r2
    bne kh0
    ldrh r1,[r0,#22]
    cbnz r1,kh0
    ldrh.w r1,[r0,#64]
    cbnz r1,kh0
    ldrh.w r1,[r0,#86]
    movw r2,#1500
    cmp r1,r2
    bhi kh0
    movw r1,#0x5A17
    movs r2,#0
kh1: ldrh r3,[r0,r2]
    add.w r1,r1,r1,lsl #5
    add r1,r3
    adds r2,#2
    cmp r2,#88
    bne kh1
    ldr r3,[r0,#88]
    cmp r1,r3
    bne kh0
    movs r0,#1
    pop {r4,r5,pc}
kh0: movs r0,#0
    pop {r4,r5,pc}
kstate:                             // r0 ctx -> r0 state of this instance (4 entries, least recently used is replaced)
    push {r4,r5,r6,lr}
    li r1,@STATE@
    ldr.w r6,[r1,#0x800]
    adds r6,#1
    str.w r6,[r1,#0x800]
    movs r2,#0
    mov r3,r1                       // best victim
    movs r5,#0                      // its age
kt1: ldr r4,[r1]
    cmp r4,r0
    beq kt3
    ldr r4,[r1,#12]
    subs r4,r6,r4
    cmp r4,r5
    bls kt2
    mov r5,r4
    mov r3,r1
kt2: add.w r1,r1,#0x200
    adds r2,#1
    cmp r2,#4
    bne kt1
    mov r1,r3
    str r0,[r1]
    li r2,@DEFCAL@
    str r2,[r1,#4]
    movs r2,#0
    str r2,[r1,#8]
kt3: str r6,[r1,#12]
    mov r0,r1
    pop {r4,r5,r6,pc}

krun:                               // r0 ctx r1 stereo buffer r2 frames r3 params [sp] &active
    push.w {r4,r5,r6,r7,r8,r9,r10,r11,lr}
    vpush {d8-d15}
    sub sp,#12
    ldr r4,[sp,#112]
    str r4,[sp]
    mov r5,r0
    mov r6,r1
    mov r7,r2
    mov r8,r3
    movs r9,#0
    cbz r4,kr0
    ldrb r0,[r4]
    cbz r0,kr2                      // block off: untouched
kr0: movw r10,#0x3E04
    movt r10,#1
    add r10,r5
    ldr.w r1,[r10]                  // engine ready, no error, sane block?
    cbz r1,kr2
    ldr.w r1,[r10,#4]
    cbnz r1,kr2
    subs r1,r7,#1
    cmp r1,#64
    bhs kr2
    cmp.w r8,#0
    beq kr2
    mov r0,r5
    bl kstate
    mov r9,r0
    bl kpre
kr2: mov r0,r5
    mov r1,r6
    mov r2,r7
    movs r3,#0
    li r12,@ENGINE@               // the original engine
    blx r12
    mov r11,r0
    cmp.w r9,#0
    beq kr9
    ldr.w r1,[r10,#4]
    cbnz r1,kr9
    bl kpost
kr9: mov r0,r11
    add sp,#12
    vpop {d8-d15}
    pop.w {r4,r5,r6,r7,r8,r9,r10,r11,pc}

    // state: 0 key, 4 calibration, 8 live, 12 stamp, 0x10 pos[6], 0x28 gIn, 0x2C env, 0x30 gOut, 0x34 raw peak, 0x38 out peak,
    //        0x40 + 0x20*k: c0 c1 c2 a1 a2 s1 s2 -   k = 0,1 voicing, 2..5 Bass Middle Treble Presence
kpre:                               // r6 buf r7 frames r8 params r9 state (r5,r10 kept)
    push.w {r4,r5,r10,r11,lr}
    sub sp,#4
    vmov s0,r7
    vcvt.f32.u32 s0,s0
    vmov.f32 s1,#1.0
    vdiv.f32 s31,s1,s0              // 1/frames
    ldr.w r4,[r9,#8]
    add.w r0,r9,#0x10               // knob positions: sanitise, smooth (tau ~20 ms), at most 1 unit per block
    movs r1,#5
kp1: ldr r2,[r8],#4
    ubfx r3,r2,#23,#8
    li r12,0x42480000
    cmp r3,#255
    it eq
    moveq r2,r12                    // NaN/Inf -> 50
    vmov s0,r2
    li r2,0
    vmov s1,r2
    vmaxnm.f32 s0,s0,s1
    li r2,0x42C80000
    vmov s1,r2
    vminnm.f32 s0,s0,s1
    cbz r4,kp3                      // first block: snap
    vldr s2,[r0]
    vsub.f32 s3,s0,s2
    vabs.f32 s4,s3
    li r2,0x3C23D70A                // 0.01
    vmov s5,r2
    vcmp.f32 s4,s5
    vmrs APSR_nzcv,fpscr
    ble kp3
    li r2,0x3D8F5C29                // 0.07
    vmov s5,r2
    vmul.f32 s3,s3,s5
    vmov.f32 s5,#1.0
    vminnm.f32 s3,s3,s5
    vmov.f32 s5,#-1.0
    vmaxnm.f32 s3,s3,s5
    vadd.f32 s0,s2,s3
kp3: vstr s0,[r0]
    adds r0,#4
    subs r1,#1
    bne kp1
    cbnz r4,kp4
    add.w r0,r9,#0x28               // first block: clear everything behind the positions
    movs r1,#0
kp2: str r1,[r0],#4
    subs r2,r0,r9
    cmp r2,#0x100
    bne kp2
kp4: ldr.w r10,[r9,#4]              // calibration
    vldr s0,[r9,#0x10]              // Gain position
    li r0,0x42480000
    vmov s1,r0
    vsub.f32 s2,s0,s1
    li r0,0
    vmov s1,r0
    vmaxnm.f32 s2,s2,s1
    vldr s1,[r10,#0x14]             // voicing amount
    vmul.f32 s2,s2,s1
    li r0,@VSCALE@
    vmov s1,r0
    vmul.f32 s30,s2,s1              // table position 0..25
    li r5,@VOICE@
    add.w r3,r9,#0x40
    movs r11,#24
    vmov.f32 s2,s30
    bl lookup
    bl filt
    li r5,@VOICE2@
    add.w r3,r9,#0x60
    vmov.f32 s2,s30
    bl lookup
    bl filt
    add.w r0,r10,#0x20
    bl curve                        // s0 = drive
    vmov.f32 s1,#1.0
    vcmp.f32 s0,s1
    vmrs APSR_nzcv,fpscr
    ble kp7
    bl peak                         // extra drive: peaks stay inside the trained range, and it fades out in silence
    vldr s2,[r9,#0x2C]
    li r0,@CEILR@
    vmov s3,r0
    vmul.f32 s2,s2,s3
    vmaxnm.f32 s2,s2,s4
    li r0,@FLOOR@
    vmov s3,r0
    vmaxnm.f32 s2,s2,s3
    vstr s2,[r9,#0x2C]
    vldr s3,[r10,#0x10]
    vdiv.f32 s3,s3,s2
    vmaxnm.f32 s3,s3,s1
    vminnm.f32 s0,s0,s3
    li r0,@QUIET0@
    vmov s3,r0
    vsub.f32 s3,s2,s3
    li r0,@QUIETS@
    vmov s5,r0
    vmul.f32 s3,s3,s5
    li r0,0
    vmov s5,r0
    vmaxnm.f32 s3,s3,s5
    vminnm.f32 s3,s3,s1
    vsub.f32 s0,s0,s1
    vmul.f32 s0,s0,s3
    vadd.f32 s0,s0,s1
    b kp8
kp7: movs r0,#0
    str.w r0,[r9,#0x2C]
kp8: vldr s2,[r9,#0x28]
    cbnz r4,kp9
    vmov.f32 s2,s0
kp9: vstr s0,[r9,#0x28]
    vcmp.f32 s2,s1
    vmrs APSR_nzcv,fpscr
    bne kpa
    vcmp.f32 s0,s1
    vmrs APSR_nzcv,fpscr
    beq kpc                         // exactly 1.0: do not touch the signal
kpa: vsub.f32 s3,s0,s2
    vmul.f32 s3,s3,s31
    mov r0,r6
    mov r1,r7
kpb: vldr s4,[r0]
    vadd.f32 s2,s2,s3
    vmul.f32 s4,s4,s2
    vstr s4,[r0]
    adds r0,#8
    subs r1,#1
    bne kpb
kpc: movs r0,#1
    str.w r0,[r9,#8]
    str r4,[sp]                     // kpost needs to know whether this was the first block
    vstr s31,[r9,#0x3C]
    str.w r4,[r9,#0x5C]
    add sp,#4
    pop.w {r4,r5,r10,r11,pc}

kpost:                              // r6 buf r7 frames r9 state (r11 kept)
    push.w {r4,r5,r10,r11,lr}
    sub sp,#4
    vldr s31,[r9,#0x3C]
    ldr.w r4,[r9,#0x5C]
    ldr.w r10,[r9,#4]
    add.w r0,r10,#0x74
    bl curve                        // makeup
    vldr s2,[r9,#0x14]              // Volume position
    li r0,0x3CA3D70A                // 0.02: 50 = 1.0
    vmov s3,r0
    vmul.f32 s2,s2,s3
    vmul.f32 s29,s0,s2              // total knob gain
    cbnz r4,kq1
    vstr s29,[r9,#0x30]
kq1: ldr.w r0,[r9,#0x18]            // everything neutral and settled -> the plain capture, bit for bit
    li r1,0x42480000
    eors r0,r1
    ldr.w r2,[r9,#0x1C]
    eors r2,r1
    orrs r0,r2
    ldr.w r2,[r9,#0x20]
    eors r2,r1
    orrs r0,r2
    li r1,0x3F800000
    vmov r2,s29
    eors r2,r1
    orrs r0,r2
    ldr.w r2,[r9,#0x30]
    eors r2,r1
    orrs r0,r2
    ldr.w r2,[r9,#0x7C]
    lsls r2,r2,#1
    orrs r0,r2
    add.w r3,r9,#0x80
    movs r1,#3
kq2: ldr r2,[r3]
    lsls r2,r2,#1
    orrs r0,r2
    ldr r2,[r3,#4]
    lsls r2,r2,#1
    orrs r0,r2
    ldr r2,[r3,#8]
    lsls r2,r2,#1
    orrs r0,r2
    ldr r2,[r3,#0x14]
    lsls r2,r2,#1
    orrs r0,r2
    ldr r2,[r3,#0x18]
    lsls r2,r2,#1
    orrs r0,r2
    adds r3,#0x20
    subs r1,#1
    bne kq2
    cbnz r0,kq3
    str.w r0,[r9,#0x34]
    str.w r0,[r9,#0x38]
    str.w r0,[r9,#0x9C]
    b.w kq9
kq3: bl peak
    vldr s2,[r9,#0x34]
    li r0,@GUARDR@
    vmov s28,r0
    vmul.f32 s2,s2,s28
    vmaxnm.f32 s2,s2,s4
    li r0,@FLOOR@
    vmov s3,r0
    vmaxnm.f32 s2,s2,s3
    vstr s2,[r9,#0x34]
    // offset removal: the capture's own signal-dependent DC (4 Hz tracker), faded in over the first 10 units
    // that Gain or a tone knob is away from 50; at 50 and for Volume alone nothing is removed
    vldr s5,[r9,#0x10]
    li r0,0x42480000
    vmov s3,r0
    vsub.f32 s5,s5,s3
    vabs.f32 s5,s5
    add.w r0,r9,#0x18
    movs r1,#3
kw_1: vldr s6,[r0]
    vsub.f32 s6,s6,s3
    vabs.f32 s6,s6
    vmaxnm.f32 s5,s5,s6
    adds r0,#4
    subs r1,#1
    bne kw_1
    li r0,0x3DCCCCCD                // 0.1
    vmov s3,r0
    vmul.f32 s5,s5,s3
    vmov.f32 s1,#1.0
    vminnm.f32 s5,s5,s1
    vldr s6,[r9,#0x7C]              // share removed, ramped
    vstr s5,[r9,#0x7C]
    vsub.f32 s7,s5,s6
    vmul.f32 s7,s7,s31
    vldr s2,[r9,#0x9C]
    li r0,@DCA@
    vmov s3,r0
    mov r0,r6
    mov r1,r7
kw_2: vldr s4,[r0]
    vsub.f32 s5,s4,s2
    vmla.f32 s2,s5,s3
    vadd.f32 s6,s6,s7
    vmls.f32 s4,s6,s2
    vstr s4,[r0]
    adds r0,#8
    subs r1,#1
    bne kw_2
    vmov r0,s2
    ubfx r1,r0,#23,#8
    subs r1,#60
    cmp r1,#195
    it hs
    movhs r0,#0
    str.w r0,[r9,#0x9C]
    li r5,@EQT@
    add.w r3,r9,#0x80
    movs r11,#49
    movs r10,#0
kq4: add.w r0,r9,r10,lsl #2
    vldr s2,[r0,#0x18]
    vmov.f32 s3,#0.5                // tabela de 2 em 2 unidades
    vmul.f32 s2,s2,s3
    bl lookup
    bl filt
    addw r5,r5,#1020
    adds r3,#0x20
    add.w r10,r10,#1
    cmp.w r10,#3
    bne kq4
    bl peak
    vmul.f32 s4,s4,s29
    vldr s2,[r9,#0x38]
    vmul.f32 s2,s2,s28
    vmaxnm.f32 s2,s2,s4
    li r0,@FLOOR@
    vmov s3,r0
    vmaxnm.f32 s2,s2,s3
    vstr s2,[r9,#0x38]
    vldr s3,[r9,#0x34]              // only what the knobs add above max(guard, the capture's own peak) is held back
    li r0,@GUARD@
    vmov s5,r0
    vmaxnm.f32 s3,s3,s5
    vdiv.f32 s3,s3,s2
    vmov.f32 s1,#1.0
    vminnm.f32 s3,s3,s1
    vmul.f32 s0,s29,s3              // target gain
    vldr s2,[r9,#0x30]
    vstr s0,[r9,#0x30]
    mov r0,r6
    mov r1,r7
    vmov.f32 s5,s31
    vcmp.f32 s3,s1                  // only the protection itself is fast; knob moves always use the whole block
    vmrs APSR_nzcv,fpscr
    beq kq5
    vcmp.f32 s0,s2
    vmrs APSR_nzcv,fpscr
    bpl kq5
    cmp r1,#16                      // falling: reach the target in 16 samples
    ble kq5
    li r1,0x3D800000                // 1/16
    vmov s5,r1
    movs r1,#16
kq5: subs r2,r7,r1
    vsub.f32 s3,s0,s2
    vmul.f32 s3,s3,s5
kq6: vldr s4,[r0]
    vadd.f32 s2,s2,s3
    vmul.f32 s4,s4,s2
    vstr s4,[r0]
    vstr s4,[r0,#4]
    adds r0,#8
    subs r1,#1
    bne kq6
    cbz r2,kq9
kq7: vldr s4,[r0]
    vmul.f32 s4,s4,s0
    vstr s4,[r0]
    vstr s4,[r0,#4]
    adds r0,#8
    subs r2,#1
    bne kq7
kq9: add sp,#4
    pop.w {r4,r5,r10,r11,pc}

peak:                               // s4 = largest |left sample| of the block
    mov r0,r6
    mov r1,r7
    li r2,0
    vmov s4,r2
pk1: vldr s5,[r0]
    vabs.f32 s5,s5
    vmaxnm.f32 s4,s4,s5
    adds r0,#8
    subs r1,#1
    bne pk1
    bx lr
curve:                              // r0 = 21 floats, Gain position in the state -> s0
    vldr s2,[r9,#0x10]
    li r1,0x3E4CCCCD                // 0.2
    vmov s3,r1
    vmul.f32 s2,s2,s3
    vcvt.u32.f32 s4,s2
    vmov r1,s4
    cmp r1,#19
    it hi
    movhi r1,#19
    vmov s4,r1
    vcvt.f32.u32 s4,s4
    vsub.f32 s4,s2,s4
    add.w r0,r0,r1,lsl #2
    vldr s0,[r0]
    vldr s3,[r0,#4]
    vsub.f32 s3,s3,s0
    vmla.f32 s0,s3,s4
    bx lr
lookup:                             // s2 = position, r5 = table, r11 = last interval -> s8..s12
    vcvt.u32.f32 s4,s2
    vmov r1,s4
    cmp r1,r11
    it hi
    movhi r1,r11
    vmov s4,r1
    vcvt.f32.u32 s4,s4
    vsub.f32 s4,s2,s4
    add.w r1,r1,r1,lsl #2
    add.w r1,r5,r1,lsl #2
    vldmia r1!,{s8-s12}
    vldr s3,[r1]
    vldr s5,[r1,#4]
    vldr s6,[r1,#8]
    vldr s7,[r1,#12]
    vldr s13,[r1,#16]
    vsub.f32 s3,s3,s8
    vmla.f32 s8,s3,s4
    vsub.f32 s5,s5,s9
    vmla.f32 s9,s5,s4
    vsub.f32 s6,s6,s10
    vmla.f32 s10,s6,s4
    vsub.f32 s7,s7,s11
    vmla.f32 s11,s7,s4
    vsub.f32 s13,s13,s12
    vmla.f32 s12,s13,s4
    bx lr
filt:                               // r3 = filter (coefficients now + state), s8..s12 = target, r4 = 0 on the first block
    cbnz r4,fi1
    vstmia r3,{s8-s12}
fi1: ldr r0,[r3]
    ldr r1,[r3,#4]
    orrs r0,r1
    ldr r1,[r3,#8]
    orrs r0,r1
    ldr r1,[r3,#0x14]
    orrs r0,r1
    ldr r1,[r3,#0x18]
    orrs r0,r1
    vmov r1,s8
    orrs r0,r1
    vmov r1,s9
    orrs r0,r1
    vmov r1,s10
    orrs r0,r1
    lsls r0,r0,#1
    beq fi9                         // flat and silent: exact pass-through
    vldmia r3,{s16-s22}             // s16..s20 coefficients, s21 s22 state
    vsub.f32 s23,s8,s16
    vmul.f32 s23,s23,s31
    vsub.f32 s24,s9,s17
    vmul.f32 s24,s24,s31
    vsub.f32 s25,s10,s18
    vmul.f32 s25,s25,s31
    vsub.f32 s26,s11,s19
    vmul.f32 s26,s26,s31
    vsub.f32 s27,s12,s20
    vmul.f32 s27,s27,s31
    mov r0,r6
    mov r1,r7
fi2: vldr s0,[r0]
    vadd.f32 s16,s16,s23
    vadd.f32 s17,s17,s24
    vadd.f32 s18,s18,s25
    vadd.f32 s19,s19,s26
    vadd.f32 s20,s20,s27
    vmov.f32 s1,s21
    vmla.f32 s1,s16,s0              // w = c0 x + s1
    vmov.f32 s21,s22
    vmla.f32 s21,s17,s0             // s1 = c1 x - a1 w + s2
    vmls.f32 s21,s19,s1
    vmul.f32 s22,s18,s0             // s2 = c2 x - a2 w
    vmls.f32 s22,s20,s1
    vadd.f32 s0,s0,s1               // y = x + w
    vstr s0,[r0]
    adds r0,#8
    subs r1,#1
    bne fi2
    vstmia r3,{s8-s12}
    vmov r0,s21                     // flush tiny and non-finite states
    ubfx r1,r0,#23,#8
    subs r1,#60
    cmp r1,#195
    it hs
    movhs r0,#0
    str r0,[r3,#0x14]
    vmov r0,s22
    ubfx r1,r0,#23,#8
    subs r1,#60
    cmp r1,#195
    it hs
    movhs r0,#0
    str r0,[r3,#0x18]
fi9: bx lr

