/* SPDX-License-Identifier: MIT - motor dos pedais de distorcao do Estudio: ate dois estagios de corte em 4x, pilha de tom e equalizacao. Mono, como os pedais.
   Controles (ordem de C.pedal em src/engine/efeito.js). Niveis: 1,0 = onde o diodo corta. */
#define NC 32
#include "comum.h"
#include "sobre.h"
enum { CORTE,PRE_F,PRE_Q,PRE_DB,GANHO1,FORMA1,VIES,MEIO_GRAVE,MEIO_AGUDO,GANHO2,FORMA2,AGUDO,TOM,TOM_GRAVE,TOM_AGUDO,BAIXO_F,BAIXO_DB,A_F,A_Q,A_DB,B_F,B_Q,B_DB,C_F,C_Q,C_DB,ALTO_F,ALTO_DB,LIMPO,NIVEL };
typedef struct { float a1,a2,a3,m0,m1,m2; unsigned usa; } Banda;
typedef struct { unsigned on; float v[NC], g1, lv, hp, h2, l2, dc, p1, p2, t1, t2, z[6][2]; Sobre s; } State;
FX_STATE(State);
FX_INIT { fx_zero(s,sizeof(*s)); (void)p; }
static float ganha(float d){ return d<=-60.f?0.f:exp2a(d*.16609640f); }
#ifdef __OPTIMIZE_SIZE__ /* versao pequena, para os lugares de 4 KB */
#define DENTRO __attribute__((noinline))
#else
#define DENTRO inline __attribute__((always_inline))
#endif
static DENTRO float forma(unsigned t,float x){ float a=__builtin_fabsf(x);
  if(t==1){ return a>1.5f?(x<0.f?-1.f:1.f):x*(1.f-x*x*.14814815f); }                       /* curva suave */
  if(t==2){ if(a<.75f) return x; if(a<1.25f){ float d=a-.75f; a-=d*d; } else a=1.f; return x<0.f?-a:a; } /* diodo de silicio: joelho curto */
  if(t==3){ if(x>=0.f) return a>1.5f?1.f:x*(1.f-x*x*.14814815f); return x/(1.f+a*.55f); }    /* germanio: um lado corta antes */
  if(t==4) return fx_clip(a*1.6f-.18f,0.f,1.f);                                              /* dobra a onda: oitava acima */
  return fx_clip(x,-8.f,8.f); }
/* tipo 0 sino, 1 prateleira grave, 2 prateleira aguda */
static __attribute__((noinline)) void banda(Banda *b,unsigned t,float hz,float q,float d){ b->usa=__builtin_fabsf(d)>.05f; if(!b->usa) return; float A=exp2a(d*.083048202f), f=fx_clip(hz,20.f,15000.f)*(3.14159265f/FX_RATE), g=f*(15.f-f*f)/(15.f-6.f*f*f), k;
  if(t==0){ k=1.f/(q*A); b->m0=1.f; b->m1=k*(A*A-1.f); b->m2=0.f; } else { float r=exp2a((t==1?-d:d)*.041524101f); g*=r; k=1.41421356f; if(t==1){ b->m0=1.f; b->m1=k*(A-1.f); b->m2=A*A-1.f; } else { b->m0=A*A; b->m1=k*(1.f-A)*A; b->m2=1.f-A*A; } }
  b->a1=1.f/(1.f+g*(g+k)); b->a2=g*b->a1; b->a3=g*b->a2; }
static inline float passa(const Banda *b,float *w,float x){ float v3=x-w[1], v1=b->a1*w[0]+b->a2*v3, v2=w[1]+b->a2*w[0]+b->a3*v3; w[0]=2.f*v1-w[0]; w[1]=2.f*v2-w[1]; return b->m0*x+b->m1*v1+b->m2*v2; }
#define VOLTA(T1,T2) for(unsigned j=0;j<4;j++){ float e=o[j], y=forma(T1,e+vi)-d1; if(T2){ h+=cm*(y-h); y-=h; l+=ca*(y-l); y=forma(T2,l*g2); } o[j]=y+r*e; }
static DENTRO void corta(State *s,float *o,unsigned f1,unsigned f2,float vi,float d1,float cm,float ca,float g2,float r){ float h=s->h2, l=s->l2;
#ifndef __OPTIMIZE_SIZE__
  if(f1==1&&f2==1) VOLTA(1,1) else if(f1==1&&f2==2) VOLTA(1,2) else if(f1==3&&f2==2) VOLTA(3,2) else
#endif
  VOLTA(f1,f2) s->h2=h; s->l2=l; }
FX_AUDIO {
  if(FX_BYPASS){ if(s->on) fx_zero(s,sizeof(*s)); return; } if(!frames) return;
  float alvo[NC], *v=s->v; le(alvo,p); for(unsigned i=0;i<NC;i++) v[i]=s->on?v[i]+.2f*(alvo[i]-v[i]):alvo[i];
  float g1=ganha(v[GANHO1]), g2=ganha(v[GANHO2]), lv=ganha(v[NIVEL]), dv=1.f/(float)frames; if(!s->on){ s->g1=g1; s->lv=0.f; s->on=1; }
  float dg=(g1-s->g1)*dv, dl=(lv-s->lv)*dv, ch=polo(v[CORTE]), cm=polo(v[MEIO_GRAVE])*.25f, ca=polo(v[MEIO_AGUDO]*.25f), cl=polo(v[AGUDO]), vi=v[VIES], lp=v[LIMPO], tl=polo(v[TOM_GRAVE]), th=polo(v[TOM_AGUDO]), tm=um(v[TOM]);
  unsigned f1=(unsigned)(v[FORMA1]+.5f), f2=(unsigned)(v[FORMA2]+.5f), tom=v[TOM_GRAVE]>=1.f; float d1=forma(f1,vi);
  Banda B[6]; banda(B,0,v[PRE_F],v[PRE_Q],v[PRE_DB]); banda(B+1,1,v[BAIXO_F],1.f,v[BAIXO_DB]); for(unsigned i=0;i<3;i++) banda(B+2+i,0,v[A_F+3*i],v[A_Q+3*i],v[A_DB+3*i]); banda(B+5,2,v[ALTO_F],1.f,v[ALTO_DB]);
  for(unsigned i=0;i<frames;i++){ float x=.5f*(lr[2*i]+lr[2*i+1]), o[4]; s->hp+=ch*(x-s->hp)+1e-20f; x-=s->hp; if(B[0].usa) x=passa(B,s->z[0],x);
    s->g1+=dg; x*=s->g1; float r=lp>0.f?1.f/(s->g1+1e-6f):0.f; r*=lp; sobe(&s->s,x,o);
    corta(s,o,f1,f2,vi,d1,cm,ca,g2,r);
    float y=desce(&s->s,o); s->dc+=.0012f*(y-s->dc); y-=s->dc; s->p1+=cl*(y-s->p1); s->p2+=cl*(s->p1-s->p2); y=s->p2;
    if(tom){ s->t1+=tl*(y-s->t1); s->t2+=th*(y-s->t2); y=(1.f-tm)*s->t1+tm*(y-s->t2); }
    for(unsigned j=1;j<6;j++) if(B[j].usa) y=passa(B+j,s->z[j],y);
    s->lv+=dl; y=fx_clip(y*s->lv,-3.f,3.f); if(!(__builtin_fabsf(y)<=3.f)){ fx_zero(s,sizeof(*s)); y=0.f; for(;i<frames;i++) lr[2*i]=lr[2*i+1]=0.f; return; } lr[2*i]=lr[2*i+1]=y; }
}
