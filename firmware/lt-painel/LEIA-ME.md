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

Junto do painel o código passava do espaço livre (14241 de 14080 bytes). Por isso o A/B fica em `ab.c`, compilado à parte com chamadas curtas e `-Oz`. O `painel.c` sai com as mesmas instruções da 2.13: só mudam os endereços de alguns textos, porque o linker junta os textos dos dois arquivos. Resultado: 13889 bytes. `tamanho.py` mede o código antes de montar.

Na primeira 2.14 (`4e142a7e…`) o painel inteiro foi compilado sem `-mlong-calls`, e a tela do A/B mexia na página das outras opções de Patch Settings. As duas coisas foram corrigidas na 2.14b.

Mesmos dois passos da 2.13. Resultado da 2.14b: SHA-256 `3b4ae60ec60dc7b5cc7f9a63a24bbf97c83713c62a9946685325c5f1fcba308f`. Só testado em emulador (provas do VFX, ligar e afinador iguais à 2.13, e 21 provas novas do A/B).

## 2.15: Global > Footswitch nao trava mais

A lista de funcoes das chaves na tela Footswitch (codigo das chaves da LT, em `0x80187800`) escrevia o nome de cada linha com a rotina de texto de etiqueta, mas essas linhas sao botoes. A rotina lia o campo errado do botao, tentava liberar um ponteiro de lixo e, conforme o que havia na memoria, a pedaleira congelava ao abrir a tela. O erro ja existia na 2.10. O `monta.py` agora troca essa chamada pela rotina do botao, a mesma que o firmware original usa. Tudo o mais e igual a 2.14b; a versao que o programa le passa a 215.

Mesmos dois passos. Resultado: SHA-256 `3c325ed869d18f09741395b05cc3d09cc011fc7a14890664065cfabf15ecab4d`. So testado em emulador.

A 2.15 foi confirmada na pedaleira em 30/12/2026.

## 2.16: tela de editar o A/B

Pagina 3 do FX Loop com a cadeia em tres linhas (A em cima, serie no meio, B embaixo). A ordem nova vai pela mensagem tipo 8 do proprio firmware (tabela `0x80034498`), a mesma que o programa usa. O desenho fica na sobra da area do lt-efeitos (`0x80176AC8` a `0x80176F00`, secao `.ab` no `monta.py`). SHA-256 `63838aa0f002a14562e8a6d24a3509a55ffdb96d4904e3781e0a73b430f87e2e`. Testada na pedaleira: os botoes funcionam, mas nao dava para por mais de dois blocos no B do jeito que o Pietro queria.

## 2.17: o A/B do jeito do Pietro

- Girar o PARA escolhe o bloco e nao sai mais da tela. Clicar no PARA liga o modo mover: o giro anda com o bloco na linha dele. Outro clique solta.
- Botao do meio: o bloco escolhido vai para o A (girando para cima) ou para o fim do B (para baixo).
- Botao da esquerda girado para a esquerda puxa para dentro do A/B o bloco que esta a esquerda; para a direita, devolve. O da direita faz o mesmo do outro lado.
- So o Back sai da edicao (volta para a pagina do liga/desliga).

O giro do PARA e o Back chegam pela tabela de eventos da tela de Patch Settings (`0x800DE2E8`: pares funcao, codigo; `0x0003` = giro do PARA, `0x30A02` = Back). O `monta.py` troca as duas funcoes pelas nossas, que chamam as de fabrica fora da pagina 3. Parte da cadeia (separar, tirar e por bloco) mora na secao `.ab` para caber. A versao que o programa le passa a 217.

Mesmos dois passos. Resultado: SHA-256 `2ef279720bd020eebe73c6c3a7a3d78ff9b30e1386f1bff9a67342cf4c13fef4`. So testado em emulador: 25 provas novas do A/B (`t_ab3.js`), provas do VFX e do afinador iguais a 2.15, Footswitch abre sem travar.


## 2.18: tempo global

- Com o tempo global ligado, o BPM que a pessoa deu no tap, no knob ou pelo programa continua valendo quando troca de preset, mesmo voltando ao mesmo preset. Desligado (como vem), cada preset usa o tempo gravado nele.
- Como funciona: a rotina de carregar preset (`0xA2C0`, que ja seguia para `0x8018AF41`) passa antes pelo `pn_carrega`, que marca que um preset entrou. No laco da tela (`cn_roda`), o `tg_vigia` confere por 4 passadas e, se o BPM gravado (`ST+0x26C`) for outro, repoe o ultimo pela mesma rotina que o programa usa para o tempo (`0x9E80`), e o delay sincronizado acompanha.
- A chave fica no `livre[1]` do registro de ajustes (o mesmo das cores e da tela de palco): mensagem `0x1003` versao 5, operacao 4, valor no 13o byte; a resposta traz o estado no 10o byte.
- Para caber: os comandos de efeito proprio pelo USB (`vfx_lt.h`) passam a ser compilados para ocupar menos (`minsize`). Eles nao rodam junto com o som; sobraram 544 bytes. Nada do audio mudou.
- A versao que o programa le passa a 218.

Mesmos dois passos. Resultado: SHA-256 `de516dd674356eedce3be0de8e632d85316d2f61cbe4ef39a76915cf85302643`. So testado em emulador: tempo global 13 de 13 (`t_tempo.js`), provas do VFX iguais a 2.17 (25, 28, 16, 16, 15), A/B 25 de 25, afinador ao ligar 9 de 9.

O painel inteiro passou a ser compilado com `-Oz` (menor tamanho): sobra 1,2 KB a mais de codigo. Tudo nele e tela, USB e cenas; a parte de audio da imagem fica igual byte a byte (so mudam o nosso codigo e os pontos que chamam ele). Provas no simulador: tempo global 13/13, efeitos proprios 25/28/16/16/15, A/B 25/25, afinador ao ligar 9/9, telas de cenas 40/40 e cores 120/120.
