/* medidor.h - pico do som na entrada e na saida. Codigo nosso (MIT), igual nas duas pedaleiras.
   Pega carona na rotina de fabrica que recebe o som antes da cadeia (etapa 0) e depois do volume (etapa 1), sem mexer no som.
   So mede por 1 segundo depois de cada pergunta do programa: fora disso sao poucas instrucoes por bloco. */
static volatile struct { u32 vivo, pico[3]; } md;                  /* entrada, saida esquerda, saida direita: bits do maior |amostra|, 1.0 = limite */
__attribute__((used)) static void md_mede(const u32 *b, u32 n, u32 etapa) {
    if (!md.vivo) return;
    md.vivo--; u32 e = 0, d = 0; for (; n; n--, b += 2) { u32 x = b[0] << 1, y = b[1] << 1; if (x > e) e = x; if (y > d) d = y; }
    e >>= 1; d >>= 1;
    if (!etapa) { if (d > e) e = d; if (e > md.pico[0]) md.pico[0] = e; } else { if (e > md.pico[1]) md.pico[1] = e; if (d > md.pico[2]) md.pico[2] = d; }
}
/* entra no lugar das quatro primeiras instrucoes da rotina (MD_ROTINA), que sao refeitas aqui ; MD_R5 = o valor que a segunda delas carrega */
#define MD_TXT_(x) #x
#define MD_TXT(x) MD_TXT_(x)
__attribute__((naked, used)) void pn_nivel(void) {
    __asm__ volatile("push {r0-r3, r12, lr}\n mov r1, r2\n mov r2, r3\n bl md_mede\n pop {r0-r3, r12, lr}\n"
                     "push.w {r4-r10, lr}\n ldr r5, =" MD_TXT(MD_R5) "\n mov r8, r0\n lsls r7, r2, #3\n ldr r12, =" MD_TXT(MD_ROTINA) " + 11\n bx r12\n .ltorg");
}
static void md_responde(u32 *r) { u32 k = TRAVA(); for (u32 i = 0; i < 3; i++) { r[i] = md.pico[i]; md.pico[i] = 0; } md.vivo = 1400; SOLTA(k); }
