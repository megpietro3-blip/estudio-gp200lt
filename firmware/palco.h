/* palco.h - tela de palco: numero, nome do preset e cena bem grandes, por cima da tela inicial. Codigo nosso (MIT), igual nas duas pedaleiras.
   So existe quando a pessoa liga (ligado != 0). E uma janela filha da tela inicial: fecha junto com ela e so redesenha quando preset ou cena mudam. */
#define G_LARGURA ((s32 (*)(const char *))0x800052FDu)
#define W_APAGA ((void (*)(u32))0x8000C621u)
#define CASA0_CRIA ((u32 (*)(u32))(PC_CRIA | 1u))
#define CASA0_MUDA ((void (*)(u32))(PC_MUDA | 1u))
#define NOME0 ((void (*)(u32, const char *, const char *, u32, u32))(PC_NOME | 1u))
static struct { u32 janela, dono; char numero[8], nome[24]; u8 mudado, cena; } pc;
static u32 copia(char *d, const char *o, u32 n) { u32 i = 0, m = 0; for (; i < n - 1 && o && o[i]; i++) { m |= d[i] != o[i]; d[i] = o[i]; } m |= d[i] != 0; d[i] = 0; return m; }
/* 0 = sem cenas, 1 = som base, 2 em diante = cena A, B... */
static u32 cena_agora(void) { u32 p = *(volatile u32 *)PC_CENAS; if (p - 0x80000000u >= 0x2000000u) return 0; const volatile u8 *c = (const volatile u8 *)p; if (c[0x3E] != 3 || !c[0x3C]) return 0; return c[0x3D] < 8 ? c[0x3D] + 2u : 1; }
static u32 cabe(const char *t, u32 f) { G_FONTE(f); return G_LARGURA(t) <= 464; }
static void linha(const char *t, s32 y0, s32 y1) { Ret r = {4, (short)y0, 475, (short)y1}; G_TEXTO(t, &r, 0x0E, 0x7FFF); }
/* A maior letra da pedaleira tem 36 pontos de altura: pouco para ler em pe. Aqui o desenho dela e ampliado com borda suave, sem gastar memoria. */
typedef struct { u8 larg, passo, linha, z; const u8 *dado; } Letra;               /* 4 bits por ponto, 80 linhas; as maiusculas vao da linha 22 a 58 */
typedef struct Faixa { unsigned short de, ate; const Letra *l; const struct Faixa *mais; } Faixa;
static const Letra *letra(u8 c) { for (const Faixa *f = *(const Faixa **)(PC_F80 + 0x1C); f; f = f->mais) if (c >= f->de && c <= f->ate) return f->l + (c - f->de); return 0; }
static u32 largura(const char *t) { u32 n = 0; for (; *t; t++) { const Letra *l = letra((u8)*t); n += l ? l->passo : 20; } return n; }
static u32 ponto(const Letra *l, s32 x, s32 y) { if (x < 0 || x >= l->larg || y < 0 || y > 79) return 0; u32 b = l->dado[y * l->linha + (x >> 1)]; return x & 1 ? b & 15 : b >> 4; }
/* z = ampliacao em 1/256; base = linha do visor onde a letra se apoia */
static void grande(const char *t, u32 z, s32 base) {
    s32 passo = (256 << 8) / (s32)z, x0 = 240 - (s32)(largura(t) * z >> 9), alto = (s32)(z * 80 >> 8), topo = base - (s32)(z * 58 >> 8);
    for (; *t; t++) {
        const Letra *l = letra((u8)*t); if (!l) { x0 += (s32)(20 * z >> 8); continue; }
        s32 lar = (s32)(l->larg * z >> 8) + 1;
        for (s32 y = 0; y < alto; y++) {
            s32 v = topo + y; if (v < 82 || v > 271) continue;
            s32 sy = (y * passo + passo / 2 - 128), iy = sy >> 8, fy = sy & 255; s32 ini = 0, ant = 0;
            if (iy < 79 && iy >= 0) { const u8 *p = l->dado + iy * l->linha; u32 algo = 0; for (u32 i = 0; i < 2u * l->linha; i++) algo |= p[i]; if (!algo) continue; }
            for (s32 x = 0; x <= lar; x++) {
                s32 n = 0;
                if (x < lar) {
                    s32 sx = x * passo + passo / 2 - 128, ix = sx >> 8, fx = sx & 255;
                    u32 c = (ponto(l, ix, iy) * (256 - fx) + ponto(l, ix + 1, iy) * fx) * (256 - fy) + (ponto(l, ix, iy + 1) * (256 - fx) + ponto(l, ix + 1, iy + 1) * fx) * fy;   /* 0 a 15 << 16 */
                    n = (((s32)(c >> 8) - 1920) * (s32)z >> 8) + 1920; n = n < 0 ? 0 : n > 3840 ? 15 : n >> 8;   /* o contraste cresce com a ampliacao: a borda continua com 1 ponto */
                }
                if (n != ant) { if (ant) { G_COR(PRETO | (u32)ant * 0x111111u); G_CHEIO(x0 + ini, v, x0 + x - 1, v); } ini = x; ant = n; }
            }
        }
        x0 += (s32)(l->passo * z >> 8);
    }
}
static u32 menor(u32 a, u32 b) { return a < b ? a : b; }
static void palco_desenha(void) {
    G_COR(PRETO); G_CHEIO(0, 0, 479, 271); G_FUNDO(PRETO);
    char t[12]; u32 n = 0; while (pc.numero[n] && n < 7) { t[n] = pc.numero[n]; n++; } if (pc.mudado) { t[n++] = ' '; t[n++] = '*'; } t[n] = 0;
    Ret r = {14, 6, 239, 71}; G_COR(AMARELO); G_FONTE(PC_F60); G_TEXTO(t, &r, 0x0C, 0x7FFF);
    if (pc.cena) {
        G_COR(pc.cena > 1 ? VERDE : CINZA); G_REDONDO(296, 14, 465, 63, 10); G_FUNDO(pc.cena > 1 ? VERDE : CINZA); G_COR(pc.cena > 1 ? PRETO : CLARO); G_FONTE(PC_F30);
        const char *b = pc.cena > 1 ? "SCENE  " : "BASE"; for (n = 0; b[n]; n++) t[n] = b[n]; if (pc.cena > 1) t[n - 1] = 'A' + pc.cena - 2; t[n] = 0;
        Ret q = {300, 18, 461, 59}; G_TEXTO(t, &q, 0x0E, 0x7FFF); G_FUNDO(PRETO);
    }
    G_COR(CINZA); G_CHEIO(14, 78, 465, 79); G_COR(0xFFFFFFFFu);
    const char *s = pc.nome; u32 l = largura(s), m = 0, k = 0, d = 99; if (!l) return;
    /* uma linha, ou duas partindo no espaco mais perto do meio: fica a que deixa a letra maior */
    while (s[m]) m++;
    for (u32 i = 1; i + 1 < m; i++) if (s[i] == ' ') { u32 e = 2 * i > m ? 2 * i - m : m - 2 * i; if (e < d) { d = e; k = i; } }
    u32 z1 = menor((464 << 8) / l, 3 << 8);
    if (k) {
        char a[24], b[24]; for (u32 i = 0; i < k; i++) a[i] = s[i]; a[k] = 0; for (u32 i = k + 1; i <= m; i++) b[i - k - 1] = s[i];
        u32 la = largura(a), lb = largura(b), mx = la > lb ? la : lb, z2 = mx ? menor((464 << 8) / mx, 480) : 0;
        if (z2 > z1 + 32 && z2 > 256) { s32 h = (s32)(z2 * 36 >> 8), folga = (190 - 2 * h) / 3; grande(a, z2, 80 + folga + h); grande(b, z2, 74 + 2 * folga + 2 * h); return; }
    }
    if (z1 >= 256) { grande(s, z1, 176 + (s32)(z1 * 16 >> 8)); return; }
    if (!cabe(s, PC_F60) && !cabe(s, PC_F54)) G_FONTE(AF_FONTE);
    linha(s, 84, 267);
}
static void palco_janela(void *msg) { u32 id = *(u32 *)msg; if (id == 15) { palco_desenha(); return; } if (id == 11) pc.janela = 0; W_PADRAO(msg); }
static void palco_vigia(u32 pag) {
    u32 tela = *(u32 *)(pag + PC_TELA); if (!PC_LIGADO) { if (pc.janela) { W_APAGA(pc.janela); pc.janela = 0; } return; }
    u32 c = cena_agora();
    if (!pc.janela || pc.dono != tela) { pc.cena = c; pc.dono = tela; pc.janela = W_FILHA(0, 0, 480, 272, tela, 2, (void *)((u32)palco_janela | 1), 0); return; }
    if (c != pc.cena) { pc.cena = c; W_REDESENHA(pc.janela); }
}
__attribute__((used)) u32 pn_cria(u32 pag) { u32 r = CASA0_CRIA(pag); palco_vigia(pag); return r; }
__attribute__((used)) void pn_muda(u32 pag) { palco_vigia(pag); CASA0_MUDA(pag); }
__attribute__((used)) void pn_nome(u32 tela, const char *numero, const char *nome, u32 mudado, u32 modo) {
    u32 m = copia(pc.numero, numero, sizeof pc.numero) | copia(pc.nome, nome, 21); mudado = !!mudado; if (mudado != pc.mudado) { pc.mudado = mudado; m = 1; }
    NOME0(tela, numero, nome, mudado, modo); if (m && pc.janela) W_REDESENHA(pc.janela);
}
