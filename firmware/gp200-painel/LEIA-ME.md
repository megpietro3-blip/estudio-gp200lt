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

## 2.18: proteção contra sobrecarga

`protecao.h`: a mesma ideia da GP-200LT 2.3. Quando o processador passa de 95 % por 3 blocos de áudio seguidos, a pedaleira pausa pedais em vez de travar: primeiro os desligados, depois os mais caros de MOD/DLY/RVB, depois NAM, AMP e CAB por último. O VOL nunca. Corta de uma vez o que falta para ficar abaixo de 90 %. Depois de cerca de 1 s com folga, o último pedal pausado volta sozinho se couber abaixo de 85 %. Trocar de preset, de efeito ou ligar/desligar um pedal também solta os pausados.

- Mensagem `0x1003` versão 3 (4 bytes, só leitura): responde a carga do último bloco, o pico, o orçamento, os pedais pausados e o custo de cada bloco. O bit 28 das capacidades (`HELLO`) avisa os programas.
- Endereços da comum: processador dos blocos `0x8015565C` (trampolim `0x42F8` e laço principal `0x80156232`), fim da interrupção `0x2A30`, preset aberto `0x2025F37C`, efeito carregado por bloco `0x2025FBAB`, família por bloco `0x8021D7DC`.

Mesmos dois passos da 2.13. Resultado: SHA-256 `daef26c2ec4a5804f2544cf6a7be020ce4e7d3015a343a2246cc48305e3e7bed`. Só testado em emulador: som idêntico ao da 2.13 bit a bit quando nada está pausado, custo extra de cerca de 530 instruções por bloco de áudio (0,06 % do processador).
