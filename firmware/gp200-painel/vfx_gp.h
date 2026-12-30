/* vfx_gp.h - os comandos VFX na GP-200 comum, em cima do servico de efeitos do FX Lab (Goaltoday) */
#define VX_LE ((int (*)(void *, u32))0x162B1u)
#define VX_TX ((int (*)(const void *, u32))0x16551u)
#define VX_CAIXA 0x2025E474u
#define VX_TRADUTOR 0x803E7A0Cu
#define VX_ALVO "gp200"
#define VX_NS 23u
#define VX_CAB 36u
#define VX_RECEPTOR ((void (*)(const u8 *, u32, u32))0x8006E655u)
/* os lugares do FX Lab com 8 KB ou mais e os unicos de alguns blocos: numero dele, familia e tamanho em KB. Cada lugar aceita um bloco so. */
static const u8 VX_LUG[VX_NS][3] = { { 11, 0, 32 }, { 9, 0, 16 }, { 10, 0, 12 }, { 6, 0, 8 }, { 12, 1, 4 }, { 30, 2, 8 }, { 31, 2, 8 }, { 32, 2, 8 }, { 20, 2, 8 }, { 21, 2, 8 }, { 23, 2, 8 }, { 26, 2, 8 },
    { 103, 6, 4 }, { 104, 6, 4 }, { 105, 7, 32 }, { 109, 8, 4 }, { 107, 8, 4 }, { 108, 8, 4 }, { 106, 8, 4 }, { 124, 9, 8 }, { 119, 9, 8 }, { 116, 9, 8 }, { 115, 9, 8 } };
static u32 vx_cabe(u32 i) { return VX_LUG[i][2] * 1024 + 80; }  /* mais o cabecalho do .fxlab e o do container */
static u32 vx_bloco(u32 f) { return f < 3 ? f + 1 : f - 1; }
static u32 vx_onde(u32 i, u32 bloco) { return vx_bloco(VX_LUG[i][1]) == bloco ? VX_LUG[i][0] : 0; }
static void vx_monta(u32 *p, u32 op, u32 r, u32 a, u32 b, u32 n) {
    p[0] = 0x1009 | (32 + n) << 16; p[1] = 0x0006584Du | op << 24; p[2] = 0x3145584Du; p[3] = 0x21584656u; p[4] = 1; p[5] = r; p[6] = a; p[7] = b; p[8] = n;
}
static void vx_resposta(const void *q);
#include "../vfx.h"
static void vx_resposta(const void *q) { const u32 *p = q; vx.st = p[4] >> 16; vx.r = p[5]; vx.a = p[6]; vx.b = p[7]; vx.dados = (const u8 *)(p + 9); }
static u32 vx_ficha(u32 i, u32 *b, u32 *id, const u8 **nome) {
    u32 k = VX_LUG[i][0]; const u32 *d; if (vx_pede(8, 0, k, 0, 0)) return 0;
    d = (const u32 *)vx.dados; if (d[2] != 1) return 0;
    *b = vx_bloco(VX_LUG[i][1]); *id = 0x47500000u | k; *nome = vx.dados + 64; return 1;
}
static u32 vx_detalhe(u32 i, u8 *o) {
    u32 b, id, k = 16, n; const u8 *nome; if (!vx_ficha(i, &b, &id, &nome)) return 8;
    n = ((const u32 *)vx.dados)[8]; if (n > 15) n = 0;
    vx_cp(o + 8, &id, 4); o[12] = b; o[13] = 0; o[14] = n; o[15] = 0; k = vx_txt(o, k, nome, 23); o[k++] = 0;
    for (u32 j = 1; j <= n; j++) {
        if (vx_pede(8, 0, VX_LUG[i][0], j, 0)) { o[14] = j - 1; break; }
        k = vx_txt(o, k, vx.dados + 64, 15); vx_cp(o + k, vx.dados + 0x2C, 16); k += 16; o[k++] = j - 1; o[k++] = 0; o[k++] = 0; o[k++] = 255; o[k++] = 0; o[k++] = 0;
    }
    return k;
}
static u32 vx_grava(u32 i, u32 bloco) { return vx_pede(6, vx.crc, vx_onde(i, bloco), 0, 0); }
