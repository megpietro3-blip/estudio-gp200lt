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
static float tap(const State *s,const float *r,float d,unsigned ch){ unsigned k=(unsigned)d; if(k+1>=s->age) return 0.f; float f=d-(float)k; const float *a=&r[2*((s->w-k)&(N-1))+ch], *b=&r[2*((s->w-k-1)&(N-1))+ch]; return *a+f*(*b-*a); }
static float cabeca(const State *s,const float *r,float base,float ph,float W,unsigned ch){ float g=fx_tri(ph), q=gira(ph+.5f); return g*tap(s,r,base+ph*W,ch)+(1.f-g)*tap(s,r,base+q*W,ch); }
static float passa(float *b,unsigned i,float x,float g){ float y=b[i], v=x+g*y; b[i]=v; return y-g*v; }
FX_AUDIO {
  if(FX_BYPASS){ if(s->age) zera(s); return; }
  float *r=owner_history(), v[NC]; le(v,p);
  float alvo=v[15]>=.5f?fx_sync_seconds(fx_bpm(),(unsigned)(v[15]+.5f))*1000.f:v[0]; while(alvo>2700.f) alvo*=.5f;
  alvo=fx_clip(alvo,5.f,2700.f)*(FX_RATE*.001f); if(s->t<1.f) s->t=alvo;
  float fb=fx_clip(v[1],0.f,.97f), m=um(v[2]), seco=m<.5f?1.f:2.f-2.f*m, molh=m<.5f?2.f*m:1.f, hp=polo(fx_clip(v[3],15.f,2000.f)), lp=polo(fx_clip(v[4],400.f,14000.f));
  float suj=um(v[5]), sg=suj*(1.f+5.f*suj), taxa=fx_clip(v[6],0.f,12.f)/FX_RATE, prof=fx_clip(v[7],0.f,12.f)*(FX_RATE*.001f), pp=um(v[8]), ab=um(v[9])*.33f;
  float pit=um(v[11]), rev=um(v[12]), duck=um(v[13]), bor=um(v[14])*.65f; const float W=2600.f; float passo=pit>0.f?(1.f-exp2a(fx_clip(v[10],-24.f,24.f)*(1.f/12.f)))/W:0.f;
  for(unsigned i=0;i<frames;i++){
    s->t+=(alvo-s->t)*.0004f; float mod=(seno(s->lfo)+1.f)*.5f*prof; s->lfo=gira(s->lfo+taxa); if(pit>0.f) s->ph=gira(s->ph+passo);
    float rw=fx_clip(2.f*s->t,64.f,130000.f); if(rev>0.f) s->rv=gira(s->rv+2.f/rw);
    float y[2];
    for(unsigned ch=0;ch<2;ch++){
      float t=s->t*(ch?1.f+ab:1.f), a=pit<1.f&&rev<1.f?tap(s,r,fx_clip(t+mod,1.f,(float)(N-3)),ch):0.f;
      if(pit>0.f){ float b=t+mod-W*.5f; a+=pit*(cabeca(s,r,b<1.f?1.f:b,s->ph,W,ch)-a); }
      if(rev>0.f) a+=rev*(cabeca(s,r,1.f,s->rv,rw,ch)-a);
      s->hp[ch]+=hp*(a-s->hp[ch]); a-=s->hp[ch]; a=s->lp[ch]+=lp*(a-s->lp[ch]);
      if(suj>0.f) a/=1.f+__builtin_fabsf(a)*sg;
      if(bor>0.f){ a=passa(s->a1[ch],s->i1,a,bor); a=passa(s->a2[ch],s->i2,a,bor); }
      y[ch]=a;
    }
    if(++s->i1>=A1) s->i1=0;
    if(++s->i2>=A2) s->i2=0;
    float xl=lr[2*i], xr=lr[2*i+1], nivel=__builtin_fabsf(xl)+__builtin_fabsf(xr); s->env+=(nivel-s->env)*(nivel>s->env?.01f:.00008f);
    s->w=(s->w+1)&(N-1); if(s->age<N) s->age++;
    float il=xl+pp*(.5f*(xl+xr)-xl), ir=xr*(1.f-pp);
    r[2*s->w]=fx_clip(il+fb*(y[0]+pp*(y[1]-y[0])),-4.f,4.f); r[2*s->w+1]=fx_clip(ir+fb*(y[1]+pp*(y[0]-y[1])),-4.f,4.f);
    float g=molh*(1.f-duck*um(s->env*5.f)); lr[2*i]=xl*seco+y[0]*g; lr[2*i+1]=xr*seco+y[1]*g;
  }
}
