/* SPDX-License-Identifier: MIT - "Breu": delay analogico escuro do Estudio GP-200, escrito na forma portatil do ToneFX VFX SDK.
   Imita um chip de baldes (BBD): o som entra comprimido, satura, perde agudo e sai expandido. Quanto maior o tempo, mais escuro.
   Repeticoes acima de 100% cantam sozinhas, mas o compressor e a saturacao seguram o volume. Desligado com Tail, as repeticoes terminam de soar. */
#include "vfx_effect.h"
#include "vfx_math.h"
#define MAX_MS 1300
#define MIN_MS 20
#define SOBRA 16                                              /* ms a mais para o balanco */
#define QUADRO (2*sizeof(float))
#define PISO 3.0e-5f                                         /* -90 dB */
#define TAM (VFX_MAX_RATE/1000*(MAX_MS+SOBRA)+8)
#define TAM_MIN (VFX_MAX_RATE/1000*(MIN_MS+SOBRA)+8)
#define PASSO 16                                             /* ganhos e balanco sao refeitos a cada 16 amostras e andam em rampa */
enum { TEMPO, REPETE, MIX, TOM, BALANCO, NOTA, CAUDA, NIVEL };
static const struct vfx_param params[]={
  {.name="Time",.min=MIN_MS,.max=MAX_MS,.step=1,.def=380,.unit=VFX_MS,.flags=VFX_BUFFER_LIMITED},
  {.name="Repeat",.min=0,.max=110,.step=1,.def=42,.unit=VFX_PERCENT},
  {.name="Mix",.min=0,.max=100,.step=1,.def=38,.unit=VFX_PERCENT},
  {.name="Tone",.min=500,.max=6000,.step=10,.def=1900,.unit=VFX_HZ},
  {.name="Motion",.min=0,.max=100,.step=1,.def=22,.unit=VFX_PERCENT},
  {.name="Sync Note",.min=0,.max=19,.step=1,.def=0},
  {.name="Tail",.min=0,.max=1,.step=1,.def=1,.flags=VFX_SWITCH|VFX_TAIL_SWITCH,.options="Off\0On\0"},
  {.name="Level",.min=0,.max=200,.step=1,.def=100,.unit=VFX_PERCENT},
};
struct canal { float ex,ez,gc,ge,l1,l2,l3,h,d; };
struct state { float *linha; float taxa,fase,t,entra,molh,seco; uint32_t tam,pos,vale,quieto; uint8_t novo,dorme; struct canal c[2]; };
static void limpa(struct state *s){ s->pos=s->vale=s->quieto=0; for(int i=0;i<2;i++){ struct canal *c=&s->c[i]; c->ex=c->ez=c->l1=c->l2=c->l3=c->h=0.0f; c->gc=20.0f; c->ge=0.0f; c->d=0.0f; } s->novo=1; }
static int init(void *st,void *mem,const struct vfx_env *env,const float *k){ struct state *s=st; (void)k; s->linha=mem; s->taxa=env->rate; s->tam=env->buffer_bytes/QUADRO; if(s->tam>TAM) s->tam=TAM; if(!mem||s->tam<TAM_MIN) return 1;
  s->fase=0.0f; s->t=0.0f; s->entra=s->molh=0.0f; s->seco=1.0f; s->dorme=0; limpa(s); return 0; }
static float polo(float hz,float taxa){ float w=hz*VFX_TWO_PI/taxa; return w/(1.0f+0.5f*w); }
static float nota(uint32_t batida,float n){ static const uint16_t v[19]={384,288,192,128,144,96,64,72,48,32,36,24,16,18,12,8,9,6,4}; int i=(int)(n+0.5f); i=i<1?1:i>19?19:i; return (float)batida*(float)v[i-1]*(1.0f/96.0f); }
static void process(void *st,const struct vfx_io *io){
  struct state *s=st; const float *k=io->knobs; if(!io->frames) return; if(!io->enabled&&s->dorme) return; s->dorme=0;
  float ms=k[NOTA]>=0.5f?nota(io->beat_ms,k[NOTA]):k[TEMPO], cabe=(float)(s->tam-4)*1000.0f/s->taxa-(float)SOBRA; if(!(ms>=MIN_MS)) ms=MIN_MS; while(ms>cabe) ms*=0.5f; ms=vfx_maxf(ms,MIN_MS);
  float alvo=ms*0.001f*s->taxa; if(s->novo){ s->t=alvo; s->novo=0; }
  int cauda=k[CAUDA]>=0.5f, on=io->enabled; float fb=vfx_clampf(k[REPETE],0.0f,110.0f)*0.01f, m=vfx_clampf(k[MIX],0.0f,100.0f)*0.01f; if(fb>1.0f) fb+=2.2f*(fb-1.0f); if(!on&&fb>0.75f) fb=0.75f;
  float n=1.0f/(float)io->frames, nivel=vfx_clampf(k[NIVEL],0.0f,200.0f)*0.01f, ent=on?1.0f:0.0f, mol=on||cauda?(m<0.5f?2.0f*m:1.0f)*nivel:0.0f, sec=on&&m>0.5f?2.0f-2.0f*m:1.0f;
  float de=(ent-s->entra)*n, dm=(mol-s->molh)*n, ds=(sec-s->seco)*n, entra=s->entra, molh=s->molh, seco=s->seco;
  /* mais tempo = relogio mais lento = mais escuro */
  float hz=vfx_clampf(vfx_clampf(k[TOM],300.0f,9000.0f)*vfx_sqrtf(vfx_clampf(350.0f/ms,0.3f,2.5f)),250.0f,9000.0f), lp=polo(hz,s->taxa), lp0=polo(vfx_minf(hz*2.0f,10000.0f),s->taxa), hp=polo(75.0f,s->taxa), at=polo(45.0f,s->taxa), vo=polo(6.0f,s->taxa);
  float prof=vfx_clampf(k[BALANCO],0.0f,100.0f)*0.01f; prof=prof*prof*5.0f*0.001f*s->taxa; float *r=s->linha; uint32_t tam=s->tam, alto=0;
  for(uint32_t i0=0;i0<io->frames;i0+=PASSO){ uint32_t q=io->frames-i0; if(q>PASSO) q=PASSO; float iq=1.0f/(float)q;
    s->fase+=0.55f*(float)q/s->taxa; if(s->fase>=1.0f) s->fase-=1.0f; float t0=s->t; s->t+=(alvo-s->t)*0.0064f*(float)q*(1.0f/16.0f);
    uint32_t pos=s->pos, vale=s->vale; float e1=entra, m1=molh, s1=seco;
    for(int c=0;c<2;c++){ struct canal *C=&s->c[c]; float d1=prof*(1.0f+vfx_sin01(s->fase+(c?0.37f:0.0f))), d=t0+C->d, dd=(s->t+d1-d)*iq; C->d=d1;
      float ax=vfx_minf(20.0f,1.9f/vfx_sqrtf(C->ex+1e-6f)), gc=C->gc, dgc=(ax-gc)*iq, ge=C->ge, dge=(C->ez-ge)*iq; C->gc=ax; C->ge=C->ez;
      float ex=C->ex, ez=C->ez, l1=C->l1, l2=C->l2, l3=C->l3, h=C->h; uint32_t w=pos, va=vale; e1=entra; m1=molh; s1=seco; float *x=io->io+2*i0+c;
      for(uint32_t i=0;i<q;i++,x+=2){ d+=dd; gc+=dgc; ge+=dge; e1+=de; m1+=dm; s1+=ds;
        float z=0.0f; uint32_t a=(uint32_t)d; if(a+1<va){ float f=d-(float)a; uint32_t p0=w>=a?w-a:w+tam-a, p1=p0?p0-1:tam-1; float u=r[2*p0+(uint32_t)c]; z=u+f*(r[2*p1+(uint32_t)c]-u); }
        l1+=lp*(z-l1)+1e-20f; l2+=lp*(l1-l2); float az=vfx_absf(l2); ez+=(az>ez?at:vo)*(az-ez); float y=l2*ge*0.32f; h+=hp*(y-h); y-=h;
        float v=*x*e1+y*fb, av=vfx_absf(v); ex+=(av>ex?at:vo)*(av-ex); l3+=lp0*(v-l3); float g=vfx_softclip(l3*gc); alto|=av>=PISO||az>=0.002f; r[2*w+(uint32_t)c]=g;
        if(++w>=tam) w=0; if(va<tam) va++; *x=*x*s1+y*m1; }
      C->ex=ex; C->ez=ez; C->l1=l1; C->l2=l2; C->l3=l3; C->h=h; if(c){ s->pos=w; s->vale=va; } }
    entra=e1; molh=m1; seco=s1; }
  s->entra=ent; s->molh=mol; s->seco=sec; s->quieto=alto?0:s->quieto+io->frames;
  if(!(s->c[0].ex<1e6f)||!(s->c[1].ex<1e6f)||!(s->c[0].h<1e6f)||!(s->c[1].h<1e6f)){ limpa(s); for(uint32_t i=0;i<2u*io->frames;i++) io->io[i]=0.0f; return; } /* entrada estragada: recomeca */
  if(!on&&(!cauda||(float)s->quieto>s->t+0.02f*s->taxa)){ limpa(s); s->dorme=1; s->molh=0.0f; } }
VFX_EFFECT={ VFX_HEADER, .name="Breu", .category="Delay", .block=VFX_DELAY, .params=params, .nparams=VFX_COUNT(params), .traits=VFX_HAS_TAIL,
  .state_size=sizeof(struct state), .buffer_size=TAM*QUADRO, .buffer_min=TAM_MIN*QUADRO, .init=init, .process=process };
