/* fx.c - efeitos proprios na GP-200LT. Codigo nosso (MIT). Aceita pacotes .fxlab do FX Lab Open SDK 1.0 (formato FXL1).
   O efeito de fabrica continua na memoria: o nosso fica num trecho livre da flash e entra no lugar dele so na RAM, ao ligar. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#define V32(a) (*(volatile u32 *)(a))
#define P32(a) ((u32 *)(a))

/* trecho da flash depois da biblioteca de fabrica (que termina em 0x6E28F0), ate 0x700000 */
#define NS 9u                    /* 8 efeitos + 1 espaco para trocar sem perder o antigo */
#define TAM 0x3000u
#define FL(s) (0x006E3000u + (s) * TAM)
#define XIP(s) (0x606E3000u + (s) * TAM)
#define RAM(s) (0x8159D000u + (s) * TAM)
#define CAB 64u
#define MAXP (TAM - CAB + 16u)   /* maior pacote .fxlab */
#define META 1024u
#define LINK 0x37200u
#define ESTADO 0x20212400u
#define HISTO 0x815BA000u
#define MAGIA 0x374C5846u        /* FXL7 */

/* enderecos do firmware */
#define LIBP 0x2025E3A8u
#define LIB 0x813BA000u
#define MAPA 0x8021B7DCu         /* familia de cada bloco */
#define ST 0x2025F53Cu
#define MODTAB 0x2026337Cu
#define PLANO 0x8021B76Cu        /* plano de memoria guardado: 0 = refazer */
#define DEVP 0x20264A10u
typedef u32 (*F1)(u32); typedef u32 (*F0)(void); typedef u32 (*FE)(u32, u32); typedef u32 (*FW)(u32, u32, const void *, u32); typedef u32 (*FR)(u32, u32, void *, u32);
typedef void (*FT)(const void *, u32, u32); typedef void (*FU)(const u8 *, u32, u32);
#define APAGA ((FE)0x800152C9u)
#define GRAVA ((FW)0x800152BFu)
#define LE ((FR)0x800152B5u)
#define TRAVA ((F0)0x6CDu)
#define SOLTA ((F1)0x6D5u)
#define MANDA ((FT)0x16021u)
#define REG0 ((u32 (*)(u32, u32))0x80190719u)
#define SEGUE ((F0)0x80165001u)
#define USB0 ((FU)0x80174D75u)

typedef struct { u32 magia, chave, vez, tam, estado, hist, crc, hcrc, livre[8]; } Cab;
typedef struct { const u32 *rel; u32 nrel, n, soma, init, audio, id, cod, est, estn, his, hisn; } Reg;

static Reg reg[NS]; static u32 ativo[NS], orig[NS], quantos, vez;              /* ativo = chave + 1 */
static struct { u32 passo, tam, crc, tem, senha, s; } env;                      /* envio: 0 nada, 1 recebendo, 2 conferido */
static u32 resp[(20 + META) / 4];
static const u32 rel[4] = { 0x8024u, ESTADO, 0x80000028u, HISTO };              /* palavras do adaptador: estado em +36, historico em +40 */

static void copia(u32 *d, const u32 *s, u32 n) { for (; n; n -= 4) *d++ = *s++; }
static u32 crc32(const u8 *p, u32 n) { u32 c = ~0u; while (n--) { c ^= *p++; for (u32 k = 8; k; k--) c = c >> 1 ^ (0xEDB88320u & -(c & 1)); } return ~c; }
static u32 fnv(const u8 *p, u32 n) { u32 h = 0x811C9DC5u; while (n--) h = (h ^ *p++) * 0x1000193u; return h; }

/* tabela da familia: [quantos, ponteiro, ponteiro...]; 0 se o lugar nao serve. Fora: AMP, NR, CAB, VOL e os SnapTones do DST */
static u32 *lugar(u32 k) {
    u32 f = k >> 8, i = k & 255, *t;
    if (k > 0xFFFF || !(0x3C7u >> f & 1) || f > 9 || (f == 2 && i > 37) || V32(LIBP) != LIB) return 0;
    t = P32(V32(LIB + 0x18 + 4 * f)); return i < t[0] ? t + 1 + i : 0;
}
static u32 texto(const u8 *m, u32 o) { if (o < 76 || o >= META - 4) return 0; for (u32 i = 0; i < 32 && o + i < META - 4; i++) if (!m[o + i]) return i > 0; return 0; }
/* m = metadados, seguidos do codigo */
static u32 modulo(const u32 *m, u32 tam, u32 est, u32 his) {
    u32 n = tam - META; const u32 *c = m + META / 4;
    if (tam < META + 44 || tam > TAM - CAB || tam & 3 || est < 32 || est > 49152 || his > 0x200000 || his & 31) return 0;
    if (m[0] || m[1] != tam || m[2] != META || m[3] != n || m[4] != 52 || m[9] != 0xFFAA55AAu || m[17] > 15 || m[18] != 76) return 0;
    for (u32 j = 7; j < 9; j++) if (!(m[j] & 1) || m[j] - LINK >= n) return 0;
    if (c[9] != ESTADO || (his && c[10] != HISTO) || !texto((const u8 *)m, m[14])) return 0;
    for (u32 j = 0; j < m[17]; j++) if (!texto((const u8 *)m, m[19 + 6 * j])) return 0;
    return 1;
}
static u32 bom(const Cab *h) {
    return h->magia == MAGIA && h->hcrc == crc32((const u8 *)h, 28) && h->tam <= TAM - CAB && h->crc == crc32((const u8 *)(h + 1), h->tam) && modulo((const u32 *)(h + 1), h->tam, h->estado, h->hist);
}
static u32 acha(u32 k) { u32 s = 0; while (s < NS && ativo[s] != k + 1) s++; return s; }
/* o efeito do espaco s (ja na RAM) passa a valer no lugar k */
static void poe(u32 s) {
    const Cab *h = (const Cab *)RAM(s); u32 k = h->chave, *t = lugar(k), a = acha(k), *m = P32(RAM(s) + CAB), p; Reg *r = &reg[s];
    r->rel = rel; r->nrel = h->hist ? 2 : 1; r->n = m[3]; r->soma = fnv((const u8 *)m + META, m[3]); r->init = m[7]; r->audio = m[8]; r->id = m[13];
    r->cod = LINK; r->est = ESTADO; r->estn = h->estado; r->his = h->hist ? HISTO : 0; r->hisn = h->hist;
    p = TRAVA(); if (a < NS) { orig[s] = orig[a]; ativo[a] = 0; } else { orig[s] = *t; quantos++; }
    *t = (u32)m; ativo[s] = k + 1; *(volatile u8 *)PLANO = 0; SOLTA(p);
}
static void tira(u32 s) { u32 p = TRAVA(); *lugar(ativo[s] - 1) = orig[s]; ativo[s] = 0; quantos--; *(volatile u8 *)PLANO = 0; SOLTA(p); }

/* ao ligar, depois que o firmware conferiu a biblioteca de fabrica */
__attribute__((used)) u32 fx_boot(void) {
    for (u32 s = 0; s < NS; s++) { ativo[s] = 0; } quantos = vez = env.passo = 0;
    for (u32 s = 0; s < NS; s++) {
        const Cab *x = (const Cab *)XIP(s); Cab *h = (Cab *)RAM(s); u32 a;
        if (x->magia != MAGIA || x->tam > TAM - CAB) continue;
        copia((u32 *)h, (const u32 *)x, CAB + ((x->tam + 3) & ~3u));
        if (!bom(h) || !lugar(h->chave)) continue;
        a = acha(h->chave); if (h->vez > vez) vez = h->vez;
        if (a < NS ? h->vez > ((const Cab *)RAM(a))->vez : quantos < NS - 1) poe(s);
    }
    return SEGUE();
}
__attribute__((used)) u32 fx_reg(u32 f, u32 i) { if (quantos && f < 10) { u32 s = acha(f << 8 | i); if (i < 256 && s < NS) return (u32)&reg[s]; } return REG0(f, i); }

/* algum bloco do preset aberto usa este lugar? */
static u32 usado(u32 k) {
    u32 *t = lugar(k);
    for (u32 p = 0; p < 11; p++) if (V32(MODTAB + 4 * p) == *t || (V32(MAPA + 4 * p) == k >> 8 && (*(volatile u8 *)(ST + 0x81D + p) == (k & 255) || *(volatile u8 *)(ST + 0x83B + p) == (k & 255)))) return 1;
    return 0;
}
static u32 salva(u32 k) {
    u32 s = env.s, *t = lugar(k), dev = V32(DEVP), n, b[16]; Cab *h = (Cab *)RAM(s); u32 *m = (u32 *)(h + 1);
    if (!t) return 5; if (usado(k)) return 4; if (acha(k) == NS && quantos >= NS - 1) return 10; if (!dev) return 8;
    n = env.tam - 16; m[5] = m[13] = *P32(*t + V32(*t + 16));                   /* mesmo numero do efeito de fabrica: presets e programas nao mudam */
    u32 est = h->livre[6];                                                      /* cabecalho do pacote, logo antes dos metadados */
    u32 his = h->livre[7] == 0x10024u ? m[META / 4 - 1] : 0;
    h->magia = MAGIA; h->chave = k; h->vez = ++vez; h->tam = n; h->estado = est; h->hist = his; h->crc = crc32((const u8 *)m, n); h->hcrc = crc32((const u8 *)h, 28);
    for (u32 j = 0; j < 8; j++) h->livre[j] = ~0u;
    env.passo = 0; if (!bom(h)) return 5;
    n = (n + CAB + 255) & ~255u;
    for (u32 o = 0; o < TAM; o += 0x1000) if (APAGA(dev, FL(s) + o)) return 9;
    if (GRAVA(dev, FL(s) + 256, (u8 *)h + 256, n - 256) || GRAVA(dev, FL(s), h, 256)) return 9;   /* o cabecalho vai por ultimo */
    for (u32 o = 0; o < n; o += 64) { if (LE(dev, FL(s) + o, b, 64)) return 9; for (u32 j = 0; j < 16; j++) if (b[j] != P32(h)[o / 4 + j]) { APAGA(dev, FL(s)); return 9; } }
    poe(s); return 0;
}
/* volta o efeito de fabrica. Copias antigas somem antes da que vale */
static u32 apaga(u32 k) {
    u32 a, dev = V32(DEVP); if (!lugar(k) || (a = acha(k)) == NS) return 5; if (usado(k)) return 4; if (!dev) return 8;
    for (u32 q = 0; q < 2; q++) for (u32 s = 0; s < NS; s++) { u32 c[2]; if ((s == a) != q) continue; if (LE(dev, FL(s), c, 8)) return 9; if (c[0] == MAGIA && c[1] == k && APAGA(dev, FL(s))) return 9; }
    env.passo = 0; tira(a); return 0;
}
/* mensagem 0x1003 versao 4: [4, operacao, numero, 0, r, a, b, dados...] ; resposta igual, com o estado no 4o byte */
__attribute__((used)) void fx_usb(const u8 *p, u32 resta, u32 cmd) {
    u32 n = p[2] | p[3] << 8, r, a, b, st = 0, mais = 0, q[3]; u8 *o = (u8 *)resp;
    if (p[4] != 4 || n < 16) { USB0(p, resta, cmd); return; }
    if (n + 4 > resta || cmd != 0x11) return;
    for (u32 j = 0; j < 12; j++) ((u8 *)q)[j] = p[8 + j]; r = q[0]; a = q[1]; b = q[2];
    p += 20; n -= 16;
    switch (p[-15]) {
    case 9: r = 27; a = 0x3130544Cu; b = NS - 1; break;
    case 0: r = 0; a = MAXP; b = quantos; break;
    case 8: if (a >= NS) { st = 5; break; } r = ativo[a]; b = 0; if (r) { const Cab *h = (const Cab *)RAM(a); b = h->tam; copia(resp + 5, (const u32 *)(h + 1), META); mais = META; } break;
    case 1: { u32 s = 0; while (s < NS && ativo[s]) s++; if (a < 16 + META + 44 || a > MAXP || a & 3 || s == NS) { st = 5; break; }
        env.passo = 1; env.tam = a; env.crc = r; env.tem = 0; env.s = s; b = ++env.senha; break; }
    case 2: if (env.passo != 1 || b != env.senha) { st = 2; break; } if (r != env.crc || a != env.tem || !n || n > 1024 || n > env.tam - a) { st = 5; break; }
        { u8 *d = (u8 *)RAM(env.s) + CAB - 16 + a; for (u32 j = 0; j < n; j++) d[j] = p[j]; } a = env.tem += n; break;
    case 3: if (env.passo != 1 || b != env.senha) { st = 2; break; }
        { const u32 *d = P32(RAM(env.s) + CAB - 16); if (env.tem != env.tam || r != env.crc || crc32((const u8 *)d, env.tam) != r || d[0] != 0x314C5846u || d[1] != env.tam || (d[3] != 36 && d[3] != 0x10024u)
            || !modulo(d + 4, env.tam - 16, d[2], d[3] == 36 ? 0 : d[3 + META / 4]) || (d[3] != 36 && !d[3 + META / 4])) { st = 5; break; } }
        env.passo = 2; a = env.tam; break;
    case 5: env.passo = 0; break;
    case 6: if (env.passo != 2 || r != env.crc) st = 2; else st = salva(a); break;
    case 7: st = apaga(a); break;
    default: st = 5;
    }
    o[0] = 3; o[1] = 0x10; o[2] = (16 + mais) & 255; o[3] = (16 + mais) >> 8; o[4] = 4; o[5] = p[-15]; o[6] = p[-14]; o[7] = st; resp[2] = r; resp[3] = a; resp[4] = b;
    MANDA(resp, 20 + mais, 0x12);
}
