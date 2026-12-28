/* SPDX-License-Identifier: MIT - motor de reverb do Estudio GP-200 (8 linhas realimentadas)
   0 duracao s, 1 mix, 2 atraso inicial ms, 3 tamanho, 4 corte grave Hz, 5 corte agudo Hz, 6 balanco Hz, 7 balanco (amostras),
   8 semitons, 9 quanto transposto, 10 difusao, 11 abaixa enquanto toca, 12 entrada lenta, 13 sujeira, 14 cortado, 15 abertura */
#include "comum.h"
#define N 8192u
#define NP 16384u
typedef struct { unsigned w, wp, age; float lfo, ph, env, len, hp[2], ent, cor, g[8], z[8], ult[2]; float dec, tam; unsigned ia[4]; float ap[4][900], x[8][64], fase[64]; } State;
FX_STATE(State);
static const unsigned short L8[8]={1433,1601,1867,2053,2251,2399,2617,2843}, LA[4]={241,367,523,887};
static void zera(State *s){ fx_zero(s,sizeof(*s)); }
FX_INIT { zera(s); (void)p; }
/* Cada linha comeca num ponto diferente do anel: assim as nove nao disputam a mesma parte do cache da pedaleira. O som e o mesmo. */
#define VAO 224u
#define T(c,k) s->x[c][k]
static float le1(const float *r,unsigned age,unsigned w,float d){ unsigned k=(unsigned)d; if(k+1>=age) return 0.f; float f=d-(float)k, a=r[(w-k)&(N-1)], b=r[(w-k-1)&(N-1)]; return a+f*(b-a); }
/* Uma linha inteira por vez: a menor delas (358 amostras) e bem maior que um bloco, entao tudo o que se le aqui ja estava escrito. */
static void linha(State *s,const float *r,unsigned c,unsigned frames,unsigned w,unsigned age,float d,float prof,float lp){
  float z=s->z[c], g=s->g[c], *x=s->x[c]; unsigned i=0;
  if(prof>0.f){ float *fa=s->fase; for(;i<frames;i++){ float f=fa[i], y=le1(r,age+i,w+i,d+(seno(f)+1.f)*.5f*prof); fa[i]=gira(f+.137f); z+=lp*(y-z); x[i]=z*g; } }
  else{ unsigned k=(unsigned)d, q=w-k; float f=d-(float)k; for(;i<frames&&k+1>=age+i;i++){ z+=lp*(0.f-z); x[i]=z*g; }
    if(i<frames){ float b=r[(q+i-1)&(N-1)]; for(;i<frames;i++){ float a=r[(q+i)&(N-1)]; float y=a+f*(b-a); b=a; z+=lp*(y-z); x[i]=z*g; } } }
  s->z[c]=z; }
static inline float limita(float x){
#ifdef __arm__
  float a=8.f,b=-8.f; __asm__("vminnm.f32 %0,%0,%1\n vmaxnm.f32 %0,%0,%2":"+t"(x):"t"(a),"t"(b)); return x;
#else
  return fx_clip(x,-8.f,8.f);
#endif
}
FX_AUDIO {
  if(FX_BYPASS){ if(s->age) zera(s); return; }
  float *h=owner_history(), *pre=h+9*N, *som=h+8*N, v[NC]; le(v,p);
  float dec=fx_clip(v[0],.1f,30.f), tam=fx_clip(v[3],.25f,2.6f);
  if(dec!=s->dec||tam!=s->tam){ s->dec=dec; s->tam=tam; for(unsigned k=0;k<8;k++) s->g[k]=exp2a(-9.9658f*(float)L8[k]*tam/(dec*FX_RATE)); }
  float m=um(v[1]), seco=m<.5f?1.f:2.f-2.f*m, molh=(m<.5f?2.f*m:1.f), pd=1.f+fx_clip(v[2],0.f,360.f)*(FX_RATE*.001f), hp=polo(fx_clip(v[4],15.f,2000.f)), lp=polo(fx_clip(v[5],400.f,14000.f));
  float taxa=fx_clip(v[6],0.f,8.f)/FX_RATE, prof=fx_clip(v[7],0.f,60.f), sh=um(v[9]), dif=um(v[10])*.7f, duck=um(v[11]), ent=um(v[12]), suj=um(v[13]), cor=um(v[14]), lar=um(v[15]);
  const float W=2400.f; float passo=sh>0.f?(1.f-exp2a(fx_clip(v[8],-24.f,24.f)*(1.f/12.f)))/W:0.f, ga=s->g[4], entra=.9f*(1.f-ga)+.10f, volta=sh*3.f, ea=ent>0.f?exp2a(-7.f-8.f*ent):1.f;
  /* do State para variaveis: o compilador as mantem em registradores */
  unsigned w=s->w, wp=s->wp, age=s->age, atr=(unsigned)pd; float env=s->env, ent0=s->ent, hp0=s->hp[0], hp1=s->hp[1], cr=s->cor, ph=s->ph;
  if(prof>0.f){ float f=s->lfo; for(unsigned i=0;i<frames;i++){ s->fase[i]=f; f=gira(f+taxa); } s->lfo=f; } else for(unsigned i=0;i<frames;i++) s->lfo=gira(s->lfo+taxa);
  for(unsigned c=0;c<8;c++) linha(s,h+c*N,c,frames,w+1+c*VAO,age+1,(float)L8[c]*tam,prof,lp);
  float um_ga=1.f-ga;
  for(unsigned i=0;i<frames;i++){
    float xl=lr[2*i], xr=lr[2*i+1], nivel=__builtin_fabsf(xl)+__builtin_fabsf(xr); env+=(nivel-env)*(nivel>env?.01f:.00008f);
    if(ent>0.f){ float al=um((env-.004f)*200.f); ent0+=(al-ent0)*(al>ent0?ea:.0005f); } else ent0=1.f;
    w=(w+1)&(N-1); wp=(wp+1)&(NP-1); if(age<NP) age++;
    pre[2*wp]=xl*ent0; pre[2*wp+1]=xr*ent0; float el=0.f, er=0.f; if(atr<age){ const float *q=pre+2*((wp-atr)&(NP-1)); el=q[0]; er=q[1]; }
    float x0=T(0,i), x1=T(1,i), x2=T(2,i), x3=T(3,i), x4=T(4,i), x5=T(5,i), x6=T(6,i), x7=T(7,i);
    float yl=x0-x2+x4-x6, yr=x1-x3+x5-x7; som[w]=(yl+yr)*um_ga;
    if(sh>0.f){ ph=gira(ph+passo); float g=fx_tri(ph), q=gira(ph+.5f), a=g*le1(som,age,w,2.f+ph*W)+(1.f-g)*le1(som,age,w,2.f+q*W); a=volta*a; a/=1.f+__builtin_fabsf(a); el+=a; er+=a; }
#define PASSA(c,e) { float *b=&s->ap[c][s->ia[c]], y=*b, z=e+dif*y; *b=z; e=y-dif*z; if(++s->ia[c]>=LA[c]) s->ia[c]=0; }
    PASSA(0,el) PASSA(1,er) PASSA(2,el) PASSA(3,er)
    hp0+=hp*(el-hp0); el=(el-hp0)*entra; hp1+=hp*(er-hp1); er=(er-hp1)*entra;
    if(suj>0.f){ el/=1.f+__builtin_fabsf(el)*suj*4.f; er/=1.f+__builtin_fabsf(er)*suj*4.f; }
#define PAR(a,b) { float t=a; a=t+b; b=t-b; }
    PAR(x0,x4) PAR(x1,x5) PAR(x2,x6) PAR(x3,x7)  PAR(x0,x2) PAR(x1,x3) PAR(x4,x6) PAR(x5,x7)  PAR(x0,x1) PAR(x2,x3) PAR(x4,x5) PAR(x6,x7)
#define POE(c,x,e) h[c*N+((w+c*VAO)&(N-1))]=limita(x*.35355339f+e);
    POE(0u,x0,el) POE(1u,x1,er) POE(2u,x2,el) POE(3u,x3,er) POE(4u,x4,el) POE(5u,x5,er) POE(6u,x6,el) POE(7u,x7,er)
    if(cor>0.f){ float al=env>.03f?1.f:0.f; cr+=(al-cr)*(al>cr?.02f:.0012f); } else cr=0.f;
    float mei=.5f*(yl+yr), g=molh*(1.f-duck*um(env*5.f))*(1.f-cor*(1.f-cr)); lr[2*i]=xl*seco+g*(mei+lar*(yl-mei)); lr[2*i+1]=xr*seco+g*(mei+lar*(yr-mei));
  }
  s->w=w; s->wp=wp; s->age=age; s->env=env; s->ent=ent0; s->hp[0]=hp0; s->hp[1]=hp1; s->cor=cr; s->ph=ph;
}
