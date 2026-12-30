/* ab.h - cadeia A/B pela propria pedaleira, dentro de Patch Settings > FX Loop. Codigo nosso (MIT).
   Pagina 2, botao do meio: Parallel, Series e agora A/B. Com o A/B ligado ha uma pagina 3: inicio, divisao e fim, com o desenho dos blocos.
   Quem aplica e a mesma rotina que atende o programa no computador (0x1003 versao 1): mesmo som, mesma marca de preset mudado, e a resposta avisa o programa. */
#define AB_P1 (*(volatile u32 *)0x2025FA38u)
#define AB_P2 (*(volatile u32 *)0x2025F9FCu)
#define AB_ORDEM ((const volatile u8 *)0x2025FD6Cu)
#define AB_PAG(u) (*(volatile u16 *)((u) + 0x72))
#define AB_SERIE ((u32 (*)(void))0x9539u)
#define AB_PINTA ((void (*)(u32, u32))0x80023B7Du)
#define AB_TEXTO ((const char *(*)(u32))0x800150CBu)
#define AB_TELA ((u32 (*)(u32))0x801D1401u)
#define AB_LETRA 0x802A50ACu
#define AB_ROXO 0xFF8B5CF6u
#define AB_AZUL 0xFF2F7BFFu
static struct { u32 janela, dono, visto; } ab;
/* v = valor da mensagem: versao, ligado, inicio, divisao, fim, inverte, alinha, mistura, pan A, pan B, 0, 0 */
static u32 ab_le(u8 *v) {
    u32 a = AB_P1, b = AB_P2, t = a >> 20; for (u32 i = 0; i < 12; i++) v[i] = 0;
    v[0] = 1; v[2] = a >> 8 & 15; v[3] = a >> 12 & 15; v[4] = a >> 16 & 15; v[5] = a >> 7 & 1; v[6] = t == 0x4A5 ? (a & 127) - 32 : 0 - (a & 127); v[7] = b >> 16; v[8] = b - 100; v[9] = (b >> 8 & 255) - 100;
    return v[1] = (t == 0x4A5 || t == 0x4A6) && b >> 24 == 0x46 && v[2] <= v[3] && v[3] <= v[4] && v[4] <= 11;
}
static void ab_poe(const u8 *v) { u32 m[4]; u8 *p = (u8 *)m; m[0] = 0x000C1003u; for (u32 i = 0; i < 12; i++) p[4 + i] = v[i]; USB0(p, 16, 0x12); }      /* 0x12 = SET (0x11 e so a pergunta) */
static void ab_liga(u32 liga) {
    u8 v[12]; for (u32 i = 0; i < 12; i++) v[i] = 0;
    v[0] = 1;
    if (liga) { u32 a = 0, c = 0; for (u32 i = 0; i < 11; i++) { if (AB_ORDEM[i] == 3) a = i; if (AB_ORDEM[i] == 5) c = i; } v[1] = 1; v[2] = a; v[3] = v[4] = (c > a ? c : a) + 1; }     /* como no programa: AMP ate CAB em A, B vazio. O som nao muda ate por algo em B */
    ab_poe(v);
}
static void ab_gira(u32 q, s32 d) {
    u8 v[12]; if (!d || !ab_le(v)) return;
    u32 vazio = v[3] == v[4], n = v[2 + q], lo = q ? v[1 + q] : 0, hi = q < 2 ? v[3 + q] : 11;
    if (d > 0 ? n >= hi : n <= lo) return;
    v[2 + q] = d > 0 ? n + 1 : n - 1;
    if (v[3] == v[4]) v[7] = 0; else if (vazio && !v[7]) v[7] = 100;       /* B ganhou o primeiro bloco: metade de cada */
    ab_poe(v);
}
/* giro dos tres botoes: devolve a pagina para o codigo de fabrica, ou 9 para ele nao fazer nada */
__attribute__((used)) u32 ab_k1(u32 u, const s32 *ev) { u32 p = AB_PAG(u); if (p == 2) ab_gira(0, ev[1]); return p; }
__attribute__((used)) u32 ab_k2(u32 u, const s32 *ev) {
    u32 p = AB_PAG(u); s32 d = ev[1]; u8 v[12];
    if (p == 2) ab_gira(1, d);
    else if (p == 1 && d) { if (ab_le(v)) { if (d < 0) ab_liga(0); return 9; } if (d > 0 && AB_SERIE() == 1) { ab_liga(1); return 9; } }
    return p;
}
__attribute__((used)) u32 ab_k3(u32 u, const s32 *ev) { u32 p = AB_PAG(u); if (p == 2) ab_gira(2, ev[1]); return p; }
/* PARA apertado: 1, 2, 3 (se o A/B esta ligado) e volta */
__attribute__((used)) u32 ab_pag(u32 u) { u8 v[12]; u32 p = AB_PAG(u); p = !p ? 1 : p == 1 && ab_le(v) ? 2 : 0; AB_PAG(u) = p; return p; }
__attribute__((used)) void pn_ab_pinta(u32 tela, u32 p) { AB_PINTA(tela, p > 1 ? 1 : p); }
__attribute__((used)) u32 pn_ab_modo(void) { u8 v[12]; return ab_le(v) ? 2 : AB_SERIE(); }
__attribute__((used)) const char *pn_ab_texto(u32 i) { return i == 0xF3 ? "A/B" : AB_TEXTO(i); }
#define SHIM(n, u, e) __attribute__((naked, used)) void pn_##n(void) { __asm__("mov r0, " u "\n mov r1, " e "\n movw r12, #:lower16:" #n "\n movt r12, #:upper16:" #n "\n bx r12"); }
SHIM(ab_k1, "r5", "r6") SHIM(ab_k2, "r5", "r6") SHIM(ab_k3, "r4", "r5") SHIM(ab_pag, "r4", "r5")

static void ab_caixa(s32 x, s32 y, s32 l, s32 a, u32 cor, u32 tinta, const char *t) { Ret r = {(short)x, (short)y, (short)(x + l), (short)(y + a)}; G_COR(cor); G_REDONDO(x, y, x + l, y + a, 6); G_FUNDO(cor); G_COR(tinta); G_TEXTO(t, &r, 0x0E, 0x7FFF); }
static void ab_desenha(void) {
    static const char N[] = "PRE\0WAH\0DST\0AMP\0NR\0\0CAB\0EQ\0\0MOD\0DLY\0RVB\0VOL", T[] = "A FROM\0B FROM\0A+B AT";
    u8 v[12]; ab_le(v); G_COR(PRETO); G_CHEIO(0, 0, 479, 271); G_FONTE(PC_F30);
    ab_caixa(8, 10, 120, 32, 0xFF1D2A55u, 0xFFFFFFFFu, "CHAIN A/B"); G_FONTE(AB_LETRA);
    s32 xi = 3 + v[2] * 43, xf = 2 + v[4] * 43; G_COR(CLARO); G_CHEIO(0, 119, xi, 120); G_CHEIO(xf, 119, 479, 120); G_CHEIO(xi, 79, xf, 80); G_CHEIO(xi, 159, xf, 160); G_CHEIO(xi - 1, 79, xi, 160); G_CHEIO(xf - 1, 79, xf, 160);
    for (u32 i = 0; i < 11; i++) { u32 k = AB_ORDEM[i], g = i < v[2] || i >= v[4] ? 0 : i < v[3] ? 1 : 2; ab_caixa(5 + (s32)i * 43, g == 1 ? 64 : g ? 144 : 104, 37, 32, g == 1 ? AB_ROXO : g ? AB_AZUL : 0xFF26304Fu, 0xFFFFFFFFu, k < 11 ? N + k * 4 : "?"); }
    for (u32 i = 0; i < 3; i++) {
        char n[3]; u32 p = v[2 + i] + 1u, x = 5 + i * 158; n[0] = p > 9 ? '1' : ' '; n[1] = '0' + p % 10; n[2] = 0;
        G_COR(0xFF1B2138u); G_REDONDO((s32)x, 200, (s32)x + 152, 266, 6); G_FONTE(AB_LETRA); ab_caixa((s32)x + 4, 204, 144, 24, 0xFF1B2138u, CLARO, T + i * 7); G_FONTE(PC_F30); ab_caixa((s32)x + 4, 230, 144, 32, 0xFF1B2138u, 0xFFFFFFFFu, p > 9 ? n : n + 1);
    }
}
static void ab_janela(void *msg) { u32 id = *(u32 *)msg; if (id == 15) { ab_desenha(); return; } if (id == 11) ab.janela = 0; W_PADRAO(msg); }
/* no lugar da rotina que atualiza a tela da cadeia */
__attribute__((used)) u32 pn_ab_tela(u32 u) {
    /* a mesma tela serve os outros itens do menu (Footswitch, ...), e neles o campo 0x72 e outra coisa (a aba). So mexe com o FX Loop aberto */
    u32 r = AB_TELA(u), tela = *(volatile u32 *)(u + 0x58), p = AB_PAG(u), fx = *(volatile u16 *)(u + 0x74) == 3; u8 v[12];
    if (fx && p == 2 && !ab_le(v)) { AB_PAG(u) = 1; AB_PINTA(tela, 1); p = 1; }
    if (!fx || p != 2 || *(volatile u8 *)(u + 0x69)) { if (ab.janela) { W_APAGA(ab.janela); ab.janela = 0; } return r; }
    u32 h = AB_P1; for (u32 i = 0; i < 11; i++) h = h * 33 + AB_ORDEM[i];
    if (!ab.janela || ab.dono != tela) { ab.dono = tela; ab.visto = h; ab.janela = W_FILHA(0, 0, 480, 272, tela, 2, (void *)((u32)ab_janela | 1), 0); }
    else if (h != ab.visto) { ab.visto = h; W_REDESENHA(ab.janela); }
    return r;
}
