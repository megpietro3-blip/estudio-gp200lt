/* SPDX-License-Identifier: MIT - sobe e desce 4x a taxa de amostragem com filtros de meia banda (passa-tudo em dois ramos). O que a distorcao cria acima do ouvido some antes de voltar. */
#ifndef SOBRE_H
#define SOBRE_H
typedef struct { float a[6][2], b[3][2], c[3][2], d[6][2]; } Sobre;
static const float S1[6]={.0631933f,.2249536f,.4260977f,.6183013f,.7831856f,.9279915f}, S2[3]={.1049961f,.3753573f,.7544673f};
static inline float pt(float x,float a,float *z){ float y=a*(x-z[1])+z[0]; z[0]=x; z[1]=y; return y; }
static inline void dobra6(float x,float (*z)[2],float *o){ o[0]=pt(pt(pt(x,S1[0],z[0]),S1[2],z[2]),S1[4],z[4]); o[1]=pt(pt(pt(x,S1[1],z[1]),S1[3],z[3]),S1[5],z[5]); }
static inline void sobe(Sobre *s,float x,float *o){ float m[2]; dobra6(x,s->a,m); /* os dois ramos do estagio 2 andam na taxa dobrada: a mesma memoria serve as duas amostras */
  for(unsigned j=0;j<2;j++){ o[2*j]=pt(pt(m[j],S2[0],s->b[0]),S2[2],s->b[2]); o[2*j+1]=pt(m[j],S2[1],s->b[1]); } }
static inline float desce(Sobre *s,const float *i){ float m[2]; for(unsigned j=0;j<2;j++) m[j]=.5f*(pt(pt(i[2*j+1],S2[0],s->c[0]),S2[2],s->c[2])+pt(i[2*j],S2[1],s->c[1]));
  float p=pt(pt(pt(m[1],S1[0],s->d[0]),S1[2],s->d[2]),S1[4],s->d[4]), q=pt(pt(pt(m[0],S1[1],s->d[1]),S1[3],s->d[3]),S1[5],s->d[5]); return .5f*(p+q); }
#endif
