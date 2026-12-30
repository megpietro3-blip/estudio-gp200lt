/* painel.c - ajustes nossos da GP-200LT: cor do LED de cada footswitch. Codigo nosso (MIT).
   Guardados num registro proprio da memoria de ajustes, lido e gravado junto com o registro 0 (os ajustes de fabrica), na mesma tarefa. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#define ST 0x2025F53Cu
#define REG 0x10Au                       /* a fabrica usa 0 (ajustes), 1 (ordem) e 2 a 257 (presets); o limite e 299 */
#define MAGIA 0x314C4E50u                /* PNL1 */
#define APAGADO 0u                       /* 1 a 7 = cor (bit 0, 1 e 2 sao as tres luzes do LED) */
#define FABRICA 8u                       /* a cor que a pedaleira escolheria */
typedef struct { u8 nivel, aceso; u16 vezes, ritmo, conta; } Led;
#define LEDS ((volatile Led *)0x20266A2Cu)
#define PINOS ((void (*)(u32, u32))0xAD19u)
#define LE ((u32 (*)(u32, void *, u32))0x80023051u)
#define GRAVA ((u32 (*)(u32, const void *, u32))0x80188901u)
#define TRAVA ((u32 (*)(void))0x6CDu)
#define SOLTA ((void (*)(u32))0x6D5u)
#define MANDA ((void (*)(const void *, u32, u32))0x16021u)
extern void USB0(const u8 *, u32, u32);  /* quem cuidava da mensagem 0x1003 antes (efeitos proprios) */

#define AF_MEDIDA 0x803FAF74u            /* resultado do afinador: nota, sustenido e desvio */
#define AF_FONTE 0x802A99A4u             /* 45 pontos, da propria pedaleira */
#define AF_Y 40
#define AF_ALT 130
#include "../afinador.h"

typedef struct { u32 magia; u8 cor[4], livre[4]; u32 soma; } Ajuste;
static Ajuste aj; static u8 sujo; static Led pedido[8]; static u32 resp[5];

#define PC_LIGADO (aj.livre[0] == 1)
#define PC_CRIA 0x8001EC78u
#define PC_MUDA 0x8001EF84u
#define PC_NOME 0x800275F8u
#define PC_TELA 0x58
#define PC_CENAS 0x8017EDA4u
#define PC_F80 0x802C3BD0u
#define PC_F60 0x80291170u
#define PC_F54 0x80289198u
#define PC_F30 0x80274684u
#include "../palco.h"

#define MD_R5 0x20262474
#define MD_ROTINA 0x110C8
#include "../medidor.h"

/* Tempo global (2.18): com a chave ligada (livre[1] = 1), o BPM que voce deu no tap, no knob ou pelo app vale em todos os presets.
   Ao trocar de preset (ST+0x0C muda), o BPM gravado no preset entra e logo e trocado pelo ultimo, pela mesma rotina que o app usa
   (o delay e o resto que segue o tempo acompanham). Fica de olho por 4 passadas, caso o preset chegue aos pedacos. */
#define TG_LIGADO (aj.livre[1] == 1)
#define TG_BPM (*(volatile u16 *)(ST + 0x26Cu))
#define TG_PRESET (*(volatile u16 *)(ST + 0x0Cu))
#define TG_POE ((void (*)(u32, u32))0x9E81u)
static u16 tg_bpm, tg_pc; static u8 tg_conta;      /* tg_pc = preset + 1 (0 = ainda nao viu nenhum) */
static void tg_vigia(void) {
    u32 pc = TG_PRESET + 1u, b = TG_BPM;
    if (pc != tg_pc) { tg_pc = pc; tg_conta = 4; }
    if (tg_conta) { tg_conta--; if (TG_LIGADO && tg_bpm && b != tg_bpm) TG_POE(tg_bpm, 0); return; }
    tg_bpm = b;
}
/* no lugar do endereco que a rotina de carregar preset (0xA2C0) segue: marca que um preset entrou, mesmo que seja o mesmo de antes */
__attribute__((used)) u32 pn_carrega(u32 a, u32 b, u32 c, u32 d) { tg_pc = 0; return ((u32 (*)(u32, u32, u32, u32))0x8018AF41u)(a, b, c, d); }

#include "cenas.h"
/* 2.18: os comandos de efeito proprio pelo USB nao rodam junto com o som; compilados para ocupar menos, sobra lugar para o tempo global */
#pragma clang attribute push (__attribute__((minsize)), apply_to = function)
#include "vfx_lt.h"
#pragma clang attribute pop

static u32 soma(const Ajuste *a) { const u8 *p = (const u8 *)a; u32 h = 0x811C9DC5u; for (u32 i = 0; i < 12; i++) h = (h ^ p[i]) * 0x1000193u; return h; }
/* LED 10 + n = chave n + 1: a rotina de fabrica acende o 10 + n pela funcao guardada em 2 x n, que e o toque da chave n + 1. Os 14 a 17 sao da GP-200 de 8 chaves. */
static void acende(u32 i, u32 nivel, u32 vezes, u32 ritmo) {
    volatile Led *l = LEDS + i;
    if (i - 10 < 8) { u32 c = aj.cor[i < 14 ? i - 10 : 3]; if (c == APAGADO) nivel = vezes = ritmo = 0; else if (c < FABRICA && nivel) nivel = c; }
    l->nivel = nivel; l->vezes = vezes; l->ritmo = ritmo; l->aceso = 0; l->conta = 0; PINOS(i, nivel);
}
/* no lugar da rotina de fabrica que acende um LED */
__attribute__((used)) void pn_led(u32 i, u32 nivel, u32 vezes, u32 ritmo) {
    if (i >= 19) return; if (i - 10 < 8) { Led *p = pedido + i - 10; p->nivel = nivel; p->vezes = vezes; p->ritmo = ritmo; }
    acende(i, nivel, vezes, ritmo);
}
/* As funcoes das chaves do modo de cenas ficam no fim do registro de ajustes. O firmware base so as buscava depois, na tela principal: ate la a chave
   usava a tabela de fabrica (o afinador nao abria) e um salvamento nesse meio tempo gravava a de fabrica por cima. Aqui entram junto com os ajustes, ao ligar. */
#define PE_ONDE 0x24Cu
#define PE_MARCA 0x32304653u
#define PE_TAB ((volatile u8 *)0x80188820u)
#define PE_SERVICO (*(volatile u32 *)0x80188F80u)     /* 1 = ja carregou */
static void pe_abre(void) {
    u8 *t = (u8 *)0x80188D00u;           /* a area que o proprio firmware base usa para este registro */
    if (LE(0, t, PE_ONDE + 24) != PE_ONDE + 24 || *(u32 *)(t + PE_ONDE) != PE_MARCA) return;
    for (u32 i = 0; i < 20; i++) { u32 f = t[PE_ONDE + 4 + i]; if (f <= 26 || f - 27 < 9 || f - 47 < 4) PE_TAB[i] = f; }
    PE_SERVICO = 1;
}
__attribute__((used)) u32 pn_le(u32 id, void *b, u32 n) {
    u32 r = LE(id, b, n); if (id) return r;
    if (n == PE_ONDE && r == n) pe_abre();
    Ajuste t; if (LE(REG, &t, sizeof t) == sizeof t && t.magia == MAGIA && t.soma == soma(&t)) { for (u32 i = 0; i < 4; i++) if (t.cor[i] > FABRICA) return r; aj = t; }
    return r;
}
__attribute__((used)) u32 pn_grava(u32 id, const void *b, u32 n) {
    if (!id && sujo) { sujo = 0; aj.magia = MAGIA; aj.soma = soma(&aj); if (GRAVA(REG, &aj, sizeof aj) != sizeof aj) { sujo = 1; } }
    return GRAVA(id, b, n);
}
/* mensagem 0x1003 versao 5: [5, operacao, numero, 0, cor x4, livre x4, 0 x4]; 0 = ler, 1 = trocar as cores, 2 = ligar (1) ou desligar (0) a tela de palco, no 13o byte; 3 = pico do som desde a ultima pergunta (entrada, saida E, saida D, em float, nos 12 ultimos bytes); 4 = ligar (1) ou desligar (0) o tempo global, no 13o byte (2.18, volta no 10o). A resposta traz o que ficou e, no 4o byte, o estado */
__attribute__((used)) void pn_usb(const u8 *p, u32 resta, u32 cmd) {
    u32 n = p[2] | p[3] << 8, st = 0; if (n == 4 && resta >= 8 && p[4] == 2) { cn_usb(p, cmd); return; } if (n < 1 || resta < 5 || p[4] != 5) { USB0(p, resta, cmd); return; }
    if (n != 16 || n + 4 > resta || cmd != 0x11) return;
    if (p[5] == 1) {
        for (u32 i = 0; i < 4; i++) if (p[8 + i] > FABRICA) st = 5;
        if (!st) { u32 k = TRAVA(); for (u32 i = 0; i < 4; i++) aj.cor[i] = p[8 + i]; for (u32 i = 0; i < 8; i++) acende(i + 10, pedido[i].nivel, pedido[i].vezes, pedido[i].ritmo); sujo = 1; *(volatile u8 *)(ST + 0xB00) = 1; SOLTA(k); }
    } else if (p[5] == 2 || p[5] == 4) { if (p[16] > 1) st = 5; else { aj.livre[p[5] >> 2] = p[16]; sujo = 1; *(volatile u8 *)(ST + 0xB00) = 1; } } else if (p[5] && p[5] != 3) st = 5;
    u8 *o = (u8 *)resp; o[0] = 3; o[1] = 0x10; o[2] = 16; o[3] = 0; o[4] = 5; o[5] = p[5]; o[6] = p[6]; o[7] = st; for (u32 i = 0; i < 4; i++) { o[8 + i] = aj.cor[i]; o[12 + i] = 0; } o[13] = TG_LIGADO; resp[4] = PC_LIGADO; if (p[5] == 3) md_responde(resp + 2);
    MANDA(resp, 20, 0x12);
}
