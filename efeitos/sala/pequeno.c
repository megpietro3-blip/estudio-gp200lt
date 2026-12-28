/* SPDX-License-Identifier: MIT - o mesmo reverb de effect.c, com o mesmo som, escrito para ocupar pouco: vai nos lugares pequenos da GP-200
   0 duracao s, 1 mix, 2 atraso inicial ms, 3 tamanho, 4 corte grave Hz, 5 corte agudo Hz, 6 balanco Hz, 7 balanco (amostras),
   8 semitons, 9 quanto transposto, 10 difusao, 11 abaixa enquanto toca, 12 entrada lenta, 13 sujeira, 14 cortado, 15 abertura */
#include "comum.h"
#define N 8192u
#define NP 16384u
typedef struct { unsigned w, wp, age; float lfo, ph, env, len, hp[2], ent, cor, g[8], z[8], ult[2]; float dec, tam; unsigned ia[4]; float ap[4][900]; } State;
FX_STATE(State);
static const unsigned short L8[8]={1433,1601,1867,2053,2251,2399,2617,2843}, LA[4]={241,367,523,887};
static void zera(State *s){ fx_zero(s,sizeof(*s)); }
FX_INIT { zera(s); (void)p; }
static float le1(const State *s,const float *r,unsigned mask,unsigned w,float d){ unsigned k=(unsigned)d; if(k+1>=s->age) return 0.f; float f=d-(float)k, a=r[(w-k)&mask], b=r[(w-k-1)&mask]; return a+f*(b-a); }
FX_AUDIO {
  if(FX_BYPASS){ if(s->age) zera(s); return; }
  float *h=owner_history(), *pre=h+9*N, *som=h+8*N, v[NC]; le(v,p);
  float dec=fx_clip(v[0],.1f,30.f), tam=fx_clip(v[3],.25f,2.6f);
  if(dec!=s->dec||tam!=s->tam){ s->dec=dec; s->tam=tam; for(unsigned k=0;k<8;k++) s->g[k]=exp2a(-9.9658f*(float)L8[k]*tam/(dec*FX_RATE)); }
  float m=um(v[1]), seco=m<.5f?1.f:2.f-2.f*m, molh=(m<.5f?2.f*m:1.f), pd=1.f+fx_clip(v[2],0.f,360.f)*(FX_RATE*.001f), hp=polo(fx_clip(v[4],15.f,2000.f)), lp=polo(fx_clip(v[5],400.f,14000.f));
  float taxa=fx_clip(v[6],0.f,8.f)/FX_RATE, prof=fx_clip(v[7],0.f,60.f), sh=um(v[9]), dif=um(v[10])*.7f, duck=um(v[11]), ent=um(v[12]), suj=um(v[13]), cor=um(v[14]), lar=um(v[15]);
  const float W=2400.f; float passo=sh>0.f?(1.f-exp2a(fx_clip(v[8],-24.f,24.f)*(1.f/12.f)))/W:0.f, ga=s->g[4], entra=.9f*(1.f-ga)+.10f, volta=sh*3.f, ea=ent>0.f?exp2a(-7.f-8.f*ent):1.f;
  for(unsigned i=0;i<frames;i++){
    float xl=lr[2*i], xr=lr[2*i+1], nivel=__builtin_fabsf(xl)+__builtin_fabsf(xr); s->env+=(nivel-s->env)*(nivel>s->env?.01f:.00008f);
    if(ent>0.f){ float al=um((s->env-.004f)*200.f); s->ent+=(al-s->ent)*(al>s->ent?ea:.0005f); } else s->ent=1.f;
    s->w=(s->w+1)&(N-1); s->wp=(s->wp+1)&(NP-1); if(s->age<NP) s->age++;
    pre[2*s->wp]=xl*s->ent; pre[2*s->wp+1]=xr*s->ent; unsigned k=(unsigned)pd; float e[2]={0.f,0.f}; if(k<s->age){ e[0]=pre[2*((s->wp-k)&(NP-1))]; e[1]=pre[2*((s->wp-k)&(NP-1))+1]; }
    if(sh>0.f){ s->ph=gira(s->ph+passo); float g=fx_tri(s->ph), q=gira(s->ph+.5f), a=g*le1(s,som,N-1,s->w,2.f+s->ph*W)+(1.f-g)*le1(s,som,N-1,s->w,2.f+q*W); a=volta*a; a/=1.f+__builtin_fabsf(a); e[0]+=a; e[1]+=a; }
    for(unsigned c=0;c<4;c++){ float *b=&s->ap[c][s->ia[c]], y=*b, x=e[c&1], z=x+dif*y; *b=z; e[c&1]=y-dif*z; if(++s->ia[c]>=LA[c]) s->ia[c]=0; }
    for(unsigned c=0;c<2;c++){ s->hp[c]+=hp*(e[c]-s->hp[c]); e[c]=(e[c]-s->hp[c])*entra; if(suj>0.f) e[c]/=1.f+__builtin_fabsf(e[c])*suj*4.f; }
    float x[8], f=s->lfo; s->lfo=gira(f+taxa);
    for(unsigned c=0;c<8;c++){ float d=(float)L8[c]*tam; if(prof>0.f){ d+=(seno(f)+1.f)*.5f*prof; f=gira(f+.137f); } float y=le1(s,h+c*N,N-1,s->w,d); s->z[c]+=lp*(y-s->z[c]); x[c]=s->z[c]*s->g[c]; }
    float yl=x[0]-x[2]+x[4]-x[6], yr=x[1]-x[3]+x[5]-x[7]; som[s->w]=(yl+yr)*(1.f-ga);
    for(unsigned st=4;st;st>>=1) for(unsigned c=0;c<8;c++) if(!(c&st)){ float a=x[c], b=x[c+st]; x[c]=a+b; x[c+st]=a-b; }
    for(unsigned c=0;c<8;c++) h[c*N+s->w]=fx_clip(x[c]*.35355339f+(c&1?e[1]:e[0]),-8.f,8.f);
    if(cor>0.f){ float al=s->env>.03f?1.f:0.f; s->cor+=(al-s->cor)*(al>s->cor?.02f:.0012f); } else s->cor=0.f;
    float mei=.5f*(yl+yr), g=molh*(1.f-duck*um(s->env*5.f))*(1.f-cor*(1.f-s->cor)); lr[2*i]=xl*seco+g*(mei+lar*(yl-mei)); lr[2*i+1]=xr*seco+g*(mei+lar*(yr-mei));
  }
}
