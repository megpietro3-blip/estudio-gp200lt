# Efeitos do ToneFX VFX SDK na GP-200 e na GP-200LT

O [ToneFX VFX SDK](https://github.com/ricardojlrufino/tonefx-vfx-effects-sdk) (MIT) define uma forma de escrever um efeito em C que não depende da pedaleira. Ele ainda não tem alvo para a GP-200. Esta pasta faz essa parte.

- `vfx_effect.h`, `vfx_math.h` e `exemplos/`: arquivos do SDK, sem mudança. Licença em `LICENCA-ToneFX.txt`.
- `ponte.c`: liga um efeito portátil ao formato `.fxlab`, que os dois firmwares aceitam.
- `converte.py <kit FX Lab> <efeito.c> <saida.fxlab>`: converte um efeito. Nomes, limites e valores dos knobs saem do próprio efeito.

Limites: o efeito precisa aceitar 44,1 kHz, usar no máximo 48 KB de estado e 2 MB de memória, e não pedir o sinal limpo (`VFX_NEEDS_DRY`) nem trabalho em segundo plano (`VFX_NEEDS_BACKGROUND`). Unidades e nomes das opções não aparecem na tela da pedaleira, só os números.

O motor `../noite`, do pedal Breu, é escrito nessa forma. `../noite/prova.c` sorteia knobs, blocos, memória e taxa e confere se nada é escrito fora do lugar.

Testado em emulador, nunca numa pedaleira de verdade.
