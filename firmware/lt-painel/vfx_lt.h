/* vfx_lt.h - os comandos VFX na GP-200LT, em cima do receptor de efeitos (lt-efeitos/fx.c) */
#define VX_LE ((int (*)(void *, u32))0x161C1u)
#define VX_TX ((int (*)(const void *, u32))0x163BDu)
#define VX_CAIXA 0x2025E470u
#define VX_TRADUTOR 0x80404820u
#define VX_ALVO "gp200lt"
#define VX_NS 8u
#define VX_CAB 20u
#define VX_RECEPTOR USB0
static u32 vx_cabe(u32 i) { return 12224 + 64; }                /* registro do .fxlab mais o cabecalho do container */
/* onde cada um dos 8 lugares cai, por bloco do VFX (pre, wah, drive, eq, mod, delay, reverb): familia, e o efeito de fabrica que cede o lugar */
static const u8 VX_LUG[7][9] = { { 0, 30, 25, 24, 23, 15, 16, 13, 12 }, { 1, 5, 4, 3, 2, 1, 0, 255, 255 }, { 2, 30, 29, 28, 14, 16, 11, 23, 36 }, { 6, 5, 4, 3, 2, 1, 255, 255, 255 },
    { 7, 27, 26, 25, 24, 23, 22, 21, 20 }, { 8, 20, 4, 14, 2, 21, 19, 18, 17 }, { 9, 14, 9, 6, 5, 12, 11, 7, 8 } };
static u32 vx_bloco(u32 f) { return f < 3 ? f + 1 : f - 1; }
/* chave + 1, ou 0 */
static u32 vx_onde(u32 i, u32 bloco) { for (u32 j = 0; j < 7; j++) if (vx_bloco(VX_LUG[j][0]) == bloco && VX_LUG[j][i + 1] != 255) return (VX_LUG[j][0] << 8 | VX_LUG[j][i + 1]) + 1; return 0; }
static void vx_monta(u32 *p, u32 op, u32 r, u32 a, u32 b, u32 n) { p[0] = 0x1003 | (16 + n) << 16; p[1] = 4 | op << 8; p[2] = r; p[3] = a; p[4] = b; }
static void vx_resposta(const void *q);
#include "../vfx.h"
static void vx_resposta(const void *q) { const u32 *p = q; vx.st = p[1] >> 24; vx.r = p[2]; vx.a = p[3]; vx.b = p[4]; vx.dados = (const u8 *)(p + 5); }
static u32 vx_ficha(u32 i, u32 *b, u32 *id, const u8 **nome) {
    for (u32 s = 0; s < 9; s++) {
        if (vx_pede(8, 0, s, 0, 0) || !vx.r) continue;
        *b = vx_bloco((vx.r - 1) >> 8); if (vx_onde(i, *b) != vx.r) continue;
        const u32 *m = (const u32 *)vx.dados; *id = m[3] ^ m[13]; *nome = vx.dados + m[14]; return 1;
    }
    return 0;
}
static u32 vx_detalhe(u32 i, u8 *o) {
    u32 b, id, k = 16, n; const u8 *nome; if (!vx_ficha(i, &b, &id, &nome)) return 8;
    const u8 *d = vx.dados; const u32 *m = (const u32 *)d; n = m[17]; vx_cp(o + 8, &id, 4); o[12] = b; o[13] = 0; o[14] = n; o[15] = 0; k = vx_txt(o, k, nome, 23); o[k++] = 0;
    for (u32 j = 0; j < n; j++) { const u32 *e = m + 19 + 6 * j; k = vx_txt(o, k, d + e[0], 15); vx_cp(o + k, e + 1, 16); k += 16; o[k++] = j; o[k++] = 0; o[k++] = 0; o[k++] = 255; o[k++] = 0; o[k++] = 0; }
    return k;
}
/* um lugar do VFX guarda um efeito so: depois de gravar, o de outro bloco sai. Com os 8 lugares cheios por outros, recusa sem mexer em nada. */
static void vx_abre_lugar(u32 i, u32 bloco) { u32 s; for (u32 b = 1; b < 9; b++) if (b != bloco && (s = vx_onde(i, b))) vx_pede(7, 0, s - 1, 0, 0); }
static u32 vx_grava(u32 i, u32 bloco) {
    u32 k = vx_onde(i, bloco) - 1, r = vx_pede(6, vx.crc, k, 0, 0);
    if (!r) vx_abre_lugar(i, bloco);
    return r;
}
