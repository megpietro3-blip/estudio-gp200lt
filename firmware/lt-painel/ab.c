/* ab.c - a cadeia A/B pela pedaleira (ab.h), compilada a parte do painel.c.
   O painel.c sai byte a byte como na 2.13 (com -mlong-calls); so esta parte usa chamadas curtas e -Oz, para caber no espaco que sobra. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32; typedef int s32; typedef struct { short x0, y0, x1, y1; } Ret;
extern void USB0(const u8 *, u32, u32);
#define G_COR ((void (*)(u32))0x8000692Du)
#define G_FUNDO ((void (*)(u32))0x80006917u)
#define G_FONTE ((void (*)(u32))0x80006967u)
#define G_CHEIO ((void (*)(s32, s32, s32, s32))0x80004A7Du)
#define G_REDONDO ((void (*)(s32, s32, s32, s32, s32))0x80004AD5u)
#define G_TEXTO ((void (*)(const char *, const Ret *, u32, u32))0x80003F81u)
#define W_FILHA ((u32 (*)(s32, s32, s32, s32, u32, u32, void *, s32))0x8000C423u)
#define W_PADRAO ((void (*)(void *))0x8000C5A5u)
#define W_REDESENHA ((void (*)(u32))0x8000CE95u)
#define W_APAGA ((void (*)(u32))0x8000C621u)
#define PRETO 0xFF000000u
#define CLARO 0xFFC9D1D8u
#define PC_F30 0x80274684u
#include "ab.h"
