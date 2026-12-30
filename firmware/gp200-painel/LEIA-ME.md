# Firmware 2.11 da GP-200 comum: luzes, afinador e tela de palco

- `painel.c`: cor da luz por chave, mensagens por USB (`0x1003`, versão 5) e o que liga cada parte. Usa `../afinador.h` e `../palco.h`, os mesmos da GP-200LT.
- `monta.py <imagem 2.8> <imagem 2.11>`: compila e aplica. Confere os bytes originais antes de trocar cada trecho.
- O bit 26 das capacidades (`HELLO`) avisa os programas que é a versão com estas funções.

Partindo da 2.8 (`70aade7d…`, veja [`../gp200-leve`](../gp200-leve/LEIA-ME.md)), o resultado tem SHA-256 `8823f0c82968164eb19fd19d7e5a90596de6b886206a25f305de91640af70819`. Precisa de Python com `ziglang` 0.13 e `pyelftools`. Só testado em emulador.

Licença: GPL-3.0, como o resto do firmware da GP-200 comum.

## 2.12: medidor e SnapTone leve

`monta.py` agora também põe o medidor (`../medidor.h`, operação 3 da mensagem do painel; o bit 27 das funções diz que ele existe). Depois dele, o SnapTone leve:

1. `python monta.py <imagem 2.8> <temporaria>`
2. `python ../gp200-leve/leve.py <temporaria> <oficial 1.8.0> <imagem 2.12> snap`

Resultado: SHA-256 `2f0c48d50b724147604d855d0e488d6c7b7d59e518543b48ee9ce957e7460160`. O 2.11 é o mesmo `monta.py` da versão v2.14 do repositório.

## 2.13

Mesmos dois passos, com os comandos do ToneFX VFX (`../vfx.h`).

Resultado: SHA-256 `e02179f36034c0ffedfae9ced8f2922525face5b6605bfab872db276ad508d98`. Só testado em emulador.
