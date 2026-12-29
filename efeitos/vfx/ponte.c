/* SPDX-License-Identifier: MIT - liga um efeito portatil do ToneFX VFX SDK (vfx_effect.h) aos lugares de efeito da GP-200 e da GP-200LT (FX Lab).
   O efeito entra por VFX_FONTE e nao sabe em que pedaleira esta. VFX_TABELA: os knobs passam pela tabela do Estudio (motores prontos); sem ela, knob i = parametro i. */
#ifdef VFX_TABELA
/* os nomes do comum.h nao podem brigar com os do efeito */
#define le cm_le
#define um cm_um
#define exp2a cm_exp2a
#define polo cm_polo
#define seno cm_seno
#define gira cm_gira
#include "comum.h"
#undef le
#undef um
#undef exp2a
#undef polo
#undef seno
#undef gira
#else
#include "fx.h"
#endif
#include VFX_FONTE
#ifndef VFX_ESTADO
#define VFX_ESTADO sizeof(struct state)
#endif
#ifndef VFX_KNOBS
#define VFX_KNOBS 15
#endif
typedef struct { unsigned pronto; float v[VFX_MAX_PARAMS+1]; unsigned char e[VFX_ESTADO] __attribute__((aligned(8))); } State;
FX_STATE(State);
static void knobs(float *v,const float *p){
#ifdef VFX_TABELA
  cm_le(v,p);
#else
  for(unsigned i=0;i<VFX_DESCRIPTOR.nparams;i++) v[i]=i<VFX_KNOBS?p[i]:VFX_DESCRIPTOR.params[i].def;
#endif
}
FX_INIT { struct vfx_env e; e.api=VFX_API; e.rate=FX_RATE; e.max_frames=VFX_MAX_FRAMES; e.buffer_bytes=VFX_MEMORIA; knobs(s->v,p); s->pronto=VFX_DESCRIPTOR.init(s->e,VFX_MEMORIA?owner_history():0,&e,s->v)==0; }
FX_AUDIO { if(!s->pronto) return; knobs(s->v,p); struct vfx_io c; c.dry=0; c.knobs=s->v; c.beat_ms=60000u/fx_bpm(); c.enabled=!FX_BYPASS;
  while(frames){ unsigned n=frames>VFX_MAX_FRAMES?VFX_MAX_FRAMES:frames; c.io=lr; c.frames=(uint16_t)n; VFX_DESCRIPTOR.process(s->e,&c); lr+=2*n; frames-=n; } }
