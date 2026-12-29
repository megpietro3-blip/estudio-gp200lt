/* SPDX-License-Identifier: MIT - oitavador do Estudio. Modo 0 (acordes): banco de filtros complexos numa taxa 8 vezes menor; em cada faixa a fase e dividida por 2 e por 4,
   entao cada nota do acorde desce sozinha. Modo 1 (uma nota): divisor analogico, a onda troca de sinal a cada volta. Modo 2: acordes com distorcao no conjunto. */
#include "comum.h"
#include "sobre.h"
enum { DIRETO,OIT1,OIT2,ALCANCE,MODO,DRIVE,BRILHO,NIVEL };
#define NB 33
typedef struct { float c,d,g,f, ar,ai,br,bi, s1,s2,u1,u2; } Faixa;
typedef struct { unsigned on, n, ff, arm; float v[NC], z[8][2], ac1,ac2, p1,p2,q1,q2, w[4][2], l1,l2, pk, m1,m2, k1,k2, dc, t1; Sobre s; Faixa b[NB]; } State;
FX_STATE(State);
#define FD (FX_RATE*.125f)
static float raiz(float x){
#if defined(__arm__)
  __asm__("vsqrt.f32 %0,%0":"+t"(x)); return x;
#else
  return __builtin_sqrtf(x);
#endif
}
static __attribute__((noinline)) void arma(State *s){ fx_zero(s,sizeof(*s)); float f=58.f; for(unsigned k=0;k<NB;k++){ float passo=18.f+f*.055f, w=f*(6.2831853f/FD), r=1.f-6.2831853f*passo*.8f/FD, w2=w*w; /* w < 2 */
    float c=1.f-w2*(.5f-w2*(1.f/24.f-w2*(1.f/720.f-w2*(1.f/40320.f-w2*(1.f/3628800.f))))), d=w*(1.f-w2*(1.f/6.f-w2*(1.f/120.f-w2*(1.f/5040.f-w2*(1.f/362880.f))))); Faixa *b=s->b+k; b->c=r*c; b->d=r*d; b->g=(1.f-r)*(1.f-r); b->f=f; b->s1=b->s2=1.f; f+=passo; } }
FX_INIT { arma(s); s->on=0; (void)p; }
static float ganha(float d){ return d*d; } /* knob 0..1 com a curva de um potenciometro */
/* passa-baixa de 2a ordem */
static inline float pb(float x,float *w,float a1,float a2,float a3){ float v3=x-w[1], v1=a1*w[0]+a2*v3, v2=w[1]+a2*w[0]+a3*v3; w[0]=2.f*v1-w[0]; w[1]=2.f*v2-w[1]; return v2; }
typedef struct { float a1,a2,a3; } Pb;
static __attribute__((noinline)) void fpb(Pb *b,float hz,float q){ float f=hz*(3.14159265f/FX_RATE), g=f*(15.f-f*f)/(15.f-6.f*f*f); b->a1=1.f/(1.f+g*(g+1.f/q)); b->a2=g*b->a1; b->a3=g*b->a2; }
/* uma volta do banco, com a entrada ja filtrada */
static __attribute__((noinline)) void banco(State *s,float x,float lim,unsigned dois){ float o1=0.f,o2=0.f; x+=1e-15f; for(Faixa *b=s->b;b<s->b+NB;b++){ float e=um((lim-b->f)*(1.f/(lim*.25f))+.5f); if(e<=0.f){ b->ar=b->ai=b->br=b->bi=0.f; continue; } /* acima do alcance: nem calcula */
    float r=b->c*b->ar-b->d*b->ai+x*b->g, i=b->c*b->ai+b->d*b->ar; b->ar=r; b->ai=i; float R=b->c*b->br-b->d*b->bi+r, I=b->c*b->bi+b->d*b->br+i; b->br=R; b->bi=I;
    float m=raiz(R*R+I*I)+1e-20f; /* metade da fase; o sinal troca quando a fase da a volta */
    if(R<0.f&&(I<0.f)!=(b->u1<0.f)) b->s1=-b->s1; b->u1=I; float t=m-R, h=m+R, re=b->s1*raiz(.5f*m*(h>0.f?h:0.f)), im; o1+=re*e; if(!dois) continue; im=raiz(.5f*m*(t>0.f?t:0.f)); if(I<0.f) im=-im; im*=b->s1;
    if(re<0.f&&(im<0.f)!=(b->u2<0.f)) b->s2=-b->s2; b->u2=im; float q=m+re, re2=b->s2*raiz(.5f*m*(q>0.f?q:0.f));
    o2+=re2*e; }
  s->p1=s->q1; s->p2=s->q2; s->q1=o1; s->q2=o2; }
FX_AUDIO {
  if(FX_BYPASS){ if(s->on){ arma(s); } return; } if(!frames) return;
  float alvo[NC], a0[4], da[4], *v=s->v; le(alvo,p); for(unsigned i=0;i<4;i++) a0[i]=s->on?(i<3?ganha(v[i]):ganha(v[NIVEL])):0.f; for(unsigned i=0;i<NC;i++) v[i]=s->on?v[i]+.2f*(alvo[i]-v[i]):alvo[i]; for(unsigned i=0;i<4;i++) da[i]=((i<3?ganha(v[i]):ganha(v[NIVEL]))-a0[i])/(float)frames; s->on=1;
  unsigned modo=(unsigned)(v[MODO]+.5f); Pb f[4], w[2], t; static const float Q[4]={.50980f,.60134f,.89998f,2.56292f}; float lim=fx_clip(v[ALCANCE],80.f,1500.f);
  if(modo!=1) for(unsigned i=0;i<4;i++) fpb(f+i,1650.f,Q[i]); else { fpb(f,fx_clip(lim*.6f,120.f,700.f),.6f); fpb(f+1,fx_clip(lim*.6f,120.f,700.f),.9f); } fpb(w,1300.f,.5412f); fpb(w+1,1300.f,1.3066f); fpb(&t,modo==1?fx_clip(v[BRILHO],80.f,900.f):fx_clip(v[BRILHO],80.f,4000.f),.7071f); float dr=ganha(um(v[DRIVE])), gd=1.f+dr*70.f, vd=.62f/(1.f+2.2f*um(v[DRIVE]));
  for(unsigned i=0;i<frames;i++){ float l=lr[2*i], r=lr[2*i+1], x=.5f*(l+r), o1, o2; for(unsigned j=0;j<4;j++) a0[j]+=da[j];
    if(modo!=1){ float y=x; for(unsigned j=0;j<4;j++) y=pb(y,s->z[j],f[j].a1,f[j].a2,f[j].a3); if(!s->n) banco(s,y,lim,a0[2]>1e-5f||da[2]!=0.f); float k=(float)s->n*.125f; s->n=(s->n+1u)&7u;
      o1=s->p1+(s->q1-s->p1)*k; o2=s->p2+(s->q2-s->p2)*k; }
    else { float y=pb(pb(x,s->z[0],f[0].a1,f[0].a2,f[0].a3),s->z[1],f[1].a1,f[1].a2,f[1].a3), a=__builtin_fabsf(y); s->pk=a>s->pk?a:s->pk*.99985f; /* so conta uma volta quando a onda desceu bastante desde a ultima */
      if(y<-.35f*s->pk) s->arm=1; if(s->arm&&y>=0.f){ s->arm=0; s->ff=(s->ff+1u)&3u; } float h=s->pk>.0004f?1.f:s->pk*2500.f; o1=(s->ff&1u?-y:y)*h*1.4f; o2=(s->ff&2u?-1.f:1.f)*a*h*1.4f; }
    o1=o1*a0[1]+o2*a0[2]; if(modo!=1) o1=pb(pb(o1,s->w[0],w[0].a1,w[0].a2,w[0].a3),s->w[1],w[1].a1,w[1].a2,w[1].a3)*1.26f; o1=pb(o1,s->w[2],t.a1,t.a2,t.a3);
    if(modo==2){ float q[4], y=(x*a0[0]+o1)*gd; sobe(&s->s,y,q); for(unsigned j=0;j<4;j++){ float e=q[j]+.12f; q[j]=e>1.5f?1.f:e<-1.5f?-1.f:e*(1.f-e*e*.14814815f); } y=desce(&s->s,q); s->dc+=.0012f*(y-s->dc); s->t1+=.42f*(y-s->dc-s->t1); l=r=s->t1*vd; } else { l=l*a0[0]+o1; r=r*a0[0]+o1; }
    l=fx_clip(l*a0[3],-3.f,3.f); r=fx_clip(r*a0[3],-3.f,3.f); if(!(__builtin_fabsf(l)+__builtin_fabsf(r)<=6.f)){ arma(s); for(;i<frames;i++) lr[2*i]=lr[2*i+1]=0.f; return; } lr[2*i]=l; lr[2*i+1]=r; }
}
