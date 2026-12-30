/* painel.c - o programa le e troca a cor do LED de cada footswitch da GP-200 comum. Codigo nosso (GPL-3.0, como a base).
   As cores, o registro 0x106 e a tela da pedaleira sao do Custom do Goaltoday: aqui so entra a conversa com o programa. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#define ST 0x2025F370u
#define PAG (*(volatile u32 *)0x8022EFA8u)            /* pagina inicial aberta, ou 0 */
#define COR ((volatile u8 *)0x8022EFB4u)              /* 8 cores: 0 = de fabrica, 1 = apagado, 2 a 8 = vermelho, verde, amarelo, azul, magenta, ciano, branco */
#define PREVIA ((volatile u8 *)0x8022EFBCu)
#define GRAVA ((u32 (*)(u32, const void *, u32))0x80022E85u)
#define SOMA ((u32 (*)(const void *))0x8022F05Du)
#define TRAVA ((u32 (*)(void))TRAVA_)
#define SOLTA ((void (*)(u32))SOLTA_)
#define MANDA ((void (*)(const void *, u32, u32))MANDA_)
#define AF_MEDIDA 0x803DA6A0u
#define AF_FONTE 0x8028BB68u
#define AF_Y 32
#define AF_ALT 121
#include "../afinador.h"
/* a tela de palco fica num registro nosso; o reserva de cores do Goaltoday (0x106) continua como ele fez */
#define LE ((u32 (*)(u32, void *, u32))0x80022C6Du)
#define REG 0x10Au
typedef struct { u32 magia; u8 livre[8]; u32 soma; } Ajuste; static Ajuste aj; static u8 sujo, sujo2; static u32 resp[5];
#define PC_LIGADO (aj.livre[0] == 1)
#define PC_CRIA 0x8001E958u
#define PC_MUDA 0x8001EC0Cu
#define PC_NOME 0x80026C58u
#define PC_TELA 0x5C
#define PC_CENAS 0x8007619Cu
#define PC_F80 0x802A5D94u
#define PC_F60 0x80273334u
#define PC_F54 0x8026B35Cu
#define PC_F30 0x80256848u
#include "../palco.h"

#define MD_R5 0x20261EA8
#define MD_ROTINA 0x113D0
#include "../medidor.h"
static u32 soma(const Ajuste *a) { const u8 *p = (const u8 *)a; u32 h = 0x811C9DC5u; for (u32 i = 0; i < 12; i++) h = (h ^ p[i]) * 0x1000193u; return h; }
__attribute__((used)) u32 pn_le(u32 id, void *b, u32 n) {
    u32 r = LE(id, b, n); if (id) return r;
    Ajuste t; if (LE(REG, &t, sizeof t) == sizeof t && t.magia == 0x324C4E50u && t.soma == soma(&t)) aj = t;
    return r;
}
__attribute__((used)) u32 pn_grava(u32 id, const void *b, u32 n) {
    if (!id && sujo) { u32 r[4]; sujo = 0; r[0] = 0x31434C46u; for (u32 i = 0; i < 8; i++) ((u8 *)r)[4 + i] = COR[i]; r[3] = SOMA(r); if (GRAVA(0x106, r, 16) != 16) sujo = 1; }
    if (!id && sujo2) { sujo2 = 0; aj.magia = 0x324C4E50u; aj.soma = soma(&aj); if (GRAVA(REG, &aj, sizeof aj) != sizeof aj) sujo2 = 1; }
    return GRAVA(id, b, n);
}
/* mensagem 0x1003 versao 5: [5, operacao, numero, 0, cor x8, 0 x4]; 0 = ler, 1 = trocar as cores, 2 = ligar (1) ou desligar (0) a tela de palco, no 13o byte; 3 = pico do som desde a ultima pergunta (entrada, saida E, saida D, em float, nos 12 ultimos bytes) */
#include "vfx_gp.h"
#include "protecao.h"

__attribute__((used)) void pn_usb(const u8 *p, u32 resta, u32 cmd) {
    if (pr_usb(p, resta, cmd)) return;
    u32 st = 0; if (resta < 20 || (p[2] | p[3] << 8) != 16 || p[4] != 5 || cmd != 0x11) return;
    if (p[5] == 1) {
        for (u32 i = 0; i < 8; i++) if (p[8 + i] > 8) st = 5;
        if (!st) { u32 k = TRAVA(), g = PAG; for (u32 i = 0; i < 8; i++) COR[i] = PREVIA[i] = p[8 + i]; if (g) *(volatile u8 *)(g + 0x17) = 1; sujo = 1; *(volatile u8 *)(ST + 0xB00) = 1; SOLTA(k); }
    } else if (p[5] == 2) { if (p[16] > 1) st = 5; else { aj.livre[0] = p[16]; sujo2 = 1; *(volatile u8 *)(ST + 0xB00) = 1; } } else if (p[5] && p[5] != 3) st = 5;
    u8 *o = (u8 *)resp; o[0] = 3; o[1] = 0x10; o[2] = 16; o[3] = 0; o[4] = 5; o[5] = p[5]; o[6] = p[6]; o[7] = st; for (u32 i = 0; i < 8; i++) o[8 + i] = COR[i]; resp[4] = PC_LIGADO; if (p[5] == 3) md_responde(resp + 2);
    MANDA(resp, 20, 0x12);
}
