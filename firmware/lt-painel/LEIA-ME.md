# Firmware 2.11 da GP-200LT: luzes, afinador, tela de palco e 8 cenas

- `painel.c`: cor da luz por chave, mensagens por USB (`0x1003`, versão 5) e o que liga cada parte. Usa `../afinador.h` e `../palco.h`, os mesmos da GP-200 comum.
- `cenas.h`: leva o motor de cenas do ANLX de 4 para 8 cenas. Presets de 4 cenas são gravados byte a byte como antes. As mensagens estão em `docs/CENAS_LT.md`.
- `monta.py <imagem 2.10> <imagem 2.11>`: compila e aplica. Confere os bytes originais antes de trocar cada trecho.

Partindo da 2.10 (`0388c15a…`, veja [`../lt-chaves`](../lt-chaves/LEIA-ME.md)), o resultado tem SHA-256 `19d57a6c3bd5e09a1bb13e8a99317e77b6e2e469b34eb3c761d3ab856bc1b07c`. Precisa de Python com `ziglang` 0.13 e `pyelftools`. Só testado em emulador.

## 2.12: medidor e SnapTone leve

`monta.py` agora também põe o medidor de entrada e saída (`../medidor.h`): a mensagem do painel ganhou a operação 3, que responde os três picos (entrada, esquerda, direita) e zera. Só mede por cerca de 1 segundo depois de cada pergunta; parado, custa umas 30 instruções por bloco. Depois dele, o SnapTone leve:

1. `python monta.py <imagem 2.10> <temporaria>`
2. `python ../lt-leve/snap/snap_leve.py <temporaria> <imagem 2.12>`

Resultado: SHA-256 `062e5ec7845bb462dfbeb90358fc66d842b9701e1aef6453a026567ee65ab7be`. O 2.11 é o mesmo `monta.py` da versão v2.14 do repositório.

## 2.13

Mesmos dois passos, com os comandos do ToneFX VFX (`../vfx.h`). Na LT também: a luz da chave n é o LED 10 + n (antes o código juntava os LEDs de dois em dois), e as funções das chaves do modo de cenas são lidas junto com os ajustes, ao ligar (antes só depois, na tela principal, e um salvamento nesse meio tempo apagava a escolha).

Resultado: SHA-256 `7b62dbf289f0f899d320aa5700ff509a145bca23cce26c5e04aa99c369a482b2`. Só testado em emulador.

## 2.14: cadeia A/B pela própria pedaleira

`ab.h`: em Patch Settings > FX Loop, o botão do meio da página 2 passa por Parallel, Series e A/B. Com o A/B ligado, o PARA abre uma página 3 com início, divisão e fim (os três botões) e o desenho dos blocos em A e em B. Quem aplica é a mesma mensagem `0x1003` (versão 1, comando SET) que o programa usa, então o som, a marca de preset mudado e o programa ficam iguais.

O código passou do espaço livre (14241 de 14080 bytes). A montagem agora compila sem `-mlong-calls`: as chamadas internas viram `bl` curto e o linker faz a ponte longa só para o `USB0`. Resultado: 13929 bytes. `tamanho.py` mede o código antes de montar.

Mesmos dois passos da 2.13. Resultado: SHA-256 `4e142a7efb5bcee40516ce55d6a76b8f5e17e6decfcccda586cd68ddfee62a98`. Só testado em emulador (provas do VFX, ligar e afinador iguais à 2.13, e 21 provas novas do A/B).
