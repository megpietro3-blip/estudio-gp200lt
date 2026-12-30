/* cenas.h - 8 cenas na GP-200LT. O motor das cenas A a D e o do ANLX; aqui ele passa a contar ate 8.
   As cenas E a H moram em EX, no mesmo formato das outras (165 palavras e a palavra dos ligados). Presenca: 0 = sem cenas, 0x0F = quatro, 0xFF = oito.
   Acoes: 0 a 3 abrir A-D, 4 a 7 guardar A-D, 16 a 19 abrir E-H, 20 a 23 guardar E-H; o pedido pendente e a acao + 1 (9 = voltar para a Base).
   Funcoes das chaves: 27 a 30 = cenas A-D (como antes) e 47 a 50 = cenas E-H (os mesmos numeros da GP-200).
   Preset com quatro cenas: gravado como sempre. Com oito: o mesmo cabecalho, presenca 0xFF, 8 palavras de ligados e as 8 cenas em seguida. */
#define CN_N 0x298u
#define CN_LIM 0x17Cu
#define CN_FILA ((volatile u32 *)0x80174400u)
#define CN_RESP ((u8 *)0x80174440u)
#define CN_BASE 0x80183C00u
#define CN_SUJOS (*(volatile u16 *)0x80183F22u)
#define CN_F(t, a) ((t)((a) | 1u))
__attribute__((used)) u32 cn_ex[4 * CN_N / 4];
static u8 *cn_banco(void) { return *(u8 *volatile *)0x8017EDA4u; }
static u32 *cn_cena(u8 *b, u32 i) { return i < 4 ? (u32 *)(b + 0x40 + CN_N * i) : cn_ex + CN_N / 4 * (i - 4); }
static u32 cn_l16(const u8 *p) { return p[0] | p[1] << 8; }
static u32 cn_l32(const u8 *p) { return cn_l16(p) | cn_l16(p + 2) << 16; }
static void cn_e32(u8 *p, u32 v) { for (u32 i = 0; i < 4; i++, v >>= 8) p[i] = v; }
#define cn_crc CN_F(u32 (*)(const u8 *, u32), 0x80180D1C)
#define cn_vale CN_F(u32 (*)(u32, u32), 0x8017F14C)       /* o valor serve para este parametro? */
#define cn_faixa CN_F(u32 (*)(u32, u32), 0x80186000)
#define cn_mesmo CN_F(u32 (*)(u8 *, u32), 0x801801BC)     /* os modelos ainda sao os do banco? */
#define cn_livre CN_F(u32 (*)(void), 0x8017FEE8)
#define cn_volume CN_F(void (*)(u32 *), 0x80182054)

/* desvios com a volta para o codigo original: as duas primeiras instrucoes de cada rotina sao push {r4-r7,lr} e add r7,sp,#12 (na do LED, push {r4-r6,lr} e mov r4,r0) */
#define CN_TRAMP(n, a) __asm__(".syntax unified\n.thumb\n.section .text.t_" #n ",\"ax\",%progbits\n.balign 4\n.global t_" #n "\n.thumb_func\nt_" #n ":\n push {r4,r5,r6,r7,lr}\n add r7,sp,#12\n ldr.w pc,7f\n .balign 4\n7: .word " #a "+5\n.text\n");
CN_TRAMP(sinc, 0x8017FFD8) CN_TRAMP(suja, 0x80180C00) CN_TRAMP(vol, 0x80182138)
__asm__(".section .text.t_aceso,\"ax\",%progbits\n.balign 4\n.global t_aceso\n.thumb_func\nt_aceso:\n push {r4,r5,r6,lr}\n mov r4,r0\n ldr.w pc,6f\n .balign 4\n6: .word 0x80184605\n.text\n");
extern void t_sinc(void); extern u32 t_suja(u8 *); extern void t_vol(void); extern u32 t_aceso(u32);

/* leva para E-H os blocos mexidos fora das cenas (troca de modelo, por exemplo), como o original faz em A-D */
static void cn_leva(u32 blocos) {
    for (u32 k = 0; k < 11; k++) if (blocos >> k & 1) for (u32 j = 0; j < (k == 10 ? 13 : 15); j++) { u32 n = 15 * k + j, v = ((volatile u32 *)(ST + 0x2AC))[n]; for (u32 i = 0; i < 4; i++) cn_ex[CN_N / 4 * i + n] = v; }
}
__attribute__((used)) void cn_sinc(void) {
    u8 *b = cn_banco(); if (!b || b[0x3C] != 0xFF) { t_sinc(); return; }
    u32 antes = CN_SUJOS; CN_SUJOS = 0; t_sinc(); u32 novo = CN_SUJOS; CN_SUJOS = antes | novo;
    if (novo) { cn_leva(novo); for (u32 i = 0; i < 4; i++) cn_volume(cn_ex + CN_N / 4 * i); }
}
__attribute__((used)) u32 cn_suja(u8 *b) { u32 r = t_suja(b); if (r && b[0x3C] == 0xFF) cn_leva(CN_SUJOS); return r; }
/* a faixa do VOL ligada ao pedal de expressao pode mudar: o original acerta A-D, aqui E-H */
__attribute__((used)) void cn_vol(void) {
    t_vol(); u8 *b = cn_banco(); if (!b || b[0x3C] != 0xFF || *(volatile u32 *)b || b[0xFEE] || *(volatile u8 *)0x80183F20u || !cn_livre() || !cn_mesmo(b, 0)) return;
    u32 mudou = 0;
    for (u32 i = 0; i < 4; i++) { u32 *s = cn_ex + CN_N / 4 * i, v = s[163]; if (v >> 20 != 0x434 || (v & 127) > 64) continue; u32 a = v >> 8 & 15, c = v >> 12 & 15, d = v >> 16 & 15; if (a > c || c > d || d > 11) continue; cn_volume(s); if (s[163] != v) mudou = 1; }
    if (mudou) { ++*(volatile u32 *)(b + 4); b[0xFEF] = 1; *(volatile u8 *)0x2026003Du = 1; }
}
/* pedido de cena: devolve a acao a fazer ou 255 para nao fazer nada. Cena que ainda nao existe e criada com o som de agora. */
__attribute__((used)) u32 cn_acao(u32 a) {
    u8 *b = cn_banco(); u32 p = b[0x3C], i = (a & 3) + (a >> 2 & 4); if (a & 4) return a;
    if (!p) return a | 4; if (p >> i & 1) return a; return i > 3 && p == 15 ? a | 4 : 255;
}
/* a cena i acabou de ser guardada: cria as que faltam, iguais a ela. Devolve a presenca. */
__attribute__((used)) u32 cn_guardou(u32 i) {
    u8 *b = cn_banco(); u32 p = b[0x3C], *s = cn_cena(b, i), de, ate;
    if (!p) { de = 0; ate = i > 3 ? 8 : 4; } else if (i > 3 && p != 0xFF) { de = 4; ate = 8; } else return p;
    for (; de < ate; de++) if (de != i) { u32 *d = cn_cena(b, de); for (u32 n = 0; n < CN_N / 4; n++) d[n] = s[n]; }
    return ate == 8 ? 0xFF : 15;
}
__attribute__((used)) u32 cn_aceso(u32 f) {
    if (f - 47 > 3) return t_aceso(f);
    u32 i = f - 43, t = *(volatile u32 *)0x80188F98u; u8 *b = cn_banco();
    if (t && !(t == 1 && *(volatile u32 *)0x8018A72Cu != i)) { t = CN_F(u32 (*)(void), 0x800152FA)() - *(volatile u32 *)0x80188F94u; if (t < 500) return !(t / 100 & 1); }
    return b && b[0x3D] == i && b[0x3C] >> i & 1;
}

/* ------------------------------------------------------------- gravacao das 8 cenas dentro do preset */
static u32 cn_prox(const u8 *b, u32 n) { while (n < 165 && !(cn_l16(b + 8 + n / 15 * 2) >> n % 15 & 1)) n++; return n; }
static u32 cn_int(u32 v) { if (!v) return 0; u32 e = (v >> 23) - 127; if (e > 7) return 255; u32 m = (v & 0x7FFFFF) | 0x800000; if (m << (9 + e)) return 255; m >>= 23 - e; return m <= 200 ? m : 255; }
__attribute__((used)) u32 cn_codifica(u8 *b, u32 x) {
    if (b[0x3C] != 0xFF) return CN_F(u32 (*)(u8 *, u32), 0x80181A00)(b, x);
    u8 *c = b + 0xE70; u32 n = 0x52; c[7] = 0xFF;
    for (u32 i = 0; i < 8; i++) { u32 *s = cn_cena(b, i), v = s[165]; c[0x42 + 2 * i] = v; c[0x43 + 2 * i] = v >> 8; const u32 *r = i ? cn_cena(b, 0) : (const u32 *)(b + 0xB00);
        for (u32 p = cn_prox(b, 0); p < 165;) { u32 q = 0; v = s[p]; while (p < 165 && q < 255 && s[p] == r[p]) { q++; p = cn_prox(b, p + 1); }
            if (n + 5 > CN_LIM) return 0;
            if (q) { c[n++] = i ? 0xFC : 0xFD; c[n++] = q; continue; }
            q = cn_int(v); if (q < 201) c[n++] = q; else { if (!cn_vale(p, v)) return 0; c[n++] = 255; cn_e32(c + n, v); n += 4; }
            p = cn_prox(b, p + 1); } }
    c[4] = n; c[5] = n >> 8; cn_e32(c + 12, cn_crc(c + 16, n - 16)); return n;
}
/* grava = 0: so confere; 1: poe no banco */
__attribute__((used)) u32 cn_decodifica(u8 *b, u32 grava) {
    if (!b || b[0xE77] != 0xFF) return CN_F(u32 (*)(u8 *, u32), 0x80181C00)(b, grava);
    const u8 *c = b + 0xE70; u32 L = cn_l16(c + 4), n = 0x52, *a = (u32 *)0x80185000u;
    if (cn_l32(c) != 0x30314353 || c[6] != 2 || L < n || L > CN_LIM || cn_l32(c + 8) != cn_crc(b + 0xAA0, 0x3D0) || cn_l32(c + 12) != cn_crc(c + 16, L - 16) || !CN_F(u32 (*)(u8 *), 0x8017F1FC)(b + 0xAA0)) return 0;
    for (u32 i = 0; i < 28; i++) if (c[16 + i] != b[0x20 + i]) return 0;
    for (u32 k = 0; k < 11; k++) { u32 m; if (!CN_F(u32 (*)(u32, u32 *), 0x80180264)(k, &m) || m != cn_l16(c + 0x2C + 2 * k)) return 0; *(u16 *)(b + 8 + 2 * k) = m; }
    for (u32 volta = 0; volta <= (grava != 0); volta++) { n = 0x52;
        for (u32 i = 0; i < 8; i++) { u32 h = c[0x43 + 2 * i], *s = cn_cena(b, i); if (h > 7 && h - 0x20 > 0x17) return 0; if (volta) s[165] = cn_l16(c + 0x42 + 2 * i);
            for (u32 p = cn_prox(b, 0); p < 165;) { if (n >= L) return 0; u32 t = c[n++], q = 1, v = 0;
                if (t < 201) v = CN_F(u32 (*)(u32), 0x80181524)(t); else if (t == 255) { if (n + 4 > L) return 0; v = cn_l32(c + n); n += 4; } else { if (t != (i ? 0xFC : 0xFD) || n >= L || !(q = c[n++])) return 0; }
                for (; q; q--) { if (p > 164) return 0; if (t - 0xFC < 2) v = i ? a[p] : ((u32 *)(b + 0xB00))[p]; if (!cn_vale(p, v) || !cn_faixa(p, v)) return 0; if (!i) a[p] = v; if (volta) s[p] = v; p = cn_prox(b, p + 1); } } }
        if (n != L) return 0; }
    return 1;
}

/* ------------------------------------------------------------- USB: mensagem 0x1003 versao 2 (docs/CENAS_LT.md) e a fila dela */
static void cn_usb(const u8 *p, u32 cmd) {
    u32 op = p[5], a = p[6], st = 1; u8 *b = cn_banco(), *o = CN_RESP; const u32 *s = 0;
    if (cmd == 0x12) { if (op - 1 < 4 && a < 8) { if (CN_FILA[0]) st = 2; else { CN_FILA[0] = op | a << 8; st = 0; } } }
    else if (cmd == 0x11) { if (!op) st = 0; else if (op == 5 && a < 10 && b) { s = a == 4 ? (u32 *)CN_BASE : a == 5 ? (u32 *)b : cn_cena(b, a < 4 ? a : a - 2); st = 0; } } else return;
    if (s) { u32 k = TRAVA(), *d = (u32 *)(o + 16); for (u32 i = 0; i < CN_N / 4; i++) d[i] = s[i]; SOLTA(k); }
    u32 n = s ? 12 + CN_N : 12; o[0] = 3; o[1] = 0x10; o[2] = n; o[3] = n >> 8; o[4] = 2; o[5] = op; o[6] = st; o[7] = *(volatile u8 *)(ST + 0x2C); for (u32 i = 8; i < 16; i++) o[i] = 0;
    if (b) { o[8] = 1; o[9] = b[0x3E]; o[10] = b[0x3C]; o[11] = b[0x3D]; o[12] = *(volatile u32 *)b; }
    o[13] = CN_FILA[0]; o[14] = *(volatile u8 *)(CN_BASE + 0x2E8); o[15] = 8; MANDA(o, n + 4, 0x12);
}
/* no laco da tela: faz o pedido da fila, depois que a ultima troca de som terminou de entrar (ou de 250 voltas) */
__attribute__((used)) void cn_roda(void) {
    tg_vigia(); u32 q = CN_FILA[0]; if (!q) return; const volatile u8 *e = (const volatile u8 *)0x20260000u;
    if ((e[0x1D] || e[0x22] || e[0x23] != 100) && ++CN_FILA[1] < 250) return;
    CN_FILA[0] = CN_FILA[1] = 0; u32 op = q & 255, a = q >> 8 & 7; if (op == 1) { CN_F(void (*)(u32), 0x80187140)(3); return; }
    u8 *b = cn_banco(); if (!b || *(volatile u32 *)b) return; a = (a & 3) + (a & 4) * 4;
    if (op == 4) { if (b[0x3D] > 7) return; CN_F(u32 (*)(u8 *), 0x801803A0)(b); if (!*(volatile u32 *)b) *(volatile u32 *)b = 9; return; }
    if (op == 3) a += 4; else if (!b[0x3C]) return;
    CN_F(void (*)(u32), 0x80180374)(a);
}

/* ------------------------------------------------------------- pecas pequenas: entram no lugar de instrucoes do original, por isso so mexem nos registradores anotados */
#define CN_PECA(n, corpo) __asm__(".section .text.p_" #n ",\"ax\",%progbits\n.balign 4\n.global p_" #n "\n.thumb_func\np_" #n ":\n" corpo "\n.ltorg\n.text\n");
/* "e uma funcao de cena?" (27 a 35 e 47 a 50): so usa as bandeiras */
#define CN_SE(r, sim, nao) " cmp " r ",#27\n blo.w " nao "\n cmp " r ",#35\n bls.w " sim "\n cmp " r ",#47\n blo.w " nao "\n cmp " r ",#50\n bls.w " sim "\n b.w " nao "\n"
#define CN_VAI(r, sim, nao) CN_SE(r, "1f", "2f") "1: ldr.w pc,7f\n .balign 4\n7: .word " #sim "+1\n2: ldr.w pc,8f\n .balign 4\n8: .word " #nao "+1"
/* pedido -> r1 = cena 0-7, r6 = 0-3 abrir ou 4-7 guardar */
CN_PECA(pedido, " subs r6,r4,#1\n and r1,r6,#3\n tst r6,#16\n it ne\n addne r1,#4\n and r6,r6,#7\n cmp r6,#3\n bx lr")
/* r4 = endereco da cena r1 */
CN_PECA(onde, " mov.w r0,#0x298\n cmp r1,#3\n bhi 1f\n mla r4,r1,r0,r5\n adds r4,#0x40\n bx lr\n1: ldr r4,=cn_ex\n sub.w ip,r1,#4\n mla r4,ip,r0,r4\n mov.w ip,#0\n bx lr")
/* segunda parte da troca: r0 = pedido -> r0 = endereco da cena, r9 = cena */
CN_PECA(onde2, " subs r0,#1\n and r9,r0,#3\n mov.w r1,#0x298\n tst r0,#16\n bne 1f\n mla r0,r9,r1,r4\n adds r0,#0x40\n bx lr\n1: ldr r0,=cn_ex\n mla r0,r9,r1,r0\n add.w r9,r9,#4\n bx lr")
/* parametros do pedal de expressao: o pedido de E-H conta como o de A-D */
CN_PECA(exp1, " ldr.w r0,[r9]\n cmp r0,#17\n blo 1f\n cmp r0,#20\n bhi 1f\n subs r0,#16\n1: bx lr")
CN_PECA(exp2, " ldr r1,[sp,#8]\n subs r0,r1,#1\n cmp r0,#16\n it hs\n subhs r0,#12\n bx lr")
CN_PECA(pres, " ldrb.w r0,[r4,#0xE77]\n strb.w r0,[r4,#0x3C]\n bx lr")
/* chaves do pe. r8 = funcao da chave */
CN_PECA(pe_a, " sub.w r3,r8,#27\n cmp r3,#4\n it lo\n bxlo lr\n sub.w r3,r8,#47\n cmp r3,#4\n bx lr")
CN_PECA(pe_b, " sub.w r3,r8,#47\n cmp r3,#4\n it lo\n bxlo lr\n cmp.w r8,#32\n bx lr")
CN_PECA(pe_c, " sub.w r3,r8,#47\n cmp r3,#3\n it ls\n bxls lr\n cmp.w r8,#30\n bx lr")
CN_PECA(pe_d, " sub.w r3,r8,#47\n cmp r3,#3\n it ls\n bxls lr\n cmp.w r8,#35\n bx lr")
CN_PECA(pe_guarda, " sub.w r0,r8,#23\n cmp r0,#8\n it hs\n subhs r0,#4\n bx lr")          /* 27-30 -> 4-7, 47-50 -> 20-23 */
CN_PECA(pe_qual, " sub.w r1,r8,#27\n cmp r1,#4\n it hs\n subhs r1,#16\n bx lr")             /* 27-30 -> 0-3, 47-50 -> 4-7 */
CN_PECA(pe_abre, " mov r0,r1\n cmp r0,#4\n it hs\n addhs r0,#12\n ldr.w pc,6f\n .balign 4\n6: .word 0x80189A0F")    /* cena -> acao */
CN_PECA(pe_foi, " and r1,r9,#4\n cmp r1,#4\n bx lr")                                        /* foi "guardar"? */
CN_PECA(pe_ult, " sub.w r1,r9,#4\n cmp r1,#16\n it hs\n subhs r1,#12\n bx lr")              /* acao de guardar -> cena */
/* telas e LEDs */
CN_PECA(cor, " cmp r6,#31\n blo 1f\n cmp r6,#35\n bhi 1f\n ldr.w r9,=0x801844C8\n1: bx lr")
CN_PECA(tecla, CN_VAI("r2", 0x80184408, 0x80184480))
CN_PECA(casa, CN_VAI("r7", 0x80184794, 0x801847B8))
CN_PECA(led, " cmp r1,#27\n blo 3f\n" CN_VAI("r1", 0x80184A48, 0x80184A6C) "\n3: ldr.w pc,6f\n .balign 4\n6: .word 0x80184A69")
CN_PECA(led2, CN_VAI("r5", 0x80184B08, 0x80184B1C))
CN_PECA(poe, " cmp r2,#22\n bls 1f\n" CN_VAI("r2", 0x8018708C, 0x801870A6))
CN_PECA(abre, " cmp r0,#22\n bls 1f\n" CN_VAI("r0", 0x80188B60, 0x80188B64))
