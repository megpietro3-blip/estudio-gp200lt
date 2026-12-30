/* ab.h - cadeia A/B pela propria pedaleira, dentro de Patch Settings > FX Loop. Codigo nosso (MIT).
   Pagina 2, botao do meio: Parallel, Series e agora A/B. Com o A/B ligado ha uma pagina 3 com o desenho dos blocos em tres linhas: A em cima, a serie no meio e B embaixo.
   Na pagina 3 (2.17, do jeito que o Pietro pediu): girar o PARA escolhe o bloco e nunca sai da tela; clicar no PARA liga o modo mover, e ai o giro do PARA anda com o bloco na linha dele.
   O botao do meio joga o bloco escolhido para o A (para cima) ou para o B (para baixo). O da esquerda, girado para a esquerda, puxa para dentro do A/B o bloco que esta a esquerda
   (para a direita, devolve); o da direita, girado para a direita, puxa o bloco da direita (para a esquerda, devolve). So o Back sai da pagina.
   Quem aplica e a mesma rotina que atende o programa no computador: ordem da cadeia (tipo 8) e 0x1003 versao 1. Mesmo som, mesma marca de preset mudado. */
#define AB_P1 (*(volatile u32 *)0x2025FA38u)
#define AB_P2 (*(volatile u32 *)0x2025F9FCu)
#define AB_PRESET ((const volatile u8 *)0x2025FD00u)
#define AB_ORDEM (AB_PRESET + 0x6C)
#define AB_PAG(u) (*(volatile u16 *)((u) + 0x72))
#define AB_SERIE ((u32 (*)(void))0x9539u)
#define AB_PINTA ((void (*)(u32, u32))0x80023B7Du)
#define AB_TEXTO ((const char *(*)(u32))0x800150CBu)
#define AB_TELA ((u32 (*)(u32))0x801D1401u)
#define AB_GIRO0 ((u32 (*)(u32, const s32 *))0x80017C89u)       /* giro do PARA na tela de Patch Settings (tabela de eventos 0x800DE2E8) */
#define AB_VOLTA ((u32 (*)(u32, const s32 *))0x80017567u)       /* botao Back na mesma tela */
/* o desenho e parte da cadeia moram fora do espaco do painel (monta.py: secao .ab) */
#define AB_DESENHO __attribute__((section(".text.abd")))
#define AB_LETRA 0x802A50ACu
#define AB_ROXO 0xFF8B5CF6u
#define AB_AZUL 0xFF2F7BFFu
static struct { u32 janela, dono, visto, sel, move; } ab;
/* v = valor da mensagem: versao, ligado, inicio, divisao, fim, inverte, alinha, mistura, pan A, pan B, 0, 0 */
static u32 ab_le(u8 *v) {
    u32 a = AB_P1, b = AB_P2, t = a >> 20; for (u32 i = 0; i < 12; i++) v[i] = 0;
    v[0] = 1; v[2] = a >> 8 & 15; v[3] = a >> 12 & 15; v[4] = a >> 16 & 15; v[5] = a >> 7 & 1; v[6] = t == 0x4A5 ? (a & 127) - 32 : 0 - (a & 127); v[7] = b >> 16; v[8] = b - 100; v[9] = (b >> 8 & 255) - 100;
    return v[1] = (t == 0x4A5 || t == 0x4A6) && b >> 24 == 0x46 && v[2] <= v[3] && v[3] <= v[4] && v[4] <= 11;
}
static void ab_poe(const u8 *v) { u32 m[4]; u8 *p = (u8 *)m; m[0] = 0x000C1003u; for (u32 i = 0; i < 12; i++) p[4 + i] = v[i]; USB0(p, 16, 0x12); }      /* 0x12 = SET (0x11 e so a pergunta) */
/* nova ordem dos 11 blocos, pela mensagem que o programa usa (tipo 8: preset, 0, posicoes do FX Loop, ordem, 0). Quem atende o tipo 8 esta na tabela de mensagens do firmware */
#define AB_USB_ORDEM ((void (*)(const u8 *, u32, u32))*(volatile u32 *)0x80034498u)
static void ab_ordem(const u8 *o) { u32 m[5]; u8 *p = (u8 *)m; m[0] = 0x00100008u; p[4] = AB_PRESET[6]; p[5] = 0; p[6] = AB_PRESET[0x6A]; p[7] = AB_PRESET[0x6B]; for (u32 i = 0; i < 11; i++) p[8 + i] = o[i]; p[19] = 0; AB_USB_ORDEM(p, 20, 0x12); }
static void ab_liga(u32 liga) {
    u8 v[12]; for (u32 i = 0; i < 12; i++) v[i] = 0;
    v[0] = 1;
    if (liga) { u32 a = 0, c = 0; for (u32 i = 0; i < 11; i++) { if (AB_ORDEM[i] == 3) a = i; if (AB_ORDEM[i] == 5) c = i; } v[1] = 1; v[2] = a; v[3] = v[4] = (c > a ? c : a) + 1; }     /* como no programa: AMP ate CAB em A, B vazio. O som nao muda ate por algo em B */
    ab_poe(v);
}
/* trecho da posicao i: 0 antes da divisao, 1 A, 2 B, 3 depois da juncao */
static u32 ab_trecho(const u8 *v, u32 i) { return i < v[2] ? 0 : i < v[3] ? 1 : i < v[4] ? 2 : 3; }
/* separa a cadeia nos quatro trechos (antes, A, B, depois) */
AB_DESENHO __attribute__((noinline)) static u32 ab_parte(u8 *v, u8 L[4][11], u8 *n) { if (!ab_le(v)) return 0; n[0] = n[1] = n[2] = n[3] = 0; for (u32 i = 0; i < 11; i++) { u32 h = ab_trecho(v, i); L[h][n[h]++] = AB_ORDEM[i]; } return 1; }
AB_DESENHO __attribute__((noinline)) static u32 ab_tira(u8 *l, u8 *n, u32 i) { u32 k = l[i]; for (u32 j = i; j + 1 < *n; j++) l[j] = l[j + 1]; (*n)--; return k; }
AB_DESENHO __attribute__((noinline)) static void ab_poe_em(u8 *l, u8 *n, u32 i, u32 k) { for (u32 j = *n; j > i; j--) l[j] = l[j - 1]; l[i] = k; (*n)++; }
/* junta os trechos de novo e manda: ordem (se mudou) e divisoes. A escolha continua no mesmo bloco */
__attribute__((noinline)) static void ab_junta(u8 *v, u8 L[4][11], const u8 *n, u32 k) {
    u8 o[11]; u32 j = 0, mudou = 0, vazio = v[3] == v[4];
    for (u32 h = 0; h < 4; h++) for (u32 i = 0; i < n[h]; i++, j++) { o[j] = L[h][i]; if (o[j] != AB_ORDEM[j]) mudou = 1; if (o[j] == k) ab.sel = j; }
    v[2] = n[0]; v[3] = n[0] + n[1]; v[4] = v[3] + n[2];
    if (v[3] == v[4]) v[7] = 0; else if (vazio && !v[7]) v[7] = 100;       /* B ganhou o primeiro bloco: metade de cada */
    if (mudou) ab_ordem(o);
    ab_poe(v);
}
/* qual botao: 0 PARA no modo mover, 1 esquerda, 2 meio, 3 direita. d: sentido do giro */
static void ab_mexe(u32 qual, s32 d) {
    u8 v[12], L[4][11], n[4]; u32 s = ab.sel, k, g, at = 0;
    if (s > 10 || !d || !ab_parte(v, L, n)) return;
    k = AB_ORDEM[s]; g = ab_trecho(v, s); for (u32 i = 0; i < s; i++) if (ab_trecho(v, i) == g) at++;
    if (qual == 0) { s32 a = (s32)at + (d > 0 ? 1 : -1); if (a < 0 || a >= n[g]) return; ab_tira(L[g], &n[g], at); ab_poe_em(L[g], &n[g], (u32)a, k); }
    else if (qual == 2) { if (d > 0 && g == 1) { ab_tira(L[1], &n[1], at); ab_poe_em(L[2], &n[2], n[2], k); } else if (d < 0 && g == 2) { ab_tira(L[2], &n[2], at); ab_poe_em(L[1], &n[1], n[1], k); } else return; }
    else if (qual == 1) {
        if (d < 0) { if (!n[0]) return; ab_poe_em(L[1], &n[1], 0, ab_tira(L[0], &n[0], n[0] - 1)); }
        else if (n[1]) ab_poe_em(L[0], &n[0], n[0], ab_tira(L[1], &n[1], 0)); else if (n[2]) ab_poe_em(L[0], &n[0], n[0], ab_tira(L[2], &n[2], 0)); else return;
    } else {
        if (d > 0) { if (!n[3]) return; ab_poe_em(L[2], &n[2], n[2], ab_tira(L[3], &n[3], 0)); }
        else if (n[2]) ab_poe_em(L[3], &n[3], 0, ab_tira(L[2], &n[2], n[2] - 1)); else if (n[1]) ab_poe_em(L[3], &n[3], 0, ab_tira(L[1], &n[1], n[1] - 1)); else return;
    }
    ab_junta(v, L, n, k);
}
/* a pagina 3 esta na tela: FX Loop aberto (0x67 = dentro do item, 0x74 = 3) e pagina 2 */
static u32 ab_edita(u32 u) { return AB_PAG(u) == 2 && *(volatile u8 *)(u + 0x67) == 1 && *(volatile u16 *)(u + 0x74) == 3; }
/* giro dos tres botoes: devolve a pagina para o codigo de fabrica, ou 9 para ele nao fazer nada */
__attribute__((used)) u32 ab_k1(u32 u, const s32 *ev) { u32 p = AB_PAG(u); if (p == 2) ab_mexe(1, ev[1]); return p; }
__attribute__((used)) u32 ab_k2(u32 u, const s32 *ev) {
    u32 p = AB_PAG(u); s32 d = ev[1]; u8 v[12];
    if (p == 2) ab_mexe(2, d);
    else if (p == 1 && d) { if (ab_le(v)) { if (d < 0) ab_liga(0); return 9; } if (d > 0 && AB_SERIE() == 1) { ab_liga(1); return 9; } }
    return p;
}
__attribute__((used)) u32 ab_k3(u32 u, const s32 *ev) { u32 p = AB_PAG(u); if (p == 2) ab_mexe(3, ev[1]); return p; }
/* PARA apertado: 1, 2, 3 (se o A/B esta ligado). Na pagina 3 ele liga e desliga o modo mover; dali so o Back sai */
__attribute__((used)) u32 ab_pag(u32 u) {
    u8 v[12]; u32 p = AB_PAG(u);
    if (p == 2) { ab.move = !ab.move; return 2; }
    else if (!p) p = 1;
    else if (p == 1 && ab_le(v)) { p = 2; ab.sel = v[2] < 11 ? v[2] : 0; ab.move = 0; }
    else p = 0;
    AB_PAG(u) = p; return p;
}
/* giro do PARA: na pagina 3 escolhe o bloco (ou anda com ele, no modo mover). Fora dela, o de fabrica */
__attribute__((used)) u32 pn_ab_giro(u32 u, const s32 *ev) {
    s32 d = ev[1];
    if (!ab_edita(u)) return AB_GIRO0(u, ev);
    if (ab.move) ab_mexe(0, d); else if (d > 0) ab.sel = ab.sel >= 10 ? 0 : ab.sel + 1; else if (d < 0) ab.sel = ab.sel && ab.sel <= 10 ? ab.sel - 1 : 10;
    return 0;
}
/* Back: na pagina 3 volta para a pagina do liga/desliga do A/B. Fora dela, o de fabrica */
__attribute__((used)) u32 pn_ab_volta(u32 u, const s32 *ev) {
    if (!ab_edita(u)) return AB_VOLTA(u, ev);
    ab.move = 0; AB_PAG(u) = 1; AB_PINTA(*(volatile u32 *)(u + 0x58), 1); return 0;
}
__attribute__((used)) void pn_ab_pinta(u32 tela, u32 p) { AB_PINTA(tela, p > 1 ? 1 : p); }
__attribute__((used)) u32 pn_ab_modo(void) { u8 v[12]; return ab_le(v) ? 2 : AB_SERIE(); }
__attribute__((used)) const char *pn_ab_texto(u32 i) { return i == 0xF3 ? "A/B" : AB_TEXTO(i); }
#define SHIM(n, u, e) __attribute__((naked, used)) void pn_##n(void) { __asm__("mov r0, " u "\n mov r1, " e "\n movw r12, #:lower16:" #n "\n movt r12, #:upper16:" #n "\n bx r12"); }
SHIM(ab_k1, "r5", "r6") SHIM(ab_k2, "r5", "r6") SHIM(ab_k3, "r4", "r5") SHIM(ab_pag, "r4", "r5")

AB_DESENHO static void ab_caixa(s32 x, s32 y, s32 l, s32 a, u32 cor, u32 tinta, const char *t) { Ret r = {(short)x, (short)y, (short)(x + l), (short)(y + a)}; G_COR(cor); G_REDONDO(x, y, x + l, y + a, 6); G_FUNDO(cor); G_COR(tinta); G_TEXTO(t, &r, 0x0E, 0x7FFF); }
AB_DESENHO static void ab_desenha(void) {
    static const char N[] = "PRE\0WAH\0DST\0AMP\0NR\0\0CAB\0EQ\0\0MOD\0DLY\0RVB\0VOL", T[] = "< ADD\0A / B\0ADD >\0PARA: CHOOSE\0PARA: MOVE";
    u8 v[12]; ab_le(v); G_COR(PRETO); G_CHEIO(0, 0, 479, 271); G_FONTE(PC_F30);
    ab_caixa(8, 10, 120, 32, 0xFF1D2A55u, 0xFFFFFFFFu, "CHAIN A/B"); G_FONTE(AB_LETRA); ab_caixa(300, 14, 172, 24, ab.move ? 0xFFFFC83Du : PRETO, ab.move ? PRETO : CLARO, ab.move ? T + 31 : T + 18);
    s32 xi = 3 + v[2] * 43, xf = 2 + v[4] * 43; G_COR(CLARO); G_CHEIO(0, 119, xi, 120); G_CHEIO(xf, 119, 479, 120); G_CHEIO(xi, 79, xf, 80); G_CHEIO(xi, 159, xf, 160); G_CHEIO(xi - 1, 79, xi, 160); G_CHEIO(xf - 1, 79, xf, 160);
    const char *nome = "?";
    for (u32 i = 0; i < 11; i++) {
        u32 k = AB_ORDEM[i], g = ab_trecho(v, i); s32 x = 5 + (s32)i * 43, y = g == 1 ? 64 : g == 2 ? 144 : 104; const char *t = k < 11 ? N + k * 4 : "?";
        if (i == ab.sel) { nome = t; G_COR(ab.move ? 0xFFFFC83Du : 0xFFFFFFFFu); G_REDONDO(x - 3, y - 3, x + 40, y + 35, 8); }
        ab_caixa(x, y, 37, 32, g == 1 ? AB_ROXO : g == 2 ? AB_AZUL : 0xFF26304Fu, 0xFFFFFFFFu, t);
    }
    for (u32 i = 0; i < 3; i++) {
        u32 x = 5 + i * 158;
        G_COR(0xFF1B2138u); G_REDONDO((s32)x, 200, (s32)x + 152, 266, 6); G_FONTE(AB_LETRA); ab_caixa((s32)x + 4, 204, 144, 24, 0xFF1B2138u, CLARO, T + i * 6);
        G_FONTE(PC_F30); ab_caixa((s32)x + 4, 230, 144, 32, 0xFF1B2138u, 0xFFFFFFFFu, i == 1 ? nome : i ? ">" : "<");
    }
}
AB_DESENHO static void ab_janela(void *msg) { u32 id = *(u32 *)msg; if (id == 15) { ab_desenha(); return; } if (id == 11) ab.janela = 0; W_PADRAO(msg); }
/* no lugar da rotina que atualiza a tela da cadeia */
__attribute__((used)) u32 pn_ab_tela(u32 u) {
    /* a mesma tela serve os outros itens do menu (Footswitch, ...), e neles o campo 0x72 e outra coisa (a aba). So mexe com o FX Loop aberto */
    u32 r = AB_TELA(u), tela = *(volatile u32 *)(u + 0x58), p = AB_PAG(u), fx = *(volatile u16 *)(u + 0x74) == 3; u8 v[12];
    if (fx && p == 2 && !ab_le(v)) { AB_PAG(u) = 1; AB_PINTA(tela, 1); p = 1; ab.move = 0; }
    if (!fx || p != 2 || *(volatile u8 *)(u + 0x69)) { if (ab.janela) { W_APAGA(ab.janela); ab.janela = 0; } return r; }
    u32 h = AB_P1 + ab.sel + ab.move * 977; for (u32 i = 0; i < 11; i++) h = h * 33 + AB_ORDEM[i];
    if (!ab.janela || ab.dono != tela) { ab.dono = tela; ab.visto = h; ab.janela = W_FILHA(0, 0, 480, 272, tela, 2, (void *)((u32)ab_janela | 1), 0); }
    else if (h != ab.visto) { ab.visto = h; W_REDESENHA(ab.janela); }
    return r;
}
