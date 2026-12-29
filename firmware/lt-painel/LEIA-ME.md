# Firmware 2.11 da GP-200LT: luzes, afinador, tela de palco e 8 cenas

- `painel.c`: cor da luz por chave, mensagens por USB (`0x1003`, versão 5) e o que liga cada parte. Usa `../afinador.h` e `../palco.h`, os mesmos da GP-200 comum.
- `cenas.h`: leva o motor de cenas do ANLX de 4 para 8 cenas. Presets de 4 cenas são gravados byte a byte como antes. As mensagens estão em `docs/CENAS_LT.md`.
- `monta.py <imagem 2.10> <imagem 2.11>`: compila e aplica. Confere os bytes originais antes de trocar cada trecho.

Partindo da 2.10 (`0388c15a…`, veja [`../lt-chaves`](../lt-chaves/LEIA-ME.md)), o resultado tem SHA-256 `19d57a6c3bd5e09a1bb13e8a99317e77b6e2e469b34eb3c761d3ab856bc1b07c`. Precisa de Python com `ziglang` 0.13 e `pyelftools`. Só testado em emulador.
