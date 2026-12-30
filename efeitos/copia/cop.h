/* SPDX-License-Identifier: MIT */
#ifndef COP_H
#define COP_H
#define NP 12                    /* secoes do filtro de entrada */
#define NQ 28                    /* secoes do filtro de saida */
#define NT 241                   /* pontos da curva, de -1 a 1 em v/(1+|v|) */
typedef struct { float a1, a2, b0, b1; } Sec;
typedef struct { unsigned marca[4]; Ctl c[6]; float d0, e0; Sec p[NP], q[NQ]; float cur[NT]; } Cop;
extern const Cop sx_native_cop __attribute__((visibility("hidden")));
#endif
