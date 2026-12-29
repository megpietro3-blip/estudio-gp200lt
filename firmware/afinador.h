/* afinador.h - ponteiro grande e quanto falta em cents, por cima das barras de fabrica. Codigo nosso (MIT), igual nas duas pedaleiras: a biblioteca de telas esta nos mesmos enderecos.
   A medida ja vem pronta da pedaleira em meio cent (positivo = agudo). Aqui so se desenha, e so quando algo muda: nada disto roda junto com o som. */
typedef int s32; typedef struct { short x0, y0, x1, y1; } Ret;
#define G_COR ((void (*)(u32))0x8000692Du)
#define G_FUNDO ((void (*)(u32))0x80006917u)
#define G_FONTE ((void (*)(u32))0x80006967u)
#define G_CHEIO ((void (*)(s32, s32, s32, s32))0x80004A7Du)
#define G_REDONDO ((void (*)(s32, s32, s32, s32, s32))0x80004AD5u)
#define G_TEXTO ((void (*)(const char *, const Ret *, u32, u32))0x80003F81u)
#define W_FILHA ((u32 (*)(s32, s32, s32, s32, u32, u32, void *, s32))0x8000C423u)
#define W_PADRAO ((void (*)(void *))0x8000C5A5u)
#define W_REDESENHA ((void (*)(u32))0x8000CE95u)
#define PRETO 0xFF000000u
#define VERDE 0xFF2BD46Bu
#define AMARELO 0xFFFFC23Cu
#define VERMELHO 0xFFFF5A4Bu
#define CINZA 0xFF3A4148u
#define CLARO 0xFFC9D1D8u
/* AF_Y e AF_ALT: onde comeca e quanto mede a nossa janela em cada pedaleira. Tem de tapar as barras e o triangulo de fabrica sem encostar na letra da nota logo abaixo. */
#define Y(y) ((y) - (130 - AF_ALT))
#define PX 4                             /* pontos do visor por cent; a escala vai de -50 a +50 */
static struct { u32 janela, dono; s32 pos, alvo, cents; u8 tem, certo; } af;

static s32 inteiro(u32 f) { s32 e = (s32)(f >> 23 & 255) - 127; if (e < 0) return 0; if (e > 14) e = 14; s32 v = (s32)((f & 0x7FFFFF) | 0x800000) >> (23 - e); return f >> 31 ? -v : v; }
static s32 mod(s32 v) { return v < 0 ? -v : v; }
static void desenha(void) {
    G_COR(PRETO); G_CHEIO(0, 0, 479, AF_ALT - 1);
    s32 x = 240 + (af.pos >> 4), m = mod(af.cents); u32 cor = af.certo ? VERDE : m <= 15 ? AMARELO : VERMELHO;
    G_COR(CINZA); G_REDONDO(36, Y(86), 444, Y(98), 6);
    if (af.tem) { G_COR(cor); if (x > 240) G_CHEIO(240, Y(86), x, Y(98)); else G_CHEIO(x, Y(86), 240, Y(98)); }
    for (s32 c = -50; c <= 50; c += 10) { s32 p = 240 + c * PX, a = c % 50 ? 10 : 16; G_COR(c ? CINZA : VERDE); G_CHEIO(p - 1, Y(104), p + 1, Y(104) + a); }
    G_COR(af.tem && af.certo ? VERDE : CLARO); G_CHEIO(240 - 2 * PX - 3, Y(62), 240 - 2 * PX - 1, Y(122)); G_CHEIO(240 + 2 * PX + 1, Y(62), 240 + 2 * PX + 3, Y(122));
    if (!af.tem) return;
    G_COR(cor); G_REDONDO(x - 6, Y(56), x + 6, Y(128), 6);
    char t[12]; u32 n = 0; Ret r = {90, 0, 389, Y(51)}; G_FUNDO(PRETO); G_FONTE(AF_FONTE);
    if (af.certo) { t[0] = 'I'; t[1] = 'N'; t[2] = ' '; t[3] = 'T'; t[4] = 'U'; t[5] = 'N'; t[6] = 'E'; n = 7; }
    else { t[n++] = af.cents < 0 ? '-' : '+'; if (m > 9) t[n++] = '0' + m / 10; t[n++] = '0' + m % 10; t[n++] = ' '; t[n++] = 'c'; t[n++] = 'e'; t[n++] = 'n'; t[n++] = 't'; t[n++] = 's'; }
    t[n] = 0; G_TEXTO(t, &r, 0x0E, 0x7FFF);
}
static void janela(void *msg) {
    u32 id = *(u32 *)msg; if (id == 15) { desenha(); return; }
    if (id == 11) af.janela = 0;         /* a tela do afinador fechou e levou a nossa junto */
    W_PADRAO(msg);
}
/* no lugar da rotina de fabrica que acende as barras; falta = 0 quando ha nota */
__attribute__((used)) void pn_afina(u32 tela, u32 falta) {
    if (!af.janela || af.dono != tela) { af.tem = 0; af.dono = tela; af.janela = W_FILHA(0, AF_Y, 480, AF_ALT, tela, 2, (void *)((u32)janela | 1), 0); if (!af.janela) return; }
    s32 x = af.pos; u32 tem = !falta, certo = af.certo; s32 c = af.cents;
    if (tem) {
        s32 u = inteiro(*(volatile u32 *)(AF_MEDIDA + 4)); u = u > 100 ? 100 : u < -100 ? -100 : u; af.alvo = u * PX * 8;   /* 1/16 de ponto */
        if (!af.tem || mod(af.alvo - x) > 24 * 16) x = af.alvo; else { s32 d = af.alvo - x; x += mod(d) < 16 ? d : d * 3 / 8; }
        s32 m = mod(u); certo = m <= (certo && af.tem ? 6 : 4);  /* entra com 2 cents, sai com mais de 3: nao pisca na borda */
        c = (u + (u < 0 ? -1 : 1)) / 2;
    }
    if (tem == af.tem && (!tem || (x >> 4 == af.pos >> 4 && certo == af.certo && c == af.cents))) { af.pos = x; return; }
    af.pos = x; af.tem = tem; af.certo = certo; af.cents = c; W_REDESENHA(af.janela);
}
