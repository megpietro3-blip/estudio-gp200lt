# Estúdio GP-200 / GP-200LT

**Windows sem assinatura digital.** Confira o SHA-256 antes de abrir. Se houver alerta de segurança, interrompa e informe no Discord. Uso por sua conta e risco.

Editores não oficiais para as pedaleiras GP-200 e GP-200LT, no Windows e no Mac. Editam presets, importam capturas NAM, controlam a cadeia paralela A/B e criam timbres e efeitos com IA, de graça.

**Idiomas:** Português · [English](https://github.com/megpietro3-blip/gp200lt-studio) · [Español](https://github.com/megpietro3-blip/estudio-gp200lt-es)

**Comunidade** · [Discord](https://discord.gg/8e6azmEMV) · [Instagram @gp200.studio](https://www.instagram.com/gp200.studio/) · [Fluxer](https://fluxer.gg/CzT1NcuO) — Tire dúvidas por voz, troque presets e acompanhe as atualizações de cada modelo.

**Versões atuais** · App 2.32 · GP-200LT firmware 2.18.

**Destaques** · Cenas, cadeia A/B, NAM/IR/SnapTone, TONE3000 via Criar/Importar na LT, efeitos VFX e IA de timbres. A versão 2.32 permite arrastar presets com Desfazer e escolher a cor do LED por função.

![GP-200LT · Editor](docs/prints/lt-conectada-editor.jpg)

![GP-200LT · Studio](docs/prints/lt-conectada-estudio.jpg)

Captura real da GP-200LT conectada no app 2.30, com a janela inteira. Os downloads são da versão 2.32.

## Baixe o seu

| Sua pedaleira | Windows | Mac |
|---|---|---|
| **GP-200** (comum) | [GP-200-Windows-2.32.exe](https://github.com/megpietro3-blip/estudio-gp200lt/releases/download/v2.32/GP-200-Windows-2.32.exe) | [GP-200-Mac-2.32.zip](https://github.com/megpietro3-blip/estudio-gp200lt/releases/download/v2.32/GP-200-Mac-2.32.zip) |
| **GP-200LT** | [GP-200LT-Windows-2.32.exe](https://github.com/megpietro3-blip/estudio-gp200lt/releases/download/v2.32/GP-200LT-Windows-2.32.exe) | [GP-200LT-Mac-2.32.zip](https://github.com/megpietro3-blip/estudio-gp200lt/releases/download/v2.32/GP-200LT-Mac-2.32.zip) |

Os quatro arquivos estão em **[Releases](https://github.com/megpietro3-blip/estudio-gp200lt/releases/latest)**.

Cada programa serve só para a sua pedaleira e recusa a outra. Nenhum serve na GP-200 JR.

> **Use por sua conta e risco.** Mesmo com os testes na GP-200LT do autor, cada pessoa instala e usa por conta própria, sem garantia. Nem todas as funções foram confirmadas em pedaleira real, e a versão da GP-200 comum só foi testada em emulador.
>
> Editor não oficial, sem vínculo com a Valeton. Faça backup antes de gravar firmware. Use apenas arquivos do modelo correto. Arquivos da GP-200 e da GP-200LT não são intercambiáveis.

## O que faz

- **IA de timbres**: descreva o som, uma música ou um guitarrista, e ela monta o preset. [Como usar](#ia).
- **Efeitos próprios**: peça um delay, um reverb, um compressor ou o que imaginar. A IA cria um efeito novo, você ouve no computador e coloca na pedaleira. [Como usar](#efeitos-próprios).
- **Copiar um som**: copia um plugin, um pedal ou um aparelho para dentro da pedaleira e mostra a nota de semelhança. [Como usar](#copiar-um-som).
- **Criar/Importar** (GP-200LT): escolha o bloco e peça o som pelo nome, descrevendo, por arquivo ou por link. Busca capturas NAM e IRs no TONE3000, lê qualquer arquivo pelo conteúdo e confere autor, licença e slot antes de gravar. Converte presets do Helix (`.hlx`) para os blocos da pedaleira, mostrando o que ficou igual, parecido ou de fora.
- **Equipamentos em 3D**: cada pedal, amp e caixa aparece como um equipamento de verdade, com animação ao trocar. Os knobs do desenho também giram. Em computador fraco, desligue no botão **?**.
- **Cores do seu jeito**: roxo, azul-marinho, preto, branco, vinho, rosa, dourado, o original ou qualquer cor que você escolher. [Como trocar](#cores).
- **Pedais novos**: dez pedais nossos guardados no programa, entre eles um oitavador e um delay analógico escuro. Você instala só os que quiser. [Como usar](#pedais-novos).
- **Looper**: um painel para gravar, sobrepor e tocar o looper da pedaleira. [Como usar](#looper).
- **Estúdio com banda** (Windows): grave, toque por cima e misture faixas. O programa acha o andamento, o tom e os acordes do que você gravou e cria bateria, baixo, teclado e ideias de riff com tablatura, em 10 estilos.
- **Copiar som de uma música**: escolha um trecho, e o programa monta um preset parecido e acerta o equalizador ouvindo você tocar.
- **Volume igual**: mede cada preset enquanto você toca e deixa todos na mesma altura.
- **Modo show**: toca a sua base e troca presets e cenas sozinho, na hora marcada. [Como usar](#modo-show).
- **Preset completo**: um arquivo só, com o preset, as cenas, os NAMs, os IRs, as capturas e os efeitos próprios que ele usa.
- Edita presets ao vivo: troca modelos, gira knobs, liga e desliga blocos, muda a ordem.
- Coloca qualquer tipo de efeito em qualquer bloco, ou deixa o bloco vazio.
- **Cenas**: vários sons no mesmo preset. Você escolhe quais pedais ligam, quais knobs mudam e qual chave do pé chama cada cena. [Como usar](#cenas).
- **Tempo global** (GP-200LT, firmware 2.18): o BPM do TAP continua ao trocar de preset. **Ajustes gerais → Entrada e saída**.
- **Reorganizar presets arrastando**: solte no meio para trocar dois de lugar, ou na borda para inserir empurrando os do meio. Nada é sobrescrito, e dá para desfazer.
- **Cor do LED pela função**: escolha a cor por boost, ambiência, modulação e outras funções, com prévia chave a chave.
- **Limpar patch, CTRL com o efeito real e FX loop arrastável** na cadeia.
- **Luz de cada chave, afinador maior e tela de palco** com o nome do preset bem grande. [Como usar](#luz-das-chaves-afinador-e-tela-de-palco).
- **Imagem ao ligar**: ponha a sua foto, um desenho ou o nome da banda na tela que aparece quando a pedaleira liga. [Como usar](#imagem-ao-ligar).
- **Cadeia A/B**: dois caminhos paralelos com mistura, pan, polaridade e atraso. Na GP-200LT com o firmware 2.17 ou mais novo (atual: 2.18), dá para montar a cadeia na própria pedaleira, sem o computador. [Como usar](docs/INSTALAR-GP-200LT.md#cadeia-ab-na-pedaleira-217).
- **NAM**: importa arquivos `.nam` A2 Lite (48 kHz, 1.871 pesos) em 32 slots.
- Importa IR `.wav` e capturas SnapTone.
- **Atualização pelo próprio programa**: quando sai versão nova, ele avisa e você clica em Atualizar. [Como funciona](#atualizar).
- **Medidor de volume**: mostra o que entra da guitarra e o que sai da pedaleira, e avisa quando estoura. Precisa do firmware 2.12.
- **Medidor de processador** na GP-200LT: mostra quanto o preset pesa e quais pedais foram pausados para o som não travar.
- Ajustes gerais: entrada e saída, USB, MIDI, EQ global, chaves e pedais externos.
- Backup e restauração de presets, abrir e exportar `.prst`.
- O preset que você substitui fica guardado no computador: **Backup > Presets substituídos…** (os últimos 300, sem as cenas).
- Filtro de segurança: só saem para a pedaleira as mensagens de uma lista fechada.

Cenas, NAM, cadeia A/B, efeitos próprios, imagem ao ligar e troca livre de tipo de bloco **precisam de um firmware modificado**. No original eles não funcionam.

## Cores

![Menu de cores](docs/prints/cores.png)

Clique no botão redondo ao lado do **?** e escolha. O programa lembra da sua escolha. **Outra cor…** monta o visual inteiro a partir de qualquer cor.

## Firmware

**Tempo global (GP-200LT, firmware 2.18):** A versão 2.18 da LT mantém o BPM do TAP ao trocar de preset com Tempo global ligado. Desligado, cada preset usa seu BPM salvo. A GP-200 comum tem firmware 2.18 distinto, sem este recurso. **Ajustes gerais → Entrada e saída.**


| Pedaleira | Firmware |
|---|---|
| **GP-200LT** | O nosso, montado no seu computador a partir do **1.8.0 oficial da Valeton**. [Passo a passo](docs/INSTALAR-GP-200LT.md) |
| **GP-200** (comum) | O nosso, com Ganho e Volume no NAM, também montado a partir do **1.8.0 oficial**. [Passo a passo](docs/INSTALAR-GP-200.md) |

**Em resumo, nas duas:** baixe o firmware oficial **versão 1.8.0** da sua pedaleira no [site da Valeton](https://valeton.net/firmware/), clique em **Firmware** no nosso programa, escolha **Montar o firmware**, abra o arquivo oficial e instale o `.bin` que ele gerar pelo programa da Valeton. As páginas `GP200LT-firmware-completo.html` e `GP200-firmware-ganho-volume.html` fazem o mesmo. Nenhuma outra versão serve. O `.bin` pronto não é distribuído.

O da **GP-200 comum** é feito em cima do [Custom 0.8.4 R1 do Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS): 32 slots de NAM, cadeia A/B, até 8 cenas e qualquer efeito em qualquer bloco. A diferença está no NAM: no lugar de Input e Output há **Gain** e **Volume**. O Gain muda a distorção e o corpo do som sem pular o volume, com uma curva medida em cada captura. O programa também funciona com o firmware do Goaltoday, com os knobs dele.

O da **GP-200LT** traz lugar para 8 efeitos próprios, até 8 cenas, cadeia A/B, 32 slots de NAM com seis knobs calibrados pela captura, 12 SnapTones de AMP e 5 de DST, qualquer efeito em qualquer bloco, troca de preset pelo footswitch e luzes dos footswitches apagadas até você escolher a cor.

**Já tinha o nosso firmware na GP-200LT?** Monte e instale o da **2.18** pelo botão **Firmware** do programa (2.30 ou mais novo) ou pela [página](firmware/GP200LT-firmware-completo.html): ele traz a tela para montar a cadeia A/B na própria pedaleira ([como usar](docs/INSTALAR-GP-200LT.md#cadeia-ab-na-pedaleira-217)) e corrige o travamento ao abrir a tela Footswitch. Desde a 2.13: cada chave muda só a própria cor e o afinador na chave funciona logo ao ligar, além do SnapTone bem mais leve e medidor de volume, além das 8 cenas, das luzes das chaves, do afinador e da tela de palco que vêm desde a 2.11. Os CTRL 5 a 8 nas chaves vêm desde a 2.10. O som é o mesmo do 2.7. O programa novo também funciona com o da 2.11, o da 2.10, o da 2.7, o da 2.5 e o da 2.3 (este sem efeitos próprios), sem as novidades. Os da 2.1 e da 2.2 também não têm a proteção contra travamento nem o alinhamento do NAM na cadeia A/B.

**Já tinha o nosso firmware na GP-200 comum?** Monte e instale o da **2.18** pelo botão **Firmware** do programa (2.20 ou mais novo): com efeitos demais, a pedaleira pausa os mais pesados em vez de travar, e o programa mostra a carga real. Só foi testada em emulador ([como voltar para a 2.13](docs/INSTALAR-GP-200.md#voltar-para-a-213)). Desde a 2.13: aceita pedais no formato `.vfx`, além do SnapTone bem mais leve e medidor de volume, além das luzes das chaves, do afinador e da tela de palco que vêm desde a 2.11. O som é o mesmo do 2.8. O programa novo também funciona com o da 2.11, o da 2.8 e o da 2.4.

### Luz das chaves, afinador e tela de palco

Precisam do firmware 2.11 ou mais novo, nas duas pedaleiras.

![Afinador e tela de palco](docs/prints/afinador-e-palco.png)

- **Luz de cada chave:** em **Ajustes**, na página das chaves, escolha a cor de cada uma, ou **Apagada**. Na GP-200LT todas continuam apagadas até você escolher.
- **Afinador:** abre do mesmo jeito de sempre, com um desenho maior e mais fácil de ler.
- **Tela de palco:** mostra o nome do preset bem grande, para ler em pé. Vem desligada. Para usar, ligue em **Ajustes**, na página **Entrada e saída**.

### Imagem ao ligar

![Imagem ao ligar](docs/prints/imagem-ao-ligar.png)

1. Clique em **Firmware** e em **Pôr a minha imagem**.
2. Escolha uma foto ou desenho, ajuste o zoom e arraste para posicionar. Se quiser, escreva um texto. A prévia já mostra como fica na pedaleira.
3. Clique em **Guardar e montar o firmware** e abra o `.bin` oficial **1.8.0**. Também serve o nosso firmware atual já montado.
4. Instale o arquivo gerado pelo programa da Valeton.

A imagem fica dentro do firmware, por isso trocar a imagem pede instalar o firmware de novo. Nada mais muda nele. GIF animado vira imagem parada. Para voltar à padrão, clique em **Voltar à imagem padrão** e monte de novo a partir do oficial. As páginas de firmware têm a mesma opção.

### Muitos pedais ao mesmo tempo (GP-200LT)

A pedaleira tem um limite de processamento, e um NAM sozinho usa cerca de metade dele. Com o firmware 2.3 ou mais novo, quando o preset passa do limite, a pedaleira pausa pedais até caber, em vez de travar. Primeiro saem os que já estão desligados, depois modulação, delay e reverb. O AMP, o NAM e o CAB são os últimos, e o VOL nunca sai.

O programa mostra a carga e o nome do que foi pausado. Para trazer de volta, troque um pedal pesado por um mais leve ou deixe um bloco vazio.

### NAM junto com um AMP na cadeia A/B (GP-200LT)

O NAM responde um pouco depois dos amps comuns. Somados sem correção, o som fica oco. Ao ligar a A/B com um NAM em um dos caminhos, o programa ajusta o atraso sozinho. O botão **Alinhar** refaz esse ajuste. Se o NAM estiver mais baixo que o amp, suba o Volume dele ou mude a mistura.

## Cenas

Uma cena é um som diferente dentro do mesmo preset. Na troca, a pedaleira só liga, desliga e gira o que você escolheu.

1. Monte o som normal do preset. Ele é a **Base**.
2. Na faixa **CENAS**, embaixo da cadeia, clique em **Criar cenas neste preset**.
3. Clique em **A** e ligue, desligue ou gire o que quiser. Isso fica só na cena A. Repita em **B**, **C** e **D**. Quer mais? Clique em **+4** para ter também **E**, **F**, **G** e **H**.
4. Para ver tudo junto, clique em **Escolher pedais e knobs**: uma tabela com os pedais e os knobs de cada cena. Em laranja, o que é diferente da Base.
5. Em **Chaves do pé**, escolha qual chave chama cada cena.
6. Clique em **Salvar**. Sem isso as cenas se perdem ao trocar de preset.

| Pedaleira | Cenas por preset | Precisa de |
|---|---|---|
| **GP-200LT** | até 8 | nosso firmware 2.11 ou mais novo (4 cenas da 2.2 à 2.10) |
| **GP-200** (comum) | até 8 | nosso firmware, ou Custom 0.8.4 do Goaltoday (4 no 0.8.2) |

Bom saber:

- Por padrão, os modelos são os mesmos em todas as cenas. Para usar outro amp, caixa ou efeito em uma cena, abra **Escolher pedais e knobs**, clique no pedal e em **+ outro modelo**. Só acontece se você pedir. O segundo modelo ocupa outro bloco da cadeia e gasta processador.
- A ordem dos pedais e a cadeia A/B são iguais em todas as cenas. Mude-as na Base.
- O espaço é limitado. Se houver knobs diferentes demais, o programa avisa e não grava.
- O knob ligado ao pedal de expressão segue a posição do pedal, não a cena.
- Na GP-200LT, pisar de novo na chave da cena aberta volta para a Base. Espere um instante entre uma cena e outra.

## IA

Clique em **IA**, escreva o som que você quer e clique em **Criar timbre**. Peça mudanças, como "menos agudo", até gostar, e depois em **Usar este timbre**. Ele entra no preset aberto, sem gravar: é um ponto de partida para acertar de ouvido.

- Não precisa de conta nem de chave. A cota grátis do dia é dividida entre todos e volta às 21h (horário de Brasília).
- Se a cota acabar, dá para usar uma chave grátis sua, do Google, em **Opções da IA**.
- O que você escreve vai pela internet para o nosso servidor e para o modelo de IA, os dois na Cloudflare. O servidor não guarda os pedidos. Não escreva dados pessoais.
- Em **Copiar som**, a música não sai do seu computador. Só as medidas do som (graves, brilho, distorção) e o nome que você escrever vão para a IA.

## Efeitos próprios

1. Clique em **Efeitos** e descreva o que quer, ou escolha um dos prontos.
2. Clique em **Ouvir**. O som é feito com o mesmo cálculo que vai para a pedaleira. Também dá para ouvir num áudio seu.
3. Gire os controles ou peça mudanças.
4. Clique em **Colocar na pedaleira** e escolha um lugar. O efeito de fábrica desse lugar sai enquanto o seu estiver lá.
5. Escolha **Pôr no preset aberto** e salve o preset.

| Pedaleira | Precisa de | Para tirar |
|---|---|---|
| **GP-200LT** | nosso firmware **2.5** ou mais novo | botão **Tirar**: o de fábrica volta na hora. Cabem 8 |
| **GP-200** (comum) | nosso firmware **2.4** ou mais novo, ou Custom 0.8.4 do Goaltoday | instalar o firmware de novo |

A pedaleira não roda uma IA. A IA escolhe e liga as peças do efeito, e o programa monta o arquivo e confere os limites antes de enviar.

### Pedais novos

![Pedais novos](docs/prints/pedais-novos.png)

Ficam na janela **Efeitos**, na aba **Pedais novos**. Os pedais de fábrica não mudam: um novo só entra na pedaleira se você clicar em **Instalar** e escolher qual ele substitui.

- **Distorção, overdrive e fuzz:** Serra Sueca, Metal Cavado, Ouro Velho, Pelúcia, Faísca e Fuzz Oitavado.
- **Oitavador:** uma e duas oitavas abaixo da guitarra. No modo 0 aceita acordes.
- **Breu:** delay analógico escuro. As repetições perdem brilho e ficam atrás do que você toca. Com Tail em 1, elas terminam de soar depois que você desliga o pedal.
- **Modulação:** Coro Dimensão e Caixa Giratória.

Clique em **Ouvir e ajustar** para testar no computador antes. Precisam do mesmo firmware dos efeitos próprios.

## Copiar um som

Em **Efeitos > Copiar um som**:

- **Plugin** (Windows, VST ou VST3 de 64 bits): clique em **Escolher plugin**, ajuste o som na janela dele e clique em **Copiar**. Precisa do `.exe` 2.16 ou mais novo.
- **Pedal ou aparelho**: guarde o áudio de teste, toque ele inteiro pelo aparelho, grave a volta e abra a gravação. No Mac, use este caminho para os plugins também.
- **Só o nome**: a IA cria um efeito no estilo do que você escreveu.

O programa mostra uma nota de 0 a 100 e deixa comparar com o original. Copie um efeito por vez. VST é marca da Steinberg.

## Looper

![Looper](docs/prints/looper.png)

Clique em **Looper**, ao lado da bateria. O painel controla o looper que já existe na pedaleira: gravar, sobrepor, tocar, parar, apagar, metade da velocidade e ao contrário. Também escolhe se o loop entra antes ou depois dos efeitos.

- Não precisa de firmware novo.
- A pedaleira não conta ao programa o que o looper está fazendo. Se você usar o pé e a tela ao mesmo tempo, o painel pode mostrar outra coisa.

## Desfazer e deixar a cadeia leve

![Botões de desfazer e peso de cada bloco](docs/prints/desfazer-e-peso.png)

- **Desfazer** e **Refazer** (Ctrl+Z e Ctrl+Y) andam pelas mudanças do preset aberto, passo a passo.
- **Como estava** volta o preset ao que está gravado na pedaleira.
- Cada bloco mostra quanto usa do processador. Na **GP-200LT** o número vem da pedaleira. Na **GP-200** comum é uma estimativa (por isso o `~`): o valor real aparece na tela dela.
- Na **GP-200LT**, na janela **Efeitos** há **Voltar tudo ao de fábrica** e, se você criou efeitos em uma versão antiga, **Deixar mais leves**.

## Modo show

1. Clique em **Modo show** e adicione as suas bases (backing tracks).
2. Toque a música e clique em **Marcar neste ponto** onde o som deve mudar, escolhendo o preset ou a cena.
3. Escolha por onde a base sai. Pode ser a própria pedaleira, pelo USB.
4. Clique em **Tocar**. Barra de espaço toca e para.

As trocas saem um pouco antes, para compensar o tempo da pedaleira. Ajuste em **Adiantar as trocas**. As músicas ficam só no seu computador.

## Como usar

### Windows

1. Use o Windows 10 ou 11 com Edge ou Chrome.
2. Feche o programa da Valeton e ligue a pedaleira no USB.
3. Abra o `.exe`, clique em **Conectar** e faça um **Backup**.

O `.exe` não é assinado, então o Windows pode mostrar um aviso. [Veja o que fazer](#pode-conter-malware-o-que-fazer).

### Mac

1. Instale o Chrome, o Edge ou o Brave. O Safari não conversa com a pedaleira.
2. Abra o `.zip` e arraste o app para Aplicativos.
3. O app não é assinado pela Apple e o Mac vai bloquear na primeira vez. [Veja o que fazer](#pode-conter-malware-o-que-fazer).
4. Feche o programa da Valeton, ligue a pedaleira no USB, clique em **Conectar**, permita o MIDI e faça um **Backup**.

Se o app não abrir, abra o arquivo `Se o app nao abrir - ….html`, que vem no mesmo `.zip`, no Chrome, Edge ou Brave.

### Atualizar

São duas coisas separadas: o **programa**, que fica no computador, e o **firmware**, que fica dentro da pedaleira.

**Programa.** Quando abre, ele procura versão nova aqui no GitHub. Se houver, aparece **Atualizar para…** (no Mac, uma janela pergunta). Você decide, e nada é instalado sem o seu sim.

- **Windows, a partir da 2.18:** o botão baixa o programa inteiro, confere e abre de novo sozinho. Quem está na 2.17 ou mais antiga baixa o `.exe` novo aqui uma última vez e usa no lugar do antigo. Seus presets e ajustes ficam.
- **Mac, a partir da 2.3:** atualiza pelo programa. Quem tem a 2.2 ou mais antiga baixa à mão uma vez.
- O arquivo baixado é conferido antes de ser usado. No Windows, se a versão nova não abrir direito, o programa volta para a original.
- Sem internet, ele abre normalmente. A consulta não envia nada seu nem da pedaleira. Só a IA envia algo, e só quando você pede: [o que ela envia](#ia).
- Às vezes uma versão vai precisar do programa inteiro novo. Nesse caso ele manda você para esta página.

**Firmware.** Nunca muda sozinho. Cada programa novo já sabe montar o firmware mais novo, então atualize o programa primeiro.

![Janela Firmware](docs/prints/firmware-montar.png)

1. Clique em **Firmware**. Na GP-200LT conectada, a janela diz qual versão ela tem e o que muda na nova.
2. Clique em **Montar o firmware** e abra o firmware oficial **V1.8.0** da Valeton. O programa monta o nosso no computador e guarda o `.bin` em Downloads.
3. Faça um **Backup** e instale o `.bin` pelo programa da Valeton, em **Firmware Update**.

Quem não quiser trocar continua usando o programa com o firmware que já tem.

### O que o backup guarda

Os 256 presets e os ajustes gerais. IR, NAM, SnapTone e efeitos próprios ficam de fora. Para guardar um som inteiro, use **Preset completo**.

As **cenas** também ficam de fora. Restaurar um backup ou desfazer uma gravação apaga as cenas daquele slot. Salvar em outro slot leva as cenas junto.

## "Pode conter malware": o que fazer

Esse aviso aparece porque o programa não é assinado: a assinatura da Apple e a da Microsoft são pagas, e este é um projeto gratuito de fã. Ele não quer dizer que um vírus foi encontrado, só que a Apple ou a Microsoft não conhecem o programa. O código está todo aberto aqui, para quem quiser conferir. Baixe **somente desta página**.

### No Mac

A mensagem diz que o app **não foi aberto** e que a Apple não pôde verificar se ele contém malware.

1. Clique em **OK** ou **Concluído**. **Não** clique em "Mover para o Lixo".
2. Abra o menu **Apple** (a maçã no canto da tela) e entre em **Ajustes do Sistema**.
3. Clique em **Privacidade e Segurança** e role até a parte **Segurança**.
4. Ao lado do nome do app, clique em **Abrir Mesmo Assim**.
5. Digite a senha do seu Mac ou use o Touch ID e confirme em **Abrir Mesmo Assim**.

Só é preciso fazer isso na primeira vez. O botão some cerca de uma hora depois da tentativa: se ele não estiver lá, tente abrir o app de novo e volte aos Ajustes.

### No Windows

Se aparecer a tela azul **"O Windows protegeu o computador"**:

1. Clique em **Mais informações**.
2. Clique em **Executar assim mesmo**.

Se o navegador segurar o download, abra a lista de downloads e escolha **Manter**.

**Nunca desligue o antivírus para usar o programa.** Se o antivírus apagar o arquivo ou apontar um vírus pelo nome, não force: abra uma issue com o print do aviso, o nome do antivírus e a versão do arquivo. Nós mandamos o arquivo para o fabricante do antivírus analisar.

### Conferir se o arquivo é o certo

A versão 2.32 informa o **SHA-256** de cada download no campo **digest** da [release no GitHub](https://api.github.com/repos/megpietro3-blip/estudio-gp200lt/releases/tags/v2.32).

- **Windows:** abra o PowerShell na pasta de downloads e digite `Get-FileHash .\GP-200LT-Windows-2.32.exe` (com o nome do seu arquivo).
- **Mac:** abra o Terminal e digite `shasum -a 256 ~/Downloads/GP-200LT-Mac-2.32.zip`.

Compare o número com o valor após sha256: no campo digest do arquivo. Se for diferente, apague o arquivo e baixe de novo desta página.

### Windows 11 não encontra a pedaleira

1. Feche o programa da Valeton: só um programa de cada vez fala com a pedaleira.
2. Ligue o cabo direto no computador, sem hub, e clique em **Conectar** de novo.
3. Se não conectar, clique em **Diagnóstico de conexão**, embaixo, e mande o texto numa issue.

Enquanto corrigimos, um jeito provisório que funcionou para um usuário: clique com o botão direito no `.exe`, **Propriedades** > **Compatibilidade** e marque **Executar este programa em modo de compatibilidade para Windows 10**.

## Telas

As fotos foram feitas com uma pedaleira simulada.

| IA de timbres | Efeito criado com a IA |
|---|---|
| ![IA de timbres](docs/prints/ia-timbre.png) | ![Efeito próprio](docs/prints/ia-efeito.png) |

| Modo show | Copiar som |
|---|---|
| ![Modo show](docs/prints/modo-show.png) | ![Copiar som](docs/prints/copiar-som.png) |

| Pedal em 3D | Delay de fita |
|---|---|
| ![Pedal em 3D](docs/prints/gp200-3d-drive.png) | ![Delay de fita](docs/prints/gp200-3d-delay.png) |

### GP-200LT

Tela inicial:

![Tela inicial](docs/prints/lt-inicio.png)

Cenas, com os pedais e knobs de cada uma:

![Cenas](docs/prints/lt-cenas.png)

Cadeia dupla de sinal (A/B):

![Cadeia dupla A/B](docs/prints/lt-ab.png)

| NAM (32 slots) | SnapTone |
|---|---|
| ![NAM](docs/prints/lt-nam.png) | ![SnapTone](docs/prints/lt-snaptone.png) |

Ajustes gerais:

![Ajustes gerais](docs/prints/lt-ajustes.png)

### GP-200 comum

Tela inicial:

![Tela inicial](docs/prints/gp200-inicio.png)

Cenas, com os pedais e knobs de cada uma:

![Cenas](docs/prints/gp200-cenas.png)

Cadeia dupla de sinal (A/B):

![Cadeia dupla A/B](docs/prints/gp200-ab.png)

| NAM (32 slots) | SnapTone |
|---|---|
| ![NAM](docs/prints/gp200-nam.png) | ![SnapTone](docs/prints/gp200-snaptone.png) |

Ajustes gerais:

![Ajustes gerais](docs/prints/gp200-ajustes.png)

## Estado

Os testes automáticos usam pedaleira simulada e o firmware em emulador. Ainda falta confirmar tudo isto em pedaleiras reais:

- os efeitos próprios, os pedais novos, o looper pelo programa e a troca de modelo por cena, nas duas pedaleiras;
- Volume igual, Copiar som e Modo show, com o som e o tempo de uma pedaleira de verdade;
- as cenas, a cor das luzes, o afinador novo e a tela de palco, nas duas pedaleiras;
- a proteção contra travamento e o alinhamento do NAM da versão 2.3;
- a cadeia A/B e os knobs novos do NAM na GP-200LT;
- a comunicação com a GP-200 comum, e o Gain e o Volume do nosso firmware para ela;
- o programa da GP-200LT num Mac;
- o `.prst` exportado, aberto no editor oficial.

## Compilar

Windows (gera os dois `.exe` em `dist`, só com o compilador que já vem no sistema):

```powershell
.\build.ps1
```

Mac (gera os dois `.zip` em `dist`; precisa de Python 3 com Pillow):

```
python mac/build.py
```

Os testes que usam o emulador precisam de um firmware, e os de `gp200/test/` precisam da especificação do firmware Custom em `gp200/ref/spec/`. Nenhum dos dois está incluído.

### Outros idiomas

As versões em inglês e espanhol saem deste mesmo código. Os textos traduzidos ficam em `idiomas/`:

```
node --expose-internals idiomas/gera.js en pasta-de-saida
```

## Pastas

| Pasta | Conteúdo |
|---|---|
| `src/`, `test/` | GP-200LT: tela, lógica e testes |
| `gp200/` | GP-200 comum: tela, lógica e testes |
| `host/` | Windows: janela e servidor local (C#) |
| `mac/` | Mac: abridor e montagem dos apps |
| `firmware/` | Páginas que montam os firmwares |
| `firmware/gp200-fonte/` | Código-fonte do nosso firmware da GP-200 (GPL-3.0) |
| `firmware/lt-efeitos/` | Código-fonte dos efeitos próprios na GP-200LT (MIT) |
| `servidor/` | Servidor da IA (Cloudflare Workers) |
| `docs/` | Passo a passo, fotos e anotações do protocolo |

## Créditos

- **ANLX** v0.4.7: base do firmware completo da GP-200LT, usada com autorização do autor.
- [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS): o Custom 0.8.4 R1 (GPL-3.0) é a base do nosso firmware da GP-200 comum, e o mod serviu de referência para o formato de NAM e a cadeia paralela.
- [GP200_Custom_Editor](https://github.com/Goaltoday/GP200_Custom_Editor) (GPL-3.0): referência para o formato das mensagens.
- [Neural Amp Modeler](https://github.com/sdatkinson/neural-amp-modeler), de Steven Atkinson: formato `.nam`.

- Outros componentes, licenças e origens: [THIRD_PARTY.md](THIRD_PARTY.md).

Projeto de fã, gratuito e não oficial, sem ligação com a Valeton. "Valeton", "GP-200" e "GP-200LT" são marcas dos seus donos e aparecem só para dizer com qual aparelho o programa funciona. Os desenhos da tela são nossos; as figuras oficiais e o firmware oficial não vêm no projeto.

Se você é titular de algum direito e quer que algo seja corrigido, creditado ou retirado, [abra uma issue](https://github.com/megpietro3-blip/estudio-gp200lt/issues). Eu respondo e ajusto.
