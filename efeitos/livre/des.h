/* SPDX-License-Identifier: MIT */
#ifndef DES_H
#define DES_H
#define NN 14
#define NMAP 9
enum { GANHO=1, FILTRO, DIST, COMP, GATE, ECO, FASE, TOM, OITAVA, ANEL, REDUZ, MISTURA, SALA, LFO, ENV };
typedef struct { unsigned char op, de, para, mod; unsigned short h, bits; float md, p[5]; } No;          /* h: inicio na memoria longa, em blocos de 1024 float */
typedef struct { unsigned char no, p, k, x; float a, b; } Liga;                                            /* p 0..4 parametro, 5 quanto da modulacao; vale a+b*knob */
typedef struct { unsigned marca[4]; No n[NN]; Liga l[NMAP]; } Des;
extern const Des sx_native_des __attribute__((visibility("hidden")));
#endif
