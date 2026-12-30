/* protecao.h - protecao contra sobrecarga e carga real do processador na GP-200 comum (2.18). Codigo nosso (GPL-3.0).
   A mesma logica da GP-200LT 2.3 (pausa pedais em vez de travar), escrita em C:
   - pr_proc entra no lugar do salto para o processador de cada bloco (trampolim 0x42F8): mede quanto o bloco gastou e pula o bloco pausado.
   - pr_fin entra no fim da interrupcao de audio (0x2A30, que leva ao medidor da Valeton): se passar de 95 % por 3 blocos seguidos, pausa pedais.
   - mensagem 0x1003 versao 3: o programa le a carga, o pico, os pedais pausados e o custo de cada bloco.
   Os enderecos da comum sao os da LT com o estado da pedaleira 0x1CC bytes antes (0x2025F370 em vez de 0x2025F53C).
   A familia de cada bloco NAO segue essa regra: na comum ela fica em 0x8021D7DC (visto no emulador, 2.13 e 2.18, 3 cadeias);
   0x8021B7DC fica sempre em zero, e com ele todo bloco parecia PRE (classe 2) e a ordem de sacrificio nao valia. */
#define PR_TICK (*(volatile u32 *)0xE000E018u)        /* SysTick: 24 bits, conta os ciclos para baixo */
#define PR_BLOCO ((u32 (*)(u32, void *))0x8015565Du)   /* o processador de um bloco (r0 = bloco 0..10, r1 = contexto) */
#define PR_MEDIDOR ((void (*)(u32))0x80016079u)        /* o medidor de carga da Valeton, chamado no fim da interrupcao */
#define PR_PRESET (*(volatile const u8 *)0x2025F37Cu)  /* numero do preset aberto (visto no emulador: 200 -> 201) */
#define PR_MODELOS ((volatile const u8 *)0x2025FBABu) /* efeito carregado em cada bloco (estado + 0x83B, 11 bytes) */
#define PR_MAPA ((volatile const u32 *)0x8021D7DCu)   /* familia de cada bloco (u32 por bloco; 0x8021B7DC estava errado) */
#define PR_ORCAMENTO 870748u                           /* ciclos em 64 amostras a 600 MHz e 44,1 kHz */
#define PR_LIMITE 827210u                              /* 95 % */
#define PR_ALVO 783673u                                /* 90 %: ao cortar, corta o bastante para ficar abaixo disto de uma vez */
#define PR_FOLGA 740136u                               /* 85 %: um pedal pausado so volta sozinho se cabe abaixo disto */
#define PR_CALMO 690u                                  /* ~1 s de blocos de 64 amostras com folga antes de devolver um pedal */
/* campos novos so no fim: os testes leem pausa..mudou pelos deslocamentos */
__attribute__((used)) struct { u32 pausa, seguidos, espera, assina, ligado, ultimo, pico, custo[11], mudou, calmo; u8 ordem[11], n; } pr_est;   /* os testes leem pelo simbolo */
#define pr pr_est
/* ordem de sacrificio por familia: PRE WAH DST AMP NR CAB EQ MOD DLY RVB VOL NAM (1 sai primeiro; o VOL nunca) */
static const u8 pr_classe[12] = { 2, 2, 2, 3, 2, 5, 2, 1, 1, 1, 9, 4 };

__attribute__((used)) u32 pr_proc(u32 b, void *ctx) {
    if (b > 10) return PR_BLOCO(b, ctx);
    u32 m = 1u << b;
    if (((const volatile u8 *)ctx)[0x10]) pr.ligado |= m; else pr.ligado &= ~m;
    if (pr.pausa & m) return 0;                        /* pausado: o som passa sem mudar */
    u32 t0 = PR_TICK, r = PR_BLOCO(b, ctx), g = (t0 - PR_TICK) & 0xFFFFFFu, v = pr.custo[b];
    v -= v >> 7; pr.custo[b] = g > v ? g : v;          /* pico com queda lenta */
    return r;
}
/* Pelo trampolim 0x42F8 passam o A/B (so o bloco 5, na interrupcao) e a montagem do preset (blocos 0 a 10, so quando a pedaleira aplica uma mudanca).
   O bloco 0 por ali quer dizer que o preset ou um efeito mudou: os pausados ganham uma nova chance. */
__attribute__((used)) u32 pr_proc_t(u32 b, void *ctx) {
    if (b == 0) pr.mudou = 1;
    return pr_proc(b, ctx);
}
/* Corta de uma vez o que falta para voltar a 90 %: antes saia um pedal a cada 6 blocos de audio (3 acima + 3 de espera),
   e com 25 % de sobra eram 14 blocos estourados (uns 20 ms de falhas) a cada troca ou footswitch; com 60 %, 39 blocos.
   Primeiro os blocos desligados (de graca), depois, por classe, os mais caros. Custo desconhecido (0): um so, como antes. */
static void pr_corta(u32 ciclos) {
    int falta = (int)(ciclos - PR_ALVO);
    u32 livres = 0x3FFu & ~(pr.ligado | pr.pausa);
    for (u32 b = 0; b < 10; b++) if (livres & 1u << b) falta -= (int)pr.custo[b];
    pr.pausa |= livres;
    for (u32 c = 1; c < 6 && falta > 0; c++) {
        for (;;) {
            int melhor = -1; u32 caro = 0;
            for (u32 b = 0; b < 10; b++) {
                if (pr.pausa & 1u << b) continue;
                u32 f = PR_MAPA[b]; if (f > 11 || pr_classe[f] != c) continue;
                if (pr.custo[b] >= caro) { caro = pr.custo[b]; melhor = (int)b; }
            }
            if (melhor < 0) break;
            pr.pausa |= 1u << melhor; if (pr.n < 11) pr.ordem[pr.n++] = (u8)melhor;   /* so os ligados entram na ordem de volta */
            if (!caro) return;
            falta -= (int)caro;
            if (falta <= 0) return;
        }
    }
}
__attribute__((used)) void pr_fin(u32 ciclos) {
    pr.ultimo = ciclos; if (ciclos > pr.pico) pr.pico = ciclos;
    u32 a = pr.ligado;                                 /* trocar de preset, de efeito ou ligar/desligar um pedal da nova chance aos pausados */
    for (u32 i = 0; i < 11; i++) a = PR_MODELOS[i] + (a >> 27 | a << 5);
    a = PR_PRESET + (a >> 27 | a << 5);
    if (a != pr.assina || pr.mudou) { pr.assina = a; pr.mudou = pr.pausa = pr.seguidos = pr.espera = pr.calmo = pr.n = 0; for (u32 i = 0; i < 11; i++) pr.custo[i] = 0; }
    else if (pr.espera) pr.espera--;
    else if (ciclos <= PR_LIMITE) {
        pr.seguidos = 0;                               /* um pico curto nao deixa o delay ou o reverb pausado para sempre: */
        if (!pr.n || ciclos > PR_FOLGA) pr.calmo = 0;  /* depois de ~1 s com folga, o ultimo pausado volta se o custo medido dele cabe */
        else if (++pr.calmo >= PR_CALMO) {
            u32 b = pr.ordem[pr.n - 1]; pr.calmo = 0;
            if (ciclos + pr.custo[b] <= PR_FOLGA) { pr.n--; pr.pausa &= ~(1u << b); pr.espera = 3; }
        }
    }
    else if (++pr.seguidos >= 3) { pr_corta(ciclos); pr.seguidos = 0; pr.espera = 3; }
    PR_MEDIDOR(ciclos);
}
/* resposta da versao 3: [0x1003, 64, versao 3, resultado 0, limite do alinhamento 0, 11 blocos, pausados, ultimo, pico, orcamento, custo x11] */
static u32 pr_resp[17];
static int pr_usb(const u8 *p, u32 resta, u32 cmd) {
    if (resta < 8 || (p[2] | p[3] << 8) != 4 || p[4] != 3) return 0;
    if (cmd != 0x11) return 1;
    pr_resp[0] = 0x1003u | 64u << 16; pr_resp[1] = 0x0B000003u; pr_resp[2] = pr.pausa; pr_resp[3] = pr.ultimo; pr_resp[4] = pr.pico; pr.pico = 0; pr_resp[5] = PR_ORCAMENTO;
    for (u32 i = 0; i < 11; i++) pr_resp[6 + i] = pr.custo[i];
    MANDA(pr_resp, 68, 0x12); return 1;
}
