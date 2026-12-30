/* SPDX-License-Identifier: MIT - motor de copia do Estudio: toca o que foi medido num pedal ou plugin (src/engine/copia.js).
   Filtro de entrada -> curva de distorcao em 4x -> filtro de saida. Os filtros sao secoes em paralelo com polos fixos (Bank, 2007): so os numeros da tabela mudam. */
#define NC 6
#include "comum.h"
#include "sobre.h"
#include "cop.h"
enum { DRIVE, GRAVE, AGUDO, NIVEL, MISTURA, LIVRE };
typedef struct { unsigned on; float v[NC], g, lv, dc, gr, ag, zp[NP][2], zq[NQ][2]; Sobre s; } State;
FX_STATE(State);
FX_INIT { fx_zero(s,sizeof(*s)); (void)p; }
static float ganha(float d){ return d<=-60.f?0.f:exp2a(d*.16609640f); }
static __attribute__((noinline)) void passa(const Sec *c,float (*z)[2],unsigned k,float d,const float *x,float *y,unsigned n){
  for(unsigned i=0;i<n;i++) y[i]=d*x[i];
  for(;k;k--,c++,z++){ float a=z[0][0], b=z[0][1], a1=c->a1, a2=c->a2, b0=c->b0, b1=c->b1; for(unsigned i=0;i<n;i++){ float w=x[i]+1e-20f-a1*a-a2*b; y[i]+=b0*w+b1*a; b=a; a=w; } z[0][0]=a; z[0][1]=b; } }
static inline float curva(const float *t,float v){ float u=(v/(1.f+__builtin_fabsf(v))+1.f)*(.5f*(NT-1)); u=fx_clip(u,0.f,(float)(NT-1)-.001f); unsigned i=(unsigned)u; float f=u-(float)i; return t[i]+f*(t[i+1]-t[i]); }
FX_AUDIO {
  if(FX_BYPASS){ if(s->on) fx_zero(s,sizeof(*s)); return; } if(!frames||frames>64) return;
  const Cop *C=&sx_native_cop; float *v=s->v, x[64], y[64], o[4]; for(unsigned i=0;i<NC;i++){ const Ctl *c=&C->c[i]; float t=c->src<0?c->a:c->a+c->b*p[c->src]; v[i]=s->on?v[i]+.2f*(t-v[i]):t; }
  float g=ganha(v[DRIVE]), lv=ganha(v[NIVEL]), dv=1.f/(float)frames, kg=ganha(v[GRAVE])-1.f, ka=ganha(v[AGUDO])-1.f, pg=polo(180.f), pa=polo(2500.f), mx=um(v[MISTURA]); if(!s->on){ s->g=g; s->lv=0.f; s->on=1; }
  float dg=(g-s->g)*dv, dl=(lv-s->lv)*dv;
  for(unsigned i=0;i<frames;i++) x[i]=.5f*(lr[2*i]+lr[2*i+1]);
  passa(C->p,s->zp,NP,C->d0,x,y,frames);
  for(unsigned i=0;i<frames;i++){ s->g+=dg; sobe(&s->s,y[i]*s->g,o); for(unsigned j=0;j<4;j++) o[j]=curva(C->cur,o[j]); float q=desce(&s->s,o); s->dc+=.0008f*(q-s->dc); x[i]=q-s->dc; }
  passa(C->q,s->zq,NQ,C->e0,x,y,frames);
  for(unsigned i=0;i<frames;i++){ float q=y[i]; s->gr+=pg*(q-s->gr); s->ag+=pa*(q-s->ag); q+=kg*s->gr+ka*(q-s->ag); s->lv+=dl; q=fx_clip(q*s->lv,-3.f,3.f);
    if(!(__builtin_fabsf(q)<=3.f)){ fx_zero(s,sizeof(*s)); for(;i<frames;i++) lr[2*i]=lr[2*i+1]=0.f; return; }
    for(unsigned c=0;c<2;c++) lr[2*i+c]+=mx*(q-lr[2*i+c]); }
}
