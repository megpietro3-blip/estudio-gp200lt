/* SPDX-License-Identifier: MIT - motor de delay do Estudio GP-200
   0 tempo ms, 1 repeticoes, 2 mix, 3 corte grave Hz, 4 corte agudo Hz, 5 sujeira, 6 balanco Hz, 7 balanco ms, 8 pingue-pongue, 9 abertura,
   10 semitons, 11 quanto transposto, 12 ao contrario, 13 abaixa enquanto toca, 14 borrado, 15 nota do tempo (0 = livre) */
#include "comum.h"
#define N 131072u
#define A1 1051
#define A2 557
typedef struct { unsigned w, age; float t, lfo, ph, rv, env, hp[2], lp[2]; unsigned i1, i2; float a1[2][A1], a2[2][A2]; } State;
FX_STATE(State);
static void zera(State *s){ fx_zero(s,sizeof(*s)); }
FX_INIT { zera(s); (void)p; }
typedef struct { const float *r; unsigned w, age; } Fita;
static float tap(const Fita *s,float d,unsigned ch){ const float *r=s->r; unsigned k=(unsigned)d; if(k+1>=s->age) return 0.f; float f=d-(float)k; const float *a=&r[2*((s->w-k)&(N-1))+ch], *b=&r[2*((s->w-k-1)&(N-1))+ch]; return *a+f*(*b-*a); }
static float cabeca(const Fita *s,float base,float ph,float W,unsigned ch){ float g=fx_tri(ph), q=gira(ph+.5f); return g*tap(s,base+ph*W,ch)+(1.f-g)*tap(s,base+q*W,ch); }
static float passa(float *b,unsigned i,float x,float g){ float y=b[i], v=x+g*y; b[i]=v; return y-g*v; }
FX_AUDIO {
  if(FX_BYPASS){ if(s->age) zera(s); return; }
  float *r=owner_history(), v[NC]; le(v,p);
  float alvo=v[15]>=.5f?fx_sync_seconds(fx_bpm(),(unsigned)(v[15]+.5f))*1000.f:v[0]; while(alvo>2700.f) alvo*=.5f;
  alvo=fx_clip(alvo,5.f,2700.f)*(FX_RATE*.001f); if(s->t<1.f) s->t=alvo;
  float fb=fx_clip(v[1],0.f,.97f), m=um(v[2]), seco=m<.5f?1.f:2.f-2.f*m, molh=m<.5f?2.f*m:1.f, hp=polo(fx_clip(v[3],15.f,2000.f)), lp=polo(fx_clip(v[4],400.f,14000.f));
  float suj=um(v[5]), sg=suj*(1.f+5.f*suj), taxa=fx_clip(v[6],0.f,12.f)/FX_RATE, prof=fx_clip(v[7],0.f,12.f)*(FX_RATE*.001f), pp=um(v[8]), ab=um(v[9])*.33f;
  float pit=um(v[11]), rev=um(v[12]), duck=um(v[13]), bor=um(v[14])*.65f; const float W=2600.f; float passo=pit>0.f?(1.f-exp2a(fx_clip(v[10],-24.f,24.f)*(1.f/12.f)))/W:0.f;
  /* do State para variaveis: o compilador as mantem em registradores */
  Fita T={r,s->w,s->age}; unsigned i1=s->i1, i2=s->i2; float tt=s->t, lfo=s->lfo, ph=s->ph, rv=s->rv, env=s->env, zh[2]={s->hp[0],s->hp[1]}, zl[2]={s->lp[0],s->lp[1]};
  for(unsigned i=0;i<frames;i++){
    tt+=(alvo-tt)*.0004f; float mod=(seno(lfo)+1.f)*.5f*prof; lfo=gira(lfo+taxa); if(pit>0.f) ph=gira(ph+passo);
    float rw=fx_clip(2.f*tt,64.f,130000.f); if(rev>0.f) rv=gira(rv+2.f/rw);
    float y[2];
    for(unsigned ch=0;ch<2;ch++){
      float t=tt*(ch?1.f+ab:1.f), a=pit<1.f&&rev<1.f?tap(&T,fx_clip(t+mod,1.f,(float)(N-3)),ch):0.f;
      if(pit>0.f){ float b=t+mod-W*.5f; a+=pit*(cabeca(&T,b<1.f?1.f:b,ph,W,ch)-a); }
      if(rev>0.f) a+=rev*(cabeca(&T,1.f,rv,rw,ch)-a);
      zh[ch]+=hp*(a-zh[ch]); a-=zh[ch]; a=zl[ch]+=lp*(a-zl[ch]);
      if(suj>0.f) a/=1.f+__builtin_fabsf(a)*sg;
      if(bor>0.f){ a=passa(s->a1[ch],i1,a,bor); a=passa(s->a2[ch],i2,a,bor); }
      y[ch]=a;
    }
    if(++i1>=A1) i1=0;
    if(++i2>=A2) i2=0;
    float xl=lr[2*i], xr=lr[2*i+1], nivel=__builtin_fabsf(xl)+__builtin_fabsf(xr); env+=(nivel-env)*(nivel>env?.01f:.00008f);
    T.w=(T.w+1)&(N-1); if(T.age<N) T.age++;
    float il=xl+pp*(.5f*(xl+xr)-xl), ir=xr*(1.f-pp);
    r[2*T.w]=fx_clip(il+fb*(y[0]+pp*(y[1]-y[0])),-4.f,4.f); r[2*T.w+1]=fx_clip(ir+fb*(y[1]+pp*(y[0]-y[1])),-4.f,4.f);
    float g=molh*(1.f-duck*um(env*5.f)); lr[2*i]=xl*seco+y[0]*g; lr[2*i+1]=xr*seco+y[1]*g;
  }
  s->w=T.w; s->age=T.age; s->i1=i1; s->i2=i2; s->t=tt; s->lfo=lfo; s->ph=ph; s->rv=rv; s->env=env; for(unsigned c=0;c<2;c++){ s->hp[c]=zh[c]; s->lp[c]=zl[c]; }
}
