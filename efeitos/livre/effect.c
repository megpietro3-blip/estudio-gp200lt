/* SPDX-License-Identifier: MIT - motor livre do Estudio GP-200: ate 14 pecas ligadas entre si por uma tabela (o "desenho" do efeito).
   Sinais: 0 linha (entra e sai), 1..4 desvios A..D, 5 entrada original. Modulacoes: 1..4, sempre de 0 a 1. Ver a lista das pecas em src/engine/efeito.js */
#include "comum.h"
#include "des.h"
typedef struct { float z[26]; unsigned i, u; } Mem;
typedef struct { unsigned on; float v[NN][6]; Mem m[NN]; float b[6][128], mod[5][64]; } State;
FX_STATE(State);
static void zera(State *s){ fx_zero(s,sizeof(*s)); }
FX_INIT { zera(s); (void)p; }
static __attribute__((noinline)) float db(float x){ return x<=-60.f?0.f:exp2a(x*.16609640f); }
static float log2a(float x){ union{float f;unsigned u;} k; k.f=x+1e-9f; float e=(float)((int)(k.u>>23)-127); k.u=(k.u&0x7fffffu)|0x3f800000u; float f=k.f; return e+((-.33582878f*f+2.f)*f-1.65871022f); }
static __attribute__((noinline)) float coef(float ms){ float n=ms*(FX_RATE*.001f); return n<1.f?1.f:1.f/n; }
static float molda(unsigned t,float x){ float a=__builtin_fabsf(x);
  if(t==1){ return a>1.5f?(x<0.f?-1.f:1.f):x*(1.f-x*x*.14814815f); }                        /* macio */
  if(t==2) return fx_clip(x,-1.f,1.f);                                                       /* duro */
  if(t==3) return x>0.f?x/(1.f+x):x/(1.f+a*.35f)<-1.4f?-1.4f:x/(1.f+a*.35f);                 /* valvula, assimetrico */
  if(t==4){ float y=a-.06f; return y<=0.f?0.f:fx_clip((x<0.f?-y:y)*3.f,-.8f,1.f); }          /* fuzz que corta no fim da nota */
  if(t==5){ float y=x*.25f+.25f; y-=(float)(int)y; if(y<0.f) y+=1.f; return fx_tri(y)*2.f-1.f; } /* dobra */
  if(t==6) return a/(1.f+a);                                                                 /* oitava acima */
  return fx_sat(x); }
static float puxa(const float *r,unsigned mask,unsigned w,float d,unsigned ch){ unsigned k=(unsigned)d; float f=d-(float)k, a=r[((w-k)&mask)*2+ch], b=r[((w-k-1)&mask)*2+ch]; return a+f*(b-a); }
FX_AUDIO {
  if(FX_BYPASS){ if(s->on) zera(s); return; }
  const Des *D=&sx_native_des; float *H=owner_history(); if(s->on<=D->marca[3]){ float *q=H+1024u*s->on; if(s->on<D->marca[3]) for(unsigned i=0;i<1024u;i++) *q++=0.f; s->on++; if(s->on<=D->marca[3]) return; } unsigned novo=s->on==D->marca[3]+1u; if(novo) s->on++;   /* limpa a memoria longa aos poucos, sem engasgar o audio */
  float alvo[NN][6];
  for(unsigned n=0;n<NN;n++){ for(unsigned i=0;i<5;i++) alvo[n][i]=D->n[n].p[i]; alvo[n][5]=D->n[n].md; }
  for(unsigned i=0;i<NMAP;i++){ const Liga *l=&D->l[i]; if(l->no<NN) alvo[l->no][l->p]=l->a+l->b*p[l->k]; }
  for(unsigned i=0;i<2*frames;i++) s->b[0][i]=s->b[5][i]=lr[i];
  for(unsigned n=0;n<NN;n++){ const No *N=&D->n[n]; unsigned op=N->op; if(!op) break;
    Mem *M=&s->m[n]; float *v=s->v[n], *z=M->z; for(unsigned i=0;i<6;i++) v[i]=novo?alvo[n][i]:v[i]+.2f*(alvo[n][i]-v[i]);
    const float *x=s->b[N->de], *mo=s->mod[N->mod]; float *y=s->b[N->para]; float *r=H+1024u*N->h; unsigned mask=(1u<<N->bits)-1u, ti=(unsigned)(v[1]+.5f); float md=N->mod?v[5]:0.f;
    float mx=um(v[op==ANEL?1:op==REDUZ||op==TOM?2:3]), seco=mx<.5f?1.f:2.f-2.f*mx, mol=mx<.5f?2.f*mx:1.f;
    if(op==LFO){ float *o=s->mod[N->para], hz=v[0]; unsigned nt=(unsigned)(v[2]+.5f); if(nt) hz=1.f/fx_sync_seconds(fx_bpm(),nt); hz=fx_clip(hz,.01f,40.f)/FX_RATE;
      if(!M->u) M->u=0x1234567u+n*77u;
      for(unsigned i=0;i<frames;i++){ float f=z[0]+hz*(md!=0.f?exp2a(md*mo[i]):1.f); if(f>=1.f){ f-=1.f; z[1]=z[2]; M->u=M->u*1664525u+1013904223u; z[2]=(float)(M->u>>8)*(1.f/16777216.f); } z[0]=f; float q=gira(f+um(v[3])*.999f), t=ti==1?fx_tri(q):ti==2?(q<.5f?1.f:0.f):ti==3?1.f-q:ti==4?z[2]:ti==5?z[1]+(z[2]-z[1])*f:.5f+.5f*seno(q); z[3]+=(t-z[3])*.03f; o[i]=z[3]; }
      continue; }
    if(op==ENV){ float *o=s->mod[N->para], g=db(v[0]), a=coef(v[1]), c=coef(v[2]); for(unsigned i=0;i<frames;i++){ float q=(__builtin_fabsf(x[2*i])+__builtin_fabsf(x[2*i+1]))*g; z[0]+=(q-z[0])*(q>z[0]?a:c); float t=um(z[0]); o[i]=v[3]>=.5f?1.f-t:t; } continue; }
    float g0=db(v[0]), g1=db(v[1]), g3=db(v[3]), g4=db(v[4]);
    float A=0.f,k=0.f,a1=0.f,a2=0.f,a3=0.f,m0=0.f,m1=0.f,m2=0.f,c=0.f, ca=coef(v[op==GATE?3:2]), cr=coef(v[op==GATE?1:3]), lp=polo(fx_clip(v[op==DIST?4:op==OITAVA?3:2],40.f,16000.f)), taxa=0.f;
    if(op==FILTRO) A=exp2a(v[3]*.083048202f);
    if(op==SALA) for(unsigned i=0;i<4;i++) z[8+i]=exp2a(-9.9658f*(float)(1187u+i*311u+(i*i)*17u)*fx_clip(v[1],.2f,1.8f)/(fx_clip(v[0],.1f,20.f)*FX_RATE));
    if(op==REDUZ) k=exp2a(fx_clip(v[0],1.f,16.f)-1.f);
    for(unsigned i=0;i<frames;i++){ float l=x[2*i], d=x[2*i+1], e[2]={l,d}, o[2]={l,d}, mm=mo[i];
      switch(op){
      case GANHO: { float g=g0, q=v[1]; if(v[2]<.5f) g*=fx_clip(1.f+md*mm,0.f,4.f); else q+=md*(2.f*mm-1.f); q=fx_clip(q,-1.f,1.f); o[0]=l*g*(q>0.f?1.f-q:1.f); o[1]=d*g*(q<0.f?1.f+q:1.f); break; }
      case MISTURA: { float g=g0*fx_clip(1.f+md*mm,0.f,4.f); o[0]=l*g+y[2*i]*g1; o[1]=d*g+y[2*i+1]*g1; break; }
      case FILTRO: {
        if(!(i&15)){ float f=fx_clip(v[0]*(md!=0.f?exp2a(md*mm):1.f),20.f,15000.f)*(3.14159265f/FX_RATE), g=f*(15.f-f*f)/(15.f-6.f*f*f), q=fx_clip(v[1],.3f,20.f); unsigned t=(unsigned)(v[2]+.5f); k=1.f/q;
          m0=0.f; m1=0.f; m2=1.f; if(t==1){ m0=1.f; m1=-k; m2=-1.f; } if(t==2){ m1=k; m2=0.f; } if(t==3){ m0=1.f; m1=-k; m2=0.f; }
          if(t==4){ k=1.f/(q*A); m0=1.f; m1=k*(A*A-1.f); m2=0.f; } if(t==5){ g*=exp2a(-v[3]*.041524101f); m0=1.f; m1=k*(A-1.f); m2=A*A-1.f; } if(t==6){ g*=exp2a(v[3]*.041524101f); m0=A*A; m1=k*(1.f-A)*A; m2=1.f-A*A; }
          a1=1.f/(1.f+g*(g+k)); a2=g*a1; a3=g*a2; }
        for(unsigned h=0;h<2;h++){ float *w=z+2*h, v3=e[h]-w[1], v1=a1*w[0]+a2*v3, v2=w[1]+a2*w[0]+a3*v3; w[0]=2.f*v1-w[0]; w[1]=2.f*v2-w[1]; o[h]=m0*e[h]+m1*v1+m2*v2; } break; }
      case DIST: { float g=g0*(md!=0.f?exp2a(md*mm*.16609640f):1.f), bi=v[2]*.5f; for(unsigned h=0;h<2;h++){ float *w=z+4*h, q=e[h]*g+bi, dq=(q-w[0])*.25f, t=0.f; for(unsigned j=1;j<5;j++) t+=molda(ti,w[0]+dq*(float)j); w[0]=q; t*=.25f; w[1]+=(t-w[1])*.0012f; t-=w[1]; w[2]+=lp*(t-w[2]); o[h]=w[2]*g3; } break; }
      case COMP: { float q=__builtin_fabsf(l), w=__builtin_fabsf(d); if(w>q) q=w; z[1]=q>z[1]?q:z[1]*.9995f; float ov=log2a(z[1])*6.0206f-v[0]; ov=ov<=-3.f?0.f:ov>=3.f?ov:(ov+3.f)*(ov+3.f)*(1.f/12.f); float t=-ov*(1.f-1.f/fx_clip(v[1],1.f,100.f)); z[0]+=(t-z[0])*(t<z[0]?ca:cr); float g=exp2a(z[0]*.16609640f)*g4; o[0]=l*g; o[1]=d*g; break; }
      case GATE: { float q=__builtin_fabsf(l)+__builtin_fabsf(d); z[1]=q>z[1]?q:z[1]*.9993f; if(z[1]>g0*2.f) M->i=1; else if(z[1]<g0*1.2f) M->i=0; float t=M->i?1.f:db(-__builtin_fabsf(v[2])); z[0]+=(t-z[0])*(t>z[0]?ca:cr); o[0]=l*z[0]; o[1]=d*z[0]; break; }
      case ECO: { M->i=(M->i+1u)&mask; if(z[4]<1.f) z[4]=v[0]; z[4]+=(v[0]-z[4])*.0006f; for(unsigned h=0;h<2;h++){ float q=h?mm+um(v[4])*(1.f-2.f*mm):mm, t=fx_clip((z[4]+md*q)*(FX_RATE*.001f),1.f,(float)(mask-2u)), w=puxa(r,mask,M->i,t,h); z[h]+=lp*(w-z[h]); w=z[h]; r[2*M->i+h]=fx_clip(e[h]+fx_clip(v[1],-.97f,.97f)*w,-4.f,4.f); o[h]=e[h]*seco+w*mol; } break; }
      case FASE: { if(!(i&7)){ float f=fx_clip(v[0]*exp2a(md*mm),30.f,9000.f)*(3.14159265f/FX_RATE), g=f*(15.f-f*f)/(15.f-6.f*f*f); c=(1.f-g)/(1.f+g); } unsigned st=(unsigned)fx_clip(v[2]+.5f,1.f,8.f); for(unsigned h=0;h<2;h++){ float *w=z+12*h, t=e[h]+fx_clip(v[1],-.9f,.9f)*w[8]; for(unsigned j=0;j<st;j++){ float q=w[j]-c*t; w[j]=t+c*q; t=q;  } w[8]=t; o[h]=e[h]*seco+t*mol; } break; }
      case TOM: { if(!(i&15)) taxa=(1.f-exp2a((v[0]+md*mm)*(1.f/12.f)))*(1.f/2048.f); M->i=(M->i+1u)&mask; r[2*M->i]=l; r[2*M->i+1]=d; for(unsigned h=0;h<2;h++){ float dt=v[1]*(1.f/1200.f)*(.69314718f/2048.f), f=gira(z[h]+taxa+(h?dt:-dt)), q=gira(f+.5f), g=fx_tri(f); z[h]=f; float w=g*puxa(r,mask,M->i,2.f+f*2048.f,h)+(1.f-g)*puxa(r,mask,M->i,2.f+q*2048.f,h); o[h]=e[h]*seco+w*mol; } break; }
      case OITAVA: { float q=.5f*(l+d); z[0]+=lp*(q-z[0]); z[1]+=lp*(z[0]-z[1]); float w=z[1], a=__builtin_fabsf(w); z[2]=a>z[2]?a:z[2]*.9997f; if(w>z[2]*.25f){ if(!M->i){ M->i=1; M->u^=1u; } } else if(w<-z[2]*.25f) M->i=0; z[5]+=((M->u?1.f:-1.f)-z[5])*.05f; float sub=z[5]*(w+um(v[4])*(z[2]-w)), up=__builtin_fabsf(q); z[3]+=(up-z[3])*.004f; up=(up-z[3])*2.f; float t=sub*g0*2.f+up*g1; g3=db(v[2]); o[0]=l*g3+t; o[1]=d*g3+t; break; }
      case ANEL: { z[0]=gira(z[0]+fx_clip(v[0]*(md!=0.f?exp2a(md*mm):1.f),.1f,8000.f)*(1.f/FX_RATE)); float w=seno(z[0]); o[0]=l*(seco+w*mol); o[1]=d*(seco+w*mol); break; }
      case REDUZ: { z[2]+=fx_clip(v[1]*(md!=0.f?exp2a(md*mm):1.f),100.f,FX_RATE)*(1.f/FX_RATE); if(z[2]>=1.f){ z[2]-=1.f; for(unsigned h=0;h<2;h++){ float q=e[h]*k; z[h]=(float)(int)(q+(q<0.f?-.5f:.5f))/k; } } o[0]=l*seco+z[0]*mol; o[1]=d*seco+z[1]*mol; break; }
      case SALA: { M->i=(M->i+1u)&4095u; float t[4], tm=fx_clip(v[1],.2f,1.8f); for(unsigned j=0;j<4;j++){ float dl=(float)(1187u+j*311u+(j*j)*17u)*tm; unsigned kk=(unsigned)dl; float w=r[4096u*j+((M->i-kk)&4095u)]; z[j]+=lp*(w-z[j]); t[j]=z[j]*z[8+j]; } float en=(1.f-z[8])*.8f+.12f, p0=t[0]+t[1], p1=t[0]-t[1], p2=t[2]+t[3], p3=t[2]-t[3];
          r[M->i]=l*en+.5f*(p0+p2); r[4096u+M->i]=d*en+.5f*(p1+p3); r[8192u+M->i]=d*en+.5f*(p0-p2); r[12288u+M->i]=l*en+.5f*(p1-p3); o[0]=l*seco+(t[0]-t[2])*mol; o[1]=d*seco+(t[1]-t[3])*mol; break; }
      }
      y[2*i]=o[0]; y[2*i+1]=o[1]; }
  }
  for(unsigned i=0;i<2*frames;i++){ float q=s->b[0][i]; if(!(__builtin_fabsf(q)<64.f)){ zera(s); for(unsigned j=0;j<2*frames;j++) lr[j]=0.f; return; } lr[i]=fx_clip(q,-3.f,3.f); }
}
