/* escolhe o registro do CAB: se a biblioteca na memoria ja traz o modulo novo, o registro novo; se nao, o de fabrica (0x80190718 segue igual) */
    .syntax unified
    .thumb
    .cpu cortex-m7
    .section .text.reg, "ax"
    .globl cab_reg
    .thumb_func
cab_reg:
    cmp r0, #5
    bne 1f
    ldr r2, =0x2025E3A8
    ldr r2, [r2]
    cbz r2, 1f
    ldr r2, [r2, #0x2C]          /* familia 5 */
    ldr r2, [r2, #4]             /* modulo 0 */
    ldr r1, [r2, #8]
    add r2, r1
    ldr r2, [r2, #0x438]
    ldr r1, =marca
    cmp r2, r1
    bne 1f
    adr r0, registro
    bx lr
1:  cmp r0, #0xA
    bhi.w volta_zero
    b.w volta_segue
    .ltorg
    .p2align 2
registro:
    .word lista, 5, 0x32A4, soma, 0x682D5, 0x68639, 0x0A000000, 0x68200, 0x2023D000, 0x11800, 0, 0
lista:
    .word 0x00E880E0, 0x2023D004, 0x043C8438, 0x2023D004, 0x19B699AE, 0x2023D004, 0x1A6A9A62, 0x2023D004, 0x0000801C, 0x2023D000
