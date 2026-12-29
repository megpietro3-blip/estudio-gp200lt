/* snap.c - miolo do SnapTone da GP-200LT refeito para dar os MESMOS bits do de fabrica.
   Um SnapTone e: filtro de entrada, FIR A (ate 1024), distorcao a 4x, FIR B (ate 1024), filtro de saida.
   Aqui mudam so as tres partes caras, com as contas de fabrica na ordem de fabrica:
   - FIR A e FIR B: 16 particoes de 64. O espectro de entrada tem simetria exata, entao so 65 raias sao guardadas, num anel, e a soma multiplica e acumula em registrador (mac.S). Mesma ideia do CAB (../cab);
   - subida e descida de 4x: um laco por estagio com a memoria dos filtros em registrador, em vez de uma chamada por amostra;
   - exponencial no lugar, com as contas da de fabrica. Fora da faixa comum chama a propria funcao de fabrica. */
typedef unsigned char u8; typedef unsigned int u32; typedef float f32;
#define AI static inline __attribute__((always_inline))
#define NI static __attribute__((noinline))
#define V1 __attribute__((noinline, section(".v1")))   /* cabem onde estavam as rotinas dos FIR antigos */
#define V2 __attribute__((noinline, section(".v2")))
#define P2 NI
#define P2R AI
#define FMA(a, b, c) __builtin_fmaf(a, b, c)            /* a*b+c */
#define FMS(a, b, c) __builtin_fmaf(-(a), b, c)         /* c-a*b */
#define FNMS(a, b, c) __builtin_fmaf(a, b, -(c))        /* a*b-c */

typedef struct {
    f32 X[32][32][4];        /* [par de raias][lugar no anel, gravado em dobro (w e w+16)][re im re im] */
    f32 H[32][16][8];        /* [par][particao, da primeira para a ultima][raia k, raia 128-k, raia k+1, raia 127-k] */
    f32 jan[2][64];          /* os dois ultimos blocos de entrada, trocando de papel */
    f32 T[128], Z[256];
    f32 Y[65][4];
    u32 n;                   /* particoes que contam, de 4 em 4 */
    u32 w, j;                /* lugar do bloco mais novo no anel (anda para tras) ; metade da janela que recebe o bloco novo */
} Mem;
_Static_assert(sizeof(Mem) <= 0x8F00, "nao cabe no lugar da memoria de fabrica");
#define MEM_A(S) ((Mem *)((S) + 0x280))
#define MEM_B(S) ((Mem *)((S) + 0x9190))

extern void mac(f32 *Y, const f32 *X, const f32 *H, u32 n);
extern f32 exp_fabrica(f32);
extern const f32 tab128[256], tabreal[128];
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


AI void ir(Mem *m, const f32 *t, u32 len)
{
    u32 *z = (u32 *)m; for (u32 i = sizeof(Mem) / 4; i; i--) *z++ = 0;
    if (len > 1024) len = 1024;
    f32 *a = m->jan[0], *b = m->T, *Z = m->Z, *e = m->X[0][0];       /* e: as amostras, completadas com zero */
    u32 n = 0; for (u32 i = 0; i < len; i++) { e[i] = t[i]; if (((const u32 *)t)[i] << 1) n = i + 1; }
    n = (n + 63) / 64; m->n = n ? (n + 3) & ~3u : 4;
    for (u32 p = 0; p < 16; p++, e += 64) {
        f32 *h = m->H[0][p];
        for (u32 l = 0; l < 32; l++) base2(e[l], 0, e[l + 32], 0, 0, 0, 0, 0, tab128[2 * l], tab128[2 * l + 1], a + 2 * l, b + 2 * l);
        f32 *U = (f32 *)m->Y; passo1(a, a + 64, U); passo2(U, Z, 4);
        passo1(b, b + 64, U); passo2(U, Z + 2, 4);
        for (u32 k = 0; k < 64; k++) { f32 *d = h + (k >> 1) * 128 + (k & 1) * 4, *q = Z + 2 * ((128 - k) & 127); if (!k) q = Z + 128; d[0] = Z[2 * k]; d[1] = Z[2 * k + 1]; d[2] = q[0]; d[3] = q[1]; }
    }
    z = (u32 *)m->X; for (u32 i = 1024; i; i--) *z++ = 0;
    for (u32 i = 0; i < 128; i++) a[i] = 0;
}
/* preparo dos dois filtros, no lugar dos dois lacos de FFT do preparo de fabrica. S = memoria do modulo, ja com ponteiros e tamanhos */
__attribute__((used, minsize, noinline, section(".v1"))) void snap_ir(u8 *S)
{
    for (u32 q = 0; q < 2; q++) ir(q ? MEM_B(S) : MEM_A(S), *(const f32 **)(S + 0x60 + 8 * q), *(u32 *)(S + 0x64 + 8 * q));
    *(u32 *)(S + 0x9188) = 1;
}

/* 64 amostras de buf passam pelo filtro */
__attribute__((used)) void snap_conv(f32 *buf, Mem *m)
{
    u32 j = m->j, w = (m->w - 1) & 15; f32 *novo = m->jan[j]; m->j = j ^ 1; m->w = w;
    for (u32 i = 0; i < 64; i += 4) { u32 *d = (u32 *)novo + i, *s = (u32 *)buf + i; u32 a = s[0], b = s[1], c = s[2], e = s[3]; d[0] = a; d[1] = b; d[2] = c; d[3] = e; }
    direta(m, m->jan[j ^ 1], novo, m->X[0][w]);
    u32 n = m->n; f32 *Y = m->Y[0]; const f32 *x = m->X[0][w], *h = m->H[0][0]; mac(Y, x, h, n);
    /* raias 0 e 64: so parte real */
    { f32 a = 0, b = 0; for (; n; n--, h += 8, x += 4) { a += h[0] * x[0]; b += h[2] * x[1]; }
      Y[0] = a; Y[1] = 0; Y[258] = b; Y[259] = 0; }
    f32 *A = m->T, *B = m->Z;
    { const f32 *t = tab128, *k0 = Y, *k1 = Y + 128, *k2 = Y + 258, *k3 = Y + 130; f32 *a = A, *b = B;
      for (u32 l = 32; l; l--, k0 += 4, k1 += 4, k2 -= 4, k3 -= 4, t += 2, a += 2, b += 2) base2(k0[0], k0[1], k1[0], k1[1], k2[0], k2[1], k3[0], k3[1], t[0], t[1], a, b); }
    f32 *y = B; passo1(A, A + 64, Y); passo1(B, B + 64, B + 128);
    passo2r(Y, y); passo2r(B + 128, y + 1);
    const f32 k = 0x1p-8f;                                /* 1/128 da inversa e o 1/2 da direta: potencias de 2, exatas */
    for (u32 i = 16; i; i--, y += 4, buf += 4) { f32 a = y[0] * k, b = y[1] * k, c = y[2] * k, d = y[3] * k; buf[0] = a; buf[1] = b; buf[2] = c; buf[3] = d; }
}

/* passa-tudo de 1a ordem, como o de fabrica: y = c*x + s ; s = x - c*y */
#define PT(x, k) { f32 o = FMA(c##k, x, s##k); s##k = FMS(o, c##k, x); x = o; }
#define PEGA(C, E, k, i) const f32 c##k = (C)[i]; f32 s##k = (E)[i];
#define GUARDA(E, k, i) (E)[i] = s##k;
static V2 void sobe1(const f32 *x, f32 *y, const f32 *C, f32 *E)
{
    PEGA(C, E, 0, 0) PEGA(C, E, 1, 1) PEGA(C, E, 2, 2) PEGA(C, E, 3, 3) PEGA(C, E, 4, 4) PEGA(C, E, 5, 5) PEGA(C, E, 6, 6)
    for (u32 n = 64; n; n--, y += 2) { f32 a = *x++, b = a; PT(a, 0) PT(b, 4) PT(a, 1) PT(b, 5) PT(a, 2) PT(b, 6) PT(a, 3) y[0] = a; y[1] = b; }
    GUARDA(E, 0, 0) GUARDA(E, 1, 1) GUARDA(E, 2, 2) GUARDA(E, 3, 3) GUARDA(E, 4, 4) GUARDA(E, 5, 5) GUARDA(E, 6, 6)
}
static V2 void sobe2(const f32 *x, f32 *y, const f32 *C, f32 *E)
{
    PEGA(C, E, 0, 0) PEGA(C, E, 1, 1) PEGA(C, E, 2, 2) PEGA(C, E, 3, 3) PEGA(C, E, 4, 4)
#define U(i) { f32 a = x[i], b = a; PT(a, 0) PT(b, 3) PT(a, 1) PT(b, 4) PT(a, 2) y[2 * i] = a; y[2 * i + 1] = b; }
    for (u32 n = 64; n; n--, x += 2, y += 4) { U(0) U(1) }
#undef U
    GUARDA(E, 0, 0) GUARDA(E, 1, 1) GUARDA(E, 2, 2) GUARDA(E, 3, 3) GUARDA(E, 4, 4)
}
static V2 void desce1(const f32 *x, f32 *y, const f32 *C, f32 *E, f32 *D)
{
    PEGA(C, E, 0, 0) PEGA(C, E, 1, 1) PEGA(C, E, 2, 2) PEGA(C, E, 3, 3) f32 d = *D;
#define U(i) { f32 a = x[2 * i], b = x[2 * i + 1]; PT(a, 0) PT(b, 2) PT(a, 1) PT(b, 3) y[i] = (d + a) * 0.5f; d = b; }
    for (u32 n = 64; n; n--, x += 4, y += 2) { U(0) U(1) }
#undef U
    GUARDA(E, 0, 0) GUARDA(E, 1, 1) GUARDA(E, 2, 2) GUARDA(E, 3, 3) *D = d;
}
static V2 void desce2(const f32 *x, f32 *y, const f32 *C, f32 *E, f32 *D)
{
    PEGA(C, E, 0, 0) PEGA(C, E, 1, 1) PEGA(C, E, 2, 2) PEGA(C, E, 3, 3) PEGA(C, E, 4, 4) PEGA(C, E, 5, 5) f32 d = *D;
    for (u32 n = 64; n; n--, x += 2) { f32 a = x[0], b = x[1]; PT(a, 0) PT(b, 3) PT(a, 1) PT(b, 4) PT(a, 2) PT(b, 5) *y++ = (d + a) * 0.5f; d = b; }
    GUARDA(E, 0, 0) GUARDA(E, 1, 1) GUARDA(E, 2, 2) GUARDA(E, 3, 3) GUARDA(E, 4, 4) GUARDA(E, 5, 5) *D = d;
}
/* y = A*(1-e^(-k|x|)) de cada lado. 2^(j/4) em duas partes (t1 + t3) e inteiro (t2), como na tabela de fabrica */
extern const f32 et1[4], et2[4], et3[4];
NI void curva(f32 *x, const f32 *P)
{
    const f32 Ap = P[0], An = -P[1], kp = -P[2], kn = P[3], *t = et1;
    for (u32 n = 256; n; n--) {
        f32 v = *x; f32 A, a; if (v > 0) { A = Ap; a = kp * v; } else { A = An; a = kn * v; }
        union { f32 f; u32 u; int i; } b, r; b.f = a;
        if (__builtin_expect(0x99000000u + (b.u << 1) <= 0x1e500000u, 1)) {
            f32 h = __builtin_copysignf(0.5f, a); int q = (int)(h + a * 5.770780086517334f); f32 f = (f32)q;
            a = a - f * 0.17327880859375f; a = a - f * 7.986545824678615e-06f;
            f32 p = 0.16672924160957336f + a * 0.04168231040239334f; p = 0.4999999701976776f + a * p; p = 0.9999999403953552f + a * p; p = p * a;
            const f32 *T = t + (q & 3); r.i = ((q >> 2) + 127) << 23;
            r.f = r.f * ((T[0] + T[4] * p) + T[-4]);
        } else r.f = exp_fabrica(a);
        *x++ = FMS(r.f, A, A);
    }
}
__attribute__((used)) void snap_nl(f32 *buf, u8 *S)
{
#define E(o) ((f32 *)(S + (o)))
    f32 *b2 = MEM_A(S)->T, *b4 = MEM_A(S)->Z;             /* rascunho do filtro A, livre entre as contas dele */
    sobe1(buf, b2, E(0xC0), E(0x130)); sobe2(b2, b4, E(0xDC), E(0x14C));
    curva(b4, E(0x50));
    desce1(b4, b2, E(0x1C8), E(0x228), E(0x274)); desce2(b2, buf, E(0x1B0), E(0x210), E(0x270));
}
