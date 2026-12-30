/* vfx.h - os comandos do formato ToneFX VFX (spec/08-transport.md) por SysEx: gravar, consultar e informar. Codigo nosso.
   Entra antes da leitura do USB: separa os quadros F0 7F da caixa que acabou de chegar e deixa o resto seguir igual ao de fabrica.
   Quem grava na memoria continua sendo o receptor de efeitos que ja existia: aqui so se conversa com ele, e a resposta dele nao sai pelo cabo.
   O painel define: VX_LE (leitura de fabrica), VX_TX (envio cru), VX_CAIXA (tamanho u16 em +2, ponteiro em +12), VX_TRADUTOR, VX_ALVO, VX_MAX, VX_NS e as funcoes vx_*. */
#define VX_TAM 1000u
#define VX_PED 512u
static u32 vxb[VX_TAM / 4 + 1];                                 /* chegando: pedido ao receptor, pedaco e quadro; saindo: a resposta */
#define VXB ((u8 *)vxb)
#define VX_Q (VXB + 600)                                        /* o quadro que esta chegando: 8 de cabecalho e os dados ja juntados */
static struct {
    u32 cab[20], n, total, crc, anda, r, a, b; const u8 *dados;       /* cab = 12 da mensagem, 4 dos argumentos, 64 do container */
    u16 q, tx, txn, st, preso; u8 dentro, chk, chkq, meio, seq, soma, aberto, ack, idx, dono, visto, lugar, erro;
} vx;
/* cada pedaleira faz a sua parte */
static u32 vx_ficha(u32 i, u32 *b, u32 *id, const u8 **nome), vx_detalhe(u32 i, u8 *o), vx_grava(u32 i, u32 bloco);
static u32 vx_crc8(u32 c, u32 b) { c ^= b; for (u32 k = 0; k < 8; k++) c = c << 1 ^ (c & 128 ? 0x131 : 0); return c & 255; }
static u32 vx_32(u32 c, const u8 *p, u32 n) { while (n--) { c ^= *p++; for (u32 k = 0; k < 8; k++) c = c >> 1 ^ (0xEDB88320u & -(c & 1)); } return c; }
static void vx_cp(void *d, const void *s, u32 n) { volatile u8 *a = d; const u8 *b = s; while (n--) *a++ = *b++; }
/* um pedido ao receptor de efeitos (com n bytes ja em VXB + VX_CAB). Devolve o estado dele; 255 = nao respondeu */
static u32 vx_pede(u32 op, u32 r, u32 a, u32 b, u32 n) {
    u32 curto[(VX_CAB + 3) / 4], *p = n ? vxb : curto; vx.dono = 1; vx.visto = 0; vx.st = 255;
    vx_monta(p, op, r, a, b, n); VX_RECEPTOR((const u8 *)p, VX_CAB + n, 0x11); vx.dono = 0; return vx.st;
}
/* no lugar do envio, dentro do receptor de efeitos */
__attribute__((used)) void vx_manda(const void *p, u32 n, u32 cmd) { if (vx.dono) vx_resposta(p); else MANDA(p, n, cmd); }
static void vx_larga(void) { if (vx.aberto) vx_pede(5, vx.crc, 0, vx.b, 0); vx.aberto = 0; }

static void vx_resp(u32 cmd, u32 p, u32 n) {                    /* argumentos ja em VXB + 12 */
    u8 *o = VXB; u32 c = 0, t = n + 8; o[4] = p; o[5] = cmd >> 12; o[6] = o[8] = cmd; o[7] = o[9] = cmd >> 8; o[10] = n; o[11] = n >> 8;
    for (u32 i = 0; i < t; i++) c = vx_crc8(c, o[4 + i]);
    o[0] = 1; o[1] = c; o[2] = t; o[3] = t >> 8; vx.txn = t + 4; vx.tx = vx.idx = vx.preso = 0;
}
static u32 vx_txt(u8 *d, u32 o, const u8 *s, u32 max) { for (u32 i = 0; i < max && s[i]; i++) d[o++] = s[i]; d[o] = 0; return o + 1; }
static void vx_info(void) {
    u8 *o = VXB + 12; const char *a = VX_ALVO; u32 i;
    for (i = 24 + VX_NS * 40; i--;) ((volatile u8 *)o)[i] = 0;
    o[0] = o[2] = 1; for (i = 0; a[i]; i++) o[4 + i] = a[i];
    o[20] = VX_NS;
    for (i = 0; i < VX_NS; i++) {
        u8 *s = o + 24 + 40 * i; const u8 *nome; u32 b, id, cabe = vx_cabe(i); s[0] = i + 1; vx_cp(s + 4, &cabe, 4);
        if (vx_ficha(i, &b, &id, &nome)) { vx_cp(s + 8, &id, 4); s[12] = b; vx_txt(s, 16, nome, 23); } else s[2] = 1;
    }
    vx_resp(0x1003, 3, 24 + VX_NS * 40);
}
/* os efeitos que estao nestes lugares, por bloco */
static void vx_consulta(void) {
    u32 b = vx.cab[3] & 255, quer = vx.cab[3] >> 16, n = 0, qual = VX_NS, bb, id, k = 8; const u8 *nome; u8 *o = VXB + 12;
    for (u32 i = 0; i < VX_NS; i++) if (vx_ficha(i, &bb, &id, &nome) && bb == b) { if (n == quer) qual = i; n++; }
    if (qual < VX_NS) k = vx_detalhe(qual, o);
    o[0] = b; o[1] = qual < VX_NS; o[2] = quer; o[3] = quer >> 8; o[4] = n; o[5] = o[6] = o[7] = 0; vx_resp(0x1001, 3, k);
}
/* o cabecalho do container chegou inteiro: confere e abre o envio */
static u32 vx_abre(void) {
    u32 *c = vx.cab + 4, n = c[2], m = n - 64, s, i, slot = vx.cab[3] & 0xFFFF; const u8 *b = (const u8 *)c; const char *a = VX_ALVO;
    if (c[0] != 0x584656u || c[1] != 0x00400005u || n <= 64 || n & 3 || vx.total != n + 16 || vx.cab[2] >> 16 != n + 4 || b[35] || b[34] > 8) return 3;
    for (i = 0; i < 16; i++) if (b[16 + i] != (u8)*a) return 5; else if (*a) a++;
    if ((c[8] & 0xFFFF) != 1) return 5;
    if (!slot-- || slot >= VX_NS) return 1;
    vx.lugar = slot; if (!vx_onde(slot, b[34])) return 6;
    if (n > vx_cabe(slot)) return 2;
    /* a soma so do registro sai da soma do container: tira a parte do cabecalho */
    i = c[3]; c[3] = 0; s = ~vx_32(~0u, b, 64); c[3] = i; for (i = 0; i < m * 8; i++) s = s >> 1 ^ (0xEDB88320u & -(s & 1));
    vx.crc = c[3] ^ s; s = vx_pede(1, vx.crc, m, 0, 0); if (s) return s == 5 ? 8 : 7;
    vx.anda = ~0u; vx.aberto = 1; return 0;                                    /* a senha do envio fica em vx.b */
}
static void vx_fim(void) {
    u32 cmd = vx.cab[1] >> 16, p = vx.cab[1] & 255, tam = vx.cab[2] >> 16, r; vx.total = 0;
    if (vx.n < 12 || vx.soma != (vx.cab[0] >> 8 & 255) || (vx.cab[0] & 255) != 1 || vx.cab[0] >> 16 != vx.n - 4 || (vx.cab[2] & 0xFFFF) != cmd || tam != vx.n - 12) { vx_larga(); return; }
    vx.ack = 1;
    if (cmd == 0x1000 && !p && tam >= 4) {
        r = vx.n < 80 ? 3 : vx.erro;
        if (vx.aberto) { if (!r) r = ~vx.anda != vx.crc ? 4 : vx_pede(3, vx.crc, 0, vx.b, 0) ? 8 : 0; if (!r) r = vx_grava(vx.lugar, ((u8 *)vx.cab)[50]) ? 7 : 0; if (r) vx_larga(); vx.aberto = 0; }
        r |= (vx.cab[3] & 0xFFFF) << 16; vx_cp(VXB + 12, &r, 4); vx_resp(0x1000, 0, 4);
    } else if (cmd == 0x1003 && p == 3) vx_info(); else if (cmd == 0x1001 && p == 3 && tam == 4) vx_consulta();
}
static void vx_dado(u32 b) {
    u32 i = vx.n++, k; if (i >= 4) vx.soma = vx_crc8(vx.soma, b);
    if (i < 80) { ((u8 *)vx.cab)[i] = b; if (i == 79 && vx.cab[1] == 0x10000100u) vx.erro = vx_abre(); return; }
    if (!vx.aberto || vx.erro) return;
    i -= 80; u8 d = b; vx.anda = vx_32(vx.anda, &d, 1); VXB[VX_CAB + (i & (VX_PED - 1))] = b; i++; k = i & (VX_PED - 1);
    if (!k || vx.n == vx.total) { if (!k) k = VX_PED; if (vx_pede(2, vx.crc, i - k, vx.b, k)) vx.erro = 7; }
}
static void vx_quadro(void) {
    const u8 *q = VX_Q; u32 t = q[0] | q[1] << 7 | q[2] << 14, o = q[3] | q[4] << 7 | q[5] << 14, n = vx.q - 8u;
    if (vx.chkq != (vx.chk & 127) || vx.q < 9 || vx.meio || !t) return;      /* total 0 = confirmacao do outro lado */
    if (!o) { vx_larga(); vx.n = vx.soma = vx.erro = 0; vx.total = t; vx.seq = q[6]; }
    if (!vx.total || o != vx.n || t != vx.total || q[6] != vx.seq || n > t - o) { vx_larga(); vx.total = 0; return; }
    for (u32 i = 0; i < n; i++) vx_dado(q[8 + i]);
    if (vx.n == vx.total) vx_fim();
}
static void vx_byte(u32 b) {
    if (b > 127) { u32 d = vx.dentro; vx.dentro = 0; if (b == 0xF7 && d == 3 && !vx.txn) vx_quadro(); return; }
    if (vx.dentro == 1) { vx.dentro = 2; return; }              /* o 7F */
    if (vx.dentro == 2) { vx.dentro = 3; vx.chkq = b; vx.chk = 0; vx.q = 0; vx.meio = 0; return; }
    vx.chk = vx_crc8(vx.chk, b); if (vx.txn || vx.q >= 8 + 119) { vx.meio = 1; return; }      /* quadro grande demais, ou resposta ainda saindo */
    if (vx.q < 8) VX_Q[vx.q++] = b; else if (vx.meio) { VX_Q[vx.q++] = vx.meio << 4 | b; vx.meio = 0; } else vx.meio = 128 | b;
}
/* um quadro por vez, so com a fila de fabrica parada */
static void vx_envia(void) {
    u8 f[256]; u32 n = 11, c = 0, t = vx.txn, o = vx.tx, k = 0; const volatile u8 *w = (const volatile u8 *)VX_TRADUTOR;
    if ((!vx.ack && !t) || w[0x20A] || w[9]) return;
    if (vx.ack) t = o = 0; else { k = t - o; if (k > 119) k = 119; }
    f[0] = 0xF0; f[1] = 0x7F; f[3] = t & 127; f[4] = t >> 7 & 127; f[5] = 0; f[6] = o & 127; f[7] = o >> 7; f[8] = 0; f[9] = vx.seq; f[10] = vx.ack ? 0 : vx.idx;
    for (u32 i = 0; i < k; i++) { f[n++] = VXB[o + i] >> 4; f[n++] = VXB[o + i] & 15; }
    for (u32 i = 3; i < n; i++) c = vx_crc8(c, f[i]);
    f[2] = c & 127; f[n++] = 0xF7;
    if ((int)VX_TX(f, n) <= 0) { if (++vx.preso > 20000) vx.ack = vx.txn = vx.preso = 0; return; }
    vx.preso = 0; if (vx.ack) vx.ack = 0; else { vx.tx = o + k; vx.idx = (vx.idx + 1) & 127; if (vx.tx >= t) vx.txn = 0; }
}
/* no lugar da leitura de fabrica do USB */
__attribute__((used)) int vx_le(void *d, u32 n) {
    u32 m = *(volatile u16 *)(VX_CAIXA + 2); u8 *p = *(u8 *volatile *)(VX_CAIXA + 12);
    if (m && m <= 512 && p) for (u32 i = 0; i + 4 <= m; i += 4, p += 4) {
        u32 t = p[0] & 15; if (((t < 4 || t > 7) && t != 15) || p[1] >= 0xF8) continue;      /* relogio e outros avisos passam no meio do quadro */
        if (p[1] == 0xF0) vx.dentro = (t == 4 && p[2] == 0x7F);
        else if (!vx.dentro) continue;
        if (!vx.dentro) continue;
        u32 q = t == 5 || t == 15 ? 1 : t == 6 ? 2 : 3; p[0] = 0; for (u32 j = 1; j <= q; j++) if (p[j] != 0xF0) vx_byte(p[j]);
    }
    vx_envia(); return VX_LE(d, n);
}
