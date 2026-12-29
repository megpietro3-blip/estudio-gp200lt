/* prova do Breu no computador: sorteia knobs, blocos, memoria e taxa e confere se nada e escrito fora do lugar. zig cc -O2 -I ../vfx prova.c -o prova && prova */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include "effect.c"
#define G 64
static unsigned q=1; static float rnd(void){ q=q*1664525u+1013904223u; return (float)(q>>8)/16777216.f; }
int main(void){ const float taxas[2]={44100.f,48000.f}; unsigned blocos=0; float pico=0;
  for(int c=0;c<300;c++){ float R=taxas[c&1]; uint32_t bytes=c%3==0?524288:c%3==1?VFX_DESCRIPTOR.buffer_min:(uint32_t)(VFX_DESCRIPTOR.buffer_min+rnd()*400000)&~7u, n=bytes/4;
    float *m=malloc(bytes+8*G); struct { unsigned a[G]; struct state s; unsigned b[G]; } *e=malloc(sizeof *e); for(int i=0;i<G;i++){ ((unsigned*)m)[i]=((unsigned*)m)[G+n+i]=e->a[i]=e->b[i]=0x5A5A5A5Au; } memset(m+G,0xA5,bytes); memset(&e->s,0xA5,sizeof e->s);
    struct vfx_env v={VFX_API,R,64,bytes}; float k[8]; for(int i=0;i<8;i++) k[i]=params[i].def; if(init(&e->s,m+G,&v,k)){ puts("init recusou"); return 1; } int on=1; double f=0;
    for(int b=0;b<700;b++,blocos++){ if(rnd()<.02f) for(int i=0;i<8;i++) k[i]=rnd()<.3f?(rnd()<.5f?params[i].min:params[i].max):params[i].min+rnd()*(params[i].max-params[i].min); if(rnd()<.03f) on=!on; float x[128]; uint16_t fr=rnd()<.1f?1+(uint16_t)(rnd()*64):64; if(fr>64) fr=64;
      for(int i=0;i<fr;i++){ f+=.031; x[2*i]=x[2*i+1]=(b/100)&1?0.f:(float)(sin(f)*(c%7==0?1.5:.3)); } struct vfx_io io={x,0,k,60000u/(40+(unsigned)(rnd()*260)),fr,(uint8_t)on}; process(&e->s,&io); for(int i=0;i<2*fr;i++){ if(!isfinite(x[i])){ puts("numero invalido"); return 1; } if(fabsf(x[i])>pico) pico=fabsf(x[i]); } }
    for(int i=0;i<G;i++) if(((unsigned*)m)[i]!=0x5A5A5A5Au||((unsigned*)m)[G+n+i]!=0x5A5A5A5Au||e->a[i]!=0x5A5A5A5Au||e->b[i]!=0x5A5A5A5Au){ printf("escreveu fora, caso %d\n",c); return 1; } free(m); free(e); }
  printf("prova: %u blocos, nada fora do lugar, pico %.2f\n",blocos,pico); return 0; }
