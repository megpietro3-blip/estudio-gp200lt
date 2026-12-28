/* ex.c - convolucao do CAB/IR da GP-200LT refeita para dar os MESMOS bits da de fabrica.
   Mesma IR de 1024 amostras, 16 particoes de 64, mesma latencia. O que muda:
   - o espectro de entrada tem simetria exata, entao so 65 raias sao guardadas; as 128 da IR continuam todas (a FFT de fabrica as deixa com erro de arredondamento diferente nas duas metades);
   - os espectros antigos ficam num anel em vez de serem copiados a cada bloco;
   - multiplica e soma no mesmo laco, em registrador (macx.S);
   - as FFTs fazem as contas de fabrica, na ordem de fabrica, em lacos retos de 8 pontos; na volta so sai o que e usado (parte real da segunda metade).
   Os dois filtros do fim fazem as contas de fabrica na ordem de fabrica. */
typedef unsigned char u8; typedef unsigned int u32; typedef float f32;
#define AI static inline __attribute__((always_inline))
#define NI static __attribute__((noinline))
#ifndef P2
#define P2 NI
#endif
#ifndef P2R
#define P2R NI
#endif
#define FMA(a, b, c) __builtin_fmaf(a, b, c)            /* a*b+c */
#define FMS(a, b, c) __builtin_fmaf(-(a), b, c)         /* c-a*b */
#define FNMS(a, b, c) __builtin_fmaf(a, b, -(c))        /* a*b-c */

typedef struct {
    f32 X[32][32][4];        /* [par de raias][lugar no anel, gravado em dobro (w e w+16) para a leitura ser sempre seguida][re im re im] */
    f32 H[32][16][8];        /* [par][particao, da ultima para a primeira][raia k, raia 128-k, raia k+1, raia 127-k] */
    f32 jan[2][64];          /* os dois ultimos blocos de entrada, trocando de papel */
    f32 T[128], Z[256];
    f32 Y[65][4];
    u32 n;                   /* particoes que contam (ate a ultima que nao e zero, de 4 em 4) */
    u32 w, j;                /* proximo lugar do anel ; metade da janela que recebe o bloco novo */
} Mem;
#define MEM(S) ((Mem *)((S) + 0x1C))
#define F(S, o) (*(f32 *)((S) + (o)))

extern void mac(f32 *Y, const f32 *X, const f32 *H, u32 n);
extern const f32 tab128[256], tabreal[128];             /* tabelas de fabrica: cos,sen de 128 pontos ; sen,cos da separacao */
#include "tab64.h"
#define C81 0.7071067690849304f

typedef struct { f32 r[8], i[8]; } V8;
AI V8 dft8(const f32 *x, const f32 *x4, u32 px)
{
    V8 v;
#define PEGA(n, A, B) f32 A##r = x[(n) * px], A##i = x[(n) * px + 1], B##r = x4[(n) * px], B##i = x4[(n) * px + 1]
    PEGA(0, a0, a4); f32 t3 = a4r + a0r, t5 = a0r - a4r, t28 = a4i + a0i, t29 = a0i - a4i;
    PEGA(2, a2, a6); f32 t12 = a6r + a2r, t14 = a2r - a6r, t34 = a6i + a2i, t35 = a2i - a6i;
    f32 t20 = t12 + t3, t22 = t3 - t12, t39 = t34 + t28, t41 = t28 - t34;
    PEGA(1, a1, a5); f32 t7 = a5r + a1r, t8 = a1r - a5r, t31 = a5i + a1i, t32 = a1i - a5i;
    PEGA(3, a3, a7); f32 t16 = a7r + a3r, t18 = a3r - a7r, t37 = a7i + a3i, t38 = a3i - a7i;
    f32 t21 = t16 + t7, t24 = t7 - t16, t40 = t37 + t31, t42 = t31 - t37;
    f32 t53 = (t8 - t18) * C81, t55 = (t18 + t8) * C81, t58 = (t32 - t38) * C81, t54 = (t38 + t32) * C81;
    f32 t56 = t5 - t53, t57 = t53 + t5, t60 = t14 - t55, t61 = t55 + t14, t62 = t29 - t58, t63 = t58 + t29, t59 = t54 + t35, t64 = t35 - t54;
    v.r[0] = t21 + t20; v.i[0] = t40 + t39; v.r[4] = t20 - t21; v.i[4] = t39 - t40;
    v.r[2] = t42 + t22; v.i[2] = t41 - t24; v.r[6] = t22 - t42; v.i[6] = t41 + t24;
    v.r[1] = t59 + t57; v.i[1] = t63 - t61; v.r[7] = t57 - t59; v.i[7] = t63 + t61;
    v.r[5] = t64 + t56; v.i[5] = t62 - t60; v.r[3] = t56 - t64; v.i[3] = t62 + t60;
    return v;
#undef PEGA
}
/* 1a passada de 64 pontos: colunas, com giro */
NI void passo1(const f32 *x, const f32 *x4, f32 *T)
{
    const f32 *t = tab64;
    for (u32 c = 8; c; c--, x += 2, x4 += 2, T += 16, t += 14) {
        V8 v = dft8(x, x4, 16); T[0] = v.r[0]; T[1] = v.i[0];
#define G(k) { f32 co = t[2 * k - 2], si = t[2 * k - 1]; T[2 * k] = k == 4 ? FMA(v.i[k], si, v.r[k] * co) : FMA(v.r[k], co, v.i[k] * si); T[2 * k + 1] = FNMS(v.i[k], co, v.r[k] * si); }
        G(1) G(2) G(3) G(4) G(5) G(6) G(7)
#undef G
    }
}
/* 2a passada: saida natural, com passo p floats entre raias vizinhas */
P2 void passo2(const f32 *T, f32 *Z, u32 p)
{
    for (u32 q = 8; q; q--, T += 2, Z += p) { V8 v = dft8(T, T + 64, 16); for (u32 k = 0; k < 8; k++) { Z[8 * p * k] = v.r[k]; Z[8 * p * k + 1] = v.i[k]; } }
}
/* 2a passada so com a parte real das raias 32..63, em y[0], y[2]... */
P2R void passo2r(const f32 *T, f32 *y)
{
    for (u32 q = 8; q; q--, T += 2, y += 2) { V8 v = dft8(T, T + 64, 16); y[0] = v.r[4]; y[16] = v.r[5]; y[32] = v.r[6]; y[48] = v.r[7]; }
}
/* 1a passada de 128 pontos (base 2): a = 64 complexos da soma, b = da diferenca girada. x0..x3 = entradas l, l+32, l+64, l+96 */
AI void base2(f32 x0r, f32 x0i, f32 x1r, f32 x1i, f32 x2r, f32 x2i, f32 x3r, f32 x3i, f32 co, f32 si, f32 *a, f32 *b)
{
    f32 dr = x0r - x2r, di = x0i - x2i, er = x3r - x1r, ei = x3i - x1i;
    a[0] = x2r + x0r; a[1] = x2i + x0i; a[64] = x3r + x1r; a[65] = x3i + x1i;
    b[0] = FMA(si, di, co * dr); b[1] = FNMS(co, di, si * dr); b[64] = FNMS(si, er, co * ei); b[65] = FMA(si, ei, co * er);
}

/* entrada: 128 amostras reais -> raias 0..64 no lugar D do anel. O vezes 1/2 de fabrica (exato) fica para o fim */
AI void direta(Mem *m, const f32 *x, const f32 *x4, f32 *D)
{
    f32 *Z = m->Z; passo1(x, x4, m->T); passo2(m->T, Z, 2);
    f32 *O = m->T; const f32 *t = tabreal + 2, *p = Z + 2, *q = Z + 126;
    f32 a = Z[0] + Z[0], b = Z[1] + Z[1]; O[0] = b + a; O[1] = a - b;
    O += 2;
    for (u32 k = 63; k; k--) {
        f32 s = *t++, c = *t++, ar = *p++, ai = *p++, br = q[0], bi = q[1]; q -= 2;
        f32 u = ai + bi, v = br - ar, w = ar + br;
        *O++ = FMA(c, u, FMA(s, v, w)); *O++ = FMA(c, v, ai - FMA(s, u, bi));
    }
    O = m->T;
    for (u32 g = 32; g; g--, D += 128, O += 4) { f32 a = O[0], b = O[1], c = O[2], d = O[3]; D[0] = a; D[1] = b; D[2] = c; D[3] = d; D[64] = a; D[65] = b; D[66] = c; D[67] = d; }
}

/* preparo da IR (chamado pelo init no lugar das 16 FFTs de 128 ; ele ja zerou a memoria): mesmas contas da FFT de fabrica */
__attribute__((used, minsize)) void cab_ir(u8 *S, const int *ir)
{
    u32 n = 0; Mem *m = MEM(S); f32 *a = m->jan[0], *b = m->T, *Z = m->Z;          /* a = jan inteira (128 floats) */
    for (u32 p = 0; p < 16; p++, ir += 64) {
        f32 *h = m->H[0][15 - p];
        for (u32 l = 0; l < 64; l++) if (ir[l]) n = p + 4 & ~3u;
        for (u32 l = 0; l < 32; l++) base2((f32)ir[l] * 0x1p-23f, 0, (f32)ir[l + 32] * 0x1p-23f, 0, 0, 0, 0, 0, tab128[2 * l], tab128[2 * l + 1], a + 2 * l, b + 2 * l);
        f32 *U = (f32 *)m->Y; passo1(a, a + 64, U); passo2(U, Z, 4);
        passo1(b, b + 64, U); passo2(U, Z + 2, 4);
        for (u32 k = 0; k < 64; k++) { f32 *d = h + (k >> 1) * 128 + (k & 1) * 4, *e = Z + 2 * ((128 - k) & 127); if (!k) e = Z + 128; d[0] = Z[2 * k]; d[1] = Z[2 * k + 1]; d[2] = e[0]; d[3] = e[1]; }
    }
    m->n = n ? n : 4;
    for (u32 i = 0; i < 128; i++) a[i] = 0;
}

extern void cab_baixo(void), cab_alto(void);                      /* de fabrica: refazem os coeficientes dos filtros */

/* S + : 1150C volume atual, 11508 alvo, 11754/1175C cortes pedidos, 11758/11760 cortes em uso
   11764 b 11770 a (1o filtro) ; 11794 b 117A0 a (2o) ; historicos 1177C x, 11788 y, 117AC = y do 1o, 117B8 saida */
__attribute__((used)) void cab_audio(u8 *S, f32 *buf, const f32 *par, const u8 *on)
{
    f32 alvo = par[1] * 0.009999999776482582f, g = F(S, 0x1150C);
    F(S, 0x11508) = alvo;
    g = g + (alvo - g) * 0.0002267600066261366f;
    if (g == alvo) g = alvo;
    else if (alvo > g) { g = g + 0.0020000000949949026f; if (g >= alvo) g = alvo; }
    else { g = g + -0.0020000000949949026f; if (!(g > alvo)) g = alvo; }
    F(S, 0x1150C) = g;
    if (!*on) return;
    Mem *m = MEM(S);
    f32 lo = par[5], hi = par[6]; F(S, 0x11754) = lo; F(S, 0x1175C) = hi;

    u32 j = m->j, w = m->w; f32 *novo = m->jan[j]; m->j = j ^ 1; m->w = (w + 1) & 15;
    for (u32 i = 0; i < 64; i += 4) { f32 a = buf[2 * i], b = buf[2 * i + 2], c = buf[2 * i + 4], d = buf[2 * i + 6]; novo[i] = a; novo[i + 1] = b; novo[i + 2] = c; novo[i + 3] = d; }
    direta(m, m->jan[j ^ 1], novo, m->X[0][w]);
    u32 n = m->n; f32 *Y = m->Y[0]; const f32 *x = m->X[0][w + 17 - n], *h = m->H[0][16 - n]; mac(Y, x, h, n);
    /* raias 0 e 64: so parte real */
    { f32 a = 0, b = 0; for (; n; n--, h += 8, x += 4) { a += h[0] * x[0]; b += h[2] * x[1]; }
      Y[0] = a; Y[1] = 0; Y[258] = b; Y[259] = 0; }

    /* volta: Y ja traz o conjugado, como a FFT inversa de fabrica faz na entrada */
    f32 *A = m->T, *B = m->Z, *y = m->Z;
    { const f32 *t = tab128, *k0 = Y, *k1 = Y + 128, *k2 = Y + 258, *k3 = Y + 130; f32 *a = A, *b = B;
      for (u32 l = 32; l; l--, k0 += 4, k1 += 4, k2 -= 4, k3 -= 4, t += 2, a += 2, b += 2) base2(k0[0], k0[1], k1[0], k1[1], k2[0], k2[1], k3[0], k3[1], t[0], t[1], a, b); }
    passo1(A, A + 64, Y); passo1(B, B + 64, B + 128);
    passo2r(Y, y); passo2r(B + 128, y + 1);

    if (F(S, 0x11758) != lo) { F(S, 0x11758) = 20.0f > lo ? 19.0f : lo; cab_baixo(); }
    if (F(S, 0x11760) != hi) { F(S, 0x11760) = hi > 20000.0f ? 20001.0f : hi; cab_alto(); }

    const f32 k = 0.27000001072883606f * 0x1p-8f;                 /* 1/128 da inversa e o 1/2 da direta entram aqui: potencias de 2, exatas */
    const f32 b0 = F(S, 0x11764), b1 = F(S, 0x11768), b2 = F(S, 0x1176C), a0 = F(S, 0x11770), a1 = F(S, 0x11774), a2 = F(S, 0x11778);
    const f32 c0 = F(S, 0x11794), c1 = F(S, 0x11798), c2 = F(S, 0x1179C), d0 = F(S, 0x117A0), d1 = F(S, 0x117A4), d2 = F(S, 0x117A8);
    f32 x1 = F(S, 0x11780), x2 = F(S, 0x11784), y1 = F(S, 0x1178C), y2 = F(S, 0x11790), z1 = F(S, 0x117BC), z2 = F(S, 0x117C0);
#define UM(n, X1, X2, Y1, Y2, Z1, Z2) { f32 x = y[n] * g * k; x = __builtin_fminf(__builtin_fmaxf(x, -2.7548999786376953f), 2.7548999786376953f); \
        f32 v = X1 * b1; v = FMA(x, b0, v); v = FMA(X2, b2, v); v = FMS(Y1, a1, v); v = FMS(Y2, a2, v); v = v / a0; \
        f32 o = Y1 * c1; o = FMA(v, c0, o); o = FMA(Y2, c2, o); o = FMS(Z1, d1, o); o = FMS(Z2, d2, o); o = o / d0; \
        buf[2 * (n)] = o; buf[2 * (n) + 1] = o; X2 = x; Y2 = v; Z2 = o; }
    for (u32 n = 32; n; n--, y += 2, buf += 4) { UM(0, x1, x2, y1, y2, z1, z2) UM(1, x2, x1, y2, y1, z2, z1) }
    F(S, 0x1177C) = F(S, 0x11780) = x1; F(S, 0x11784) = x2; F(S, 0x11788) = F(S, 0x1178C) = F(S, 0x117AC) = F(S, 0x117B0) = y1; F(S, 0x11790) = F(S, 0x117B4) = y2;
    F(S, 0x117B8) = F(S, 0x117BC) = z1; F(S, 0x117C0) = z2;
}
