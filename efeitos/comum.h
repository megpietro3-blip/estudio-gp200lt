/* SPDX-License-Identifier: MIT - partes comuns dos motores de delay e de reverb do Estudio */
#ifndef COMUM_H
#define COMUM_H
#include "fx.h"
#ifndef NC
#define NC 16
#endif
/* Cada controle do motor vale a + b*knob[src]; src < 0: valor fixo a. O programa troca esta tabela para criar um efeito novo. */
typedef struct { float a, b; int src; } Ctl;
typedef struct { unsigned marca[4]; Ctl c[NC]; } Tab;
extern const Tab sx_native_tab __attribute__((visibility("hidden")));
static void le(float *v,const float *p){ for(unsigned i=0;i<NC;i++){ const Ctl *c=&sx_native_tab.c[i]; v[i]=c->src<0?c->a:c->a+c->b*p[c->src]; } }
static inline float um(float x){ return fx_clip(x,0.f,1.f); }
/* 2^x, erro < 0,02% */
static float exp2a(float x){ x=fx_clip(x,-40.f,20.f); int n=(int)x; if(x<(float)n) n--; float f=x-(float)n; union{unsigned u;float f;} k; k.u=(unsigned)(n+127)<<23; return k.f*(1.f+f*(.69314f+f*(.24022f+f*(.05570f+f*.00994f)))); }
/* coeficiente de um polo para f em Hz */
static inline float polo(float hz){ float w=hz*(6.2831853f/FX_RATE); return w/(1.f+w*.5f); }
/* seno aproximado, fase 0..1 */
static inline float seno(float f){ float x=f<.5f?f*4.f-1.f:3.f-f*4.f; return x*(1.5f-.5f*x*x); }
static inline float gira(float f){ return f>=1.f?f-1.f:f<0.f?f+1.f:f; }
#endif
