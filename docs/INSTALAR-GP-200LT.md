# Como instalar na GP-200LT

Só para a **GP-200LT**, no Windows ou no Mac. Não use na GP-200 comum nem na GP-200 JR.

> **Experimental.** Os efeitos próprios, as cenas, a cor das luzes, o afinador novo, a tela de palco, a cadeia A/B, os knobs novos do NAM e a proteção contra travamento ainda não foram todos confirmados em pedaleira real.
>
> **Use por sua conta e risco.** Mesmo com os testes na GP-200LT do autor, cada pessoa instala e usa por conta própria, sem garantia. Nem todas as funções foram confirmadas em pedaleira real, e a versão da GP-200 comum só foi testada em emulador.

## O que baixar

| Arquivo | Onde |
|---|---|
| Firmware oficial da Valeton para a GP-200LT, **versão 1.8.0** (só essa serve) | [Site da Valeton](https://valeton.net/firmware/) |
| Programa da Valeton para a GP-200LT | [Site da Valeton](https://valeton.net/software/) |
| `GP200LT-firmware-completo.html` | [Releases](https://github.com/megpietro3-blip/estudio-gp200lt/releases) |
| `GP-200LT-Windows-<versão>.exe` ou `GP-200LT-Mac-<versão>.zip` (a mais nova) | [Releases](https://github.com/megpietro3-blip/estudio-gp200lt/releases) |

Se o firmware oficial vier num `.zip`, extraia o `.bin`.

## 1. Guarde o que é seu

1. Ligue a pedaleira no USB e exporte seus presets pelo programa da Valeton.
2. Confira se você tem no computador os arquivos das suas capturas SnapTone e dos seus IRs. A instalação pode apagar o que está na pedaleira.
3. Guarde o `.bin` oficial. É com ele que você volta ao original.

## 2. Monte o firmware

A versão mais nova é a **2.18**: tem a tela para montar a cadeia A/B na própria pedaleira e corrige o travamento ao abrir a tela **Footswitch**. **Tempo global (GP-200LT, firmware 2.18):** A versão 2.18 da LT mantém o BPM do TAP ao trocar de preset com Tempo global ligado. Desligado, cada preset usa seu BPM salvo. A GP-200 comum tem firmware 2.18 distinto, sem este recurso. **Ajustes gerais → Entrada e saída.**

Pelo Estúdio LT (2.29 ou mais novo): clique em **Firmware**, depois em **Montar o firmware 2.18** e escolha o `.bin` oficial 1.8.0. Não precisa da pedaleira ligada. Atualize o aplicativo primeiro se estiver em uma versão anterior à 2.29.

Ou pela página:

1. Abra `GP200LT-firmware-completo.html` no Chrome, no Edge ou no Brave.
2. Solte o `.bin` oficial 1.8.0 na página.
3. Espere a mensagem **Pronto** e clique em **Baixar o firmware completo**.

O arquivo baixado se chama `INSTALAR_GP-200LT_firmware-2.18.bin`. Tudo acontece no seu computador, sem enviar nada.

Quer a sua imagem na tela quando a pedaleira liga? Antes de montar, clique em **Pôr a minha imagem** na janela **Firmware** (ou em **Escolher a imagem** na página). O arquivo sai com `-minha-imagem` no nome.

Já instalou o nosso firmware de uma versão anterior? Faça os mesmos passos, sempre a partir do oficial, e instale por cima.

Já usa o ANLX v0.4.7? Pode usar [`GP200LT-para-quem-ja-tem-ANLX.html`](../firmware/GP200LT-para-quem-ja-tem-ANLX.html) e soltar nele o `.bin` do ANLX (arquivo c3c8b324). A página ANLX antiga monta a 2.17. Para a 2.18 use a base oficial 1.8.0 e o montador completo.

## 3. Instale na pedaleira

1. Feche o Estúdio LT, se estiver aberto.
2. Abra o programa da Valeton com a pedaleira no USB.
3. Vá em **Firmware Update** e escolha o `INSTALAR_GP-200LT_firmware-2.18.bin`.
4. Espere terminar. **Não desligue a pedaleira nem tire o cabo.**
5. Quando ela reiniciar, comece com o **volume baixo** e sem fone.

## 4. Confira

1. Veja se os presets, as capturas e os IRs continuam lá.
2. Toque alguns presets e troque de preset pelo footswitch.
3. As luzes dos footswitches ficam apagadas. É de propósito.

## 5. Use o Estúdio LT

1. Feche o programa da Valeton.
2. **Windows:** abra o `GP-200LT-Windows-<versão>.exe` que você baixou. Se aparecer "O Windows protegeu o computador", clique em **Mais informações** e em **Executar assim mesmo**.
   **Mac:** instale o Chrome, o Edge ou o Brave, abra o `.zip` e arraste o app para Aplicativos. Se o Mac bloquear, clique em **OK** ou **Concluído** (não mova para o Lixo), vá em **Ajustes do Sistema > Privacidade e Segurança** e clique em **Abrir Mesmo Assim**. [Mais detalhes](../README.md#pode-conter-malware-o-que-fazer).
3. Clique em **Conectar** (no Mac, permita o MIDI quando o navegador pedir) e faça um **Backup**. Ele guarda presets e ajustes gerais, não capturas, IRs nem NAMs.
4. **NAM:** importe um arquivo `.nam` A2 Lite (48 kHz) num dos 32 slots. Cada preset usa um NAM. Os seis knobs em 50 dão o som da captura.
5. **Cenas:** clique em **Criar cenas neste preset**, abra a **A**, a **B**, a **C** ou a **D**, mude o que quiser e salve. O botão **+4** cria as cenas **E** a **H**. Em **Chaves do pé**, escolha qual chave chama cada uma, ao pisar e ao segurar. [Mais detalhes](../README.md#cenas).
6. **Efeitos próprios:** clique em **Efeitos**, crie ou escolha um, ouça e clique em **Colocar na pedaleira**. Cabem 8. Em **Tirar**, o de fábrica volta. [Mais detalhes](../README.md#efeitos-próprios).
7. **Cadeia A/B:** ligue a A/B, coloque blocos nos caminhos A e B, ajuste a mistura e salve o preset.
8. **Luzes e tela de palco:** em **Ajustes**, escolha a cor da luz de cada chave e, se quiser, ligue a tela de palco. [Mais detalhes](../README.md#luz-das-chaves-afinador-e-tela-de-palco).

Com o firmware 2.17, a cadeia A/B também pode ser montada na própria pedaleira (veja abaixo). Ela fica salva no preset. Não edite esse preset pelo programa da Valeton, porque ele pode apagar a divisão. O mesmo vale para um preset com cenas.

## Cadeia A/B na pedaleira (2.17)

![Tela da cadeia A/B na GP-200LT](prints/lt-ab-pedaleira.png)

Em **Patch Settings > FX Loop**, gire o botão do meio até **A/B** para ligar. Aperte **PARA** até aparecer a cadeia em três linhas: A em cima, a série no meio e B embaixo.

1. **Girar o PARA**: escolhe o bloco.
2. **Clicar no PARA**: modo mover. Girando o PARA, o bloco anda na linha dele. Outro clique solta.
3. **Botão do meio**: para baixo, o bloco vai para o fim do B. Para cima, vai para o A.
4. **Botão da esquerda**: girando para a esquerda, puxa para o A/B o bloco que está à esquerda. Girando para a direita, devolve.
5. **Botão da direita**: girando para a direita, puxa o bloco que está à direita. Girando para a esquerda, devolve.
6. **Back**: sai da edição.

Salve o preset como de costume para guardar a cadeia.

## Se algo der errado

| Problema | O que fazer |
|---|---|
| "A pedaleira não respondeu" ao gravar um efeito `.fxlab` | Atualize o programa para a **2.9**. Não precisa trocar o firmware |
| Som ruim ou sem estéreo pelo RETURN | O RETURN é mono: use cabo TS (mono). Ligue nele a saída de um pré ou pedal, não a guitarra direto. Abaixe o volume do aparelho de fora se distorcer, e deixe reverb e delay depois do retorno |
| A página recusa o arquivo | Baixe de novo o V1.8.0 da **GP-200LT**. Outra versão ou outro modelo não serve. |
| A atualização não começa | Teste com o `.bin` oficial. Se ele também falhar, o problema é o programa, o driver ou o cabo. |
| A pedaleira parou na tela de atualização | Tente instalar o `.bin` oficial. Há relatos de falha do atualizador no Windows 11, e nesse caso ajuda usar um Windows 10 ou um Mac. |
| Um pedal parou de soar | O preset passou do limite e a pedaleira pausou esse pedal para não travar. O Estúdio LT mostra qual. Troque um pedal pesado por um mais leve ou esvazie um bloco. |
| O som falha, estala ou trava | Tire pedais do preset. Se continuar, volte ao original. |
| O CTRL 5, 6, 7 ou 8 não faz nada na chave | A pedaleira está com o firmware 2.7 ou anterior, que só aceita os CTRL 1 a 4 nas chaves. Monte e instale o 2.18. |
| O programa diz que as cenas precisam do firmware novo | A pedaleira está com outro firmware. Monte e instale o da versão 2.18. |
| Não aparece o botão **+4** nas cenas | A pedaleira está com um firmware anterior ao 2.11, que só tem 4 cenas. Monte e instale o 2.18. |
| O programa diz que a pedaleira não aceita efeitos próprios | Ela está com um firmware anterior ao 2.5. Monte e instale o 2.18. |
| O Estúdio LT não conecta | Feche o programa da Valeton e clique em **Conectar** de novo. |

**Para voltar ao original:** instale o `.bin` oficial V1.8.0 pelo mesmo caminho do passo 3. Os NAMs, a cadeia A/B, as cenas, os efeitos próprios e os SnapTones extras deixam de funcionar.
