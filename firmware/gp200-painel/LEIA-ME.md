# Firmware 2.11 da GP-200 comum: luzes, afinador e tela de palco

- `painel.c`: cor da luz por chave, mensagens por USB (`0x1003`, versão 5) e o que liga cada parte. Usa `../afinador.h` e `../palco.h`, os mesmos da GP-200LT.
- `monta.py <imagem 2.8> <imagem 2.11>`: compila e aplica. Confere os bytes originais antes de trocar cada trecho.
- O bit 26 das capacidades (`HELLO`) avisa os programas que é a versão com estas funções.

Partindo da 2.8 (`70aade7d…`, veja [`../gp200-leve`](../gp200-leve/LEIA-ME.md)), o resultado tem SHA-256 `8823f0c82968164eb19fd19d7e5a90596de6b886206a25f305de91640af70819`. Precisa de Python com `ziglang` 0.13 e `pyelftools`. Só testado em emulador.

Licença: GPL-3.0, como o resto do firmware da GP-200 comum.
