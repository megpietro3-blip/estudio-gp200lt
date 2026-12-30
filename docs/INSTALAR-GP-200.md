# Como instalar na GP-200 comum

Só para a **GP-200 comum**, no Windows ou no Mac. Não use na GP-200LT nem na GP-200 JR. Para a LT, veja [este outro guia](INSTALAR-GP-200LT.md).

> **Experimental.** O Gain e o Volume novos do NAM só foram testados em emulador, não numa pedaleira real. Cada pessoa instala por sua conta e risco, sem garantia.

## O que este firmware muda

Ele é feito em cima do [Custom 0.8.4 R1 do Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS), que trouxe NAM, cadeia A/B, cenas e blocos livres. O que é nosso são os knobs do NAM:

| Knob | O que faz |
|---|---|
| **Gain** | Muda a distorção. O volume é compensado, então o som não dá um pulo. Acima de 50, também aperta o grave e destaca o médio, como um amp com mais ganho |
| **Volume** | Só o volume. Em 0, silêncio |
| **Bass, Middle, Treble** | Graves, médios e agudos, depois do amp |

Com tudo em 50, o som é exatamente o da captura.

Desde a 2.8, o NAM, o CAB, o IR e a parte fixa da cadeia fazem as mesmas contas com menos trabalho em volta. O som é o mesmo e cabem mais efeitos ligados juntos.

Desde a 2.11, dá para escolher a cor da luz de cada chave (ou sem luz), o afinador é maior e mais fácil de ler, e há uma tela de palco com o nome do preset bem grande, que só aparece se você ligar em **Ajustes**.

Desde a 2.18, a pedaleira se protege quando há efeitos demais ligados: em vez de travar, ela pausa os pedais mais pesados (primeiro os desligados, depois modulação, delay e reverb, e o AMP e o CAB por último; o VOL nunca). Cerca de 1 segundo depois de a carga cair, o pedal volta sozinho. Trocar de preset ou de efeito também solta os pausados. Com o programa 2.20 ou mais novo, a barra **Processador** mostra a carga medida pela pedaleira e marca os pedais pausados.

> **A 2.18 só foi testada em emulador.** Ninguém instalou ainda numa GP-200 comum de verdade. Se algo estranhar, volte para a 2.13 (veja no fim deste guia).

## 1. Guarde o que é seu

1. Ligue a pedaleira no USB e exporte seus presets pelo programa da Valeton.
2. Confira se você tem no computador os arquivos dos seus NAMs, SnapTones e IRs. A instalação pode apagar o que está na pedaleira, e os 32 slots de NAM vêm vazios.
3. Baixe o firmware oficial da **GP-200 comum, versão 1.8.0**, no [site da Valeton](https://valeton.net/firmware/). Só essa versão serve. Se vier num `.zip`, extraia o `.bin`. Guarde-o: é com ele que você volta ao original. O firmware montado já sai na versão **1.8.2**, a mais recente da Valeton; o 1.8.0 é só o arquivo de partida.

## 2. Monte o firmware

Pelo Estúdio GP-200: clique em **Firmware**, depois em **Montar o firmware 2.18** e escolha o `.bin` oficial. Não precisa da pedaleira ligada.

Ou pela página `GP200-firmware-ganho-volume.html`, que está em [Releases](https://github.com/megpietro3-blip/estudio-gp200lt/releases): abra no Chrome, no Edge ou no Brave, solte o `.bin` oficial, espere **Pronto** e baixe.

O arquivo se chama `INSTALAR_GP-200_firmware-2.18.bin`. Tudo acontece no seu computador, sem enviar nada.

Quer a sua imagem na tela quando a pedaleira liga? Antes de montar, clique em **Pôr a minha imagem** na janela **Firmware** (ou em **Escolher a imagem** na página). O arquivo sai com `-minha-imagem` no nome.

## 3. Instale na pedaleira

1. Feche o Estúdio GP-200.
2. Abra o programa da Valeton com a pedaleira no USB.
3. Vá em **Firmware Update** e escolha o `INSTALAR_GP-200_firmware-2.18.bin`.
4. Espere terminar. **Não desligue a pedaleira nem tire o cabo.**
5. Quando ela reiniciar, comece com o **volume baixo** e sem fone.

## 4. Importe os NAMs

1. Feche o programa da Valeton, abra o Estúdio GP-200 e clique em **Conectar**.
2. Clique em **NAM** e em **Importar**. O programa ouve a captura em vários níveis e calibra o Gain para ela. Leva alguns segundos.
3. Um NAM importado por outro programa também toca, mas o Gain usa uma curva genérica. Importe de novo para calibrar.

**Já usava o Custom do Goaltoday?** Presets com Input ou Output fora do 50 vão soar diferente, porque os knobs mudaram. Ajuste-os de novo.

## Se algo der errado

| Problema | O que fazer |
|---|---|
| "A pedaleira não respondeu" ao gravar um efeito `.fxlab` | Atualize o programa para a **2.9**. Não precisa trocar o firmware |
| Som ruim ou sem estéreo pelo RETURN | O RETURN é mono: use cabo TS (mono). Ligue nele a saída de um pré ou pedal, não a guitarra direto. Abaixe o volume do aparelho de fora se distorcer, e deixe reverb e delay depois do retorno |
| O programa ou a página recusa o arquivo | Baixe de novo o V1.8.0 da **GP-200 comum**. Outra versão, outro modelo ou um firmware já modificado não serve. |
| Os knobs do NAM ainda se chamam Input e Output | A pedaleira está com outro firmware. Confira no botão **Firmware**. |
| A pedaleira parou na tela de atualização | Tente instalar o `.bin` oficial. Se falhar no Windows 11, tente num Windows 10 ou num Mac. |
| O som falha, estala ou trava | Tire pedais do preset. Se continuar, volte ao original. |

**Para voltar ao original:** instale o `.bin` oficial V1.8.0 pelo mesmo caminho do passo 3.

## Voltar para a 2.13

O programa 2.20 monta só a 2.18. Para voltar:

1. Baixe o programa **2.19** em [Releases](https://github.com/megpietro3-blip/estudio-gp200lt/releases/tag/v2.19) e use o botão **Firmware** dele para montar a 2.13 com o mesmo `.bin` oficial 1.8.0.
2. Instale o `INSTALAR_GP-200_firmware-2.13.bin` pelo programa da Valeton, como acima.

Ou instale o firmware oficial 1.8.0 da Valeton para voltar ao original.
