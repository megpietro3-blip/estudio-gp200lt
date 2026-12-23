# Estúdio GP-200 / GP-200LT

Editores não oficiais para as pedaleiras GP-200 e GP-200LT, no Windows e no Mac. Editam presets, importam capturas NAM e controlam a cadeia paralela A/B.

## Baixe o seu

| Sua pedaleira | Windows | Mac |
|---|---|---|
| **GP-200** (comum) | `GP-200-Windows-2.1.exe` | `GP-200-Mac-2.1.zip` |
| **GP-200LT** | `GP-200LT-Windows-2.1.exe` | `GP-200LT-Mac-2.1.zip` |

Os quatro arquivos estão em **[Releases](https://github.com/megpietro3-blip/estudio-gp200lt/releases/latest)**.

Cada programa serve só para a sua pedaleira e recusa a outra. Nenhum serve na GP-200 JR.

> Projeto de fã. Não tem ligação com a Valeton. Use por sua conta e risco e faça backup antes.

## O que faz

- Edita presets ao vivo: troca modelos, gira knobs, liga e desliga blocos, muda a ordem.
- Coloca qualquer tipo de efeito em qualquer bloco, ou deixa o bloco vazio.
- **Cadeia A/B**: dois caminhos paralelos com mistura, pan, polaridade e atraso.
- **NAM**: importa arquivos `.nam` A2 Lite (48 kHz, 1.871 pesos) em 32 slots.
- Importa IR `.wav` e capturas SnapTone.
- Ajustes gerais: entrada e saída, USB, MIDI, EQ global, chaves e pedais externos.
- Backup e restauração de presets, abrir e exportar `.prst`.
- Filtro de segurança: só saem para a pedaleira as mensagens de uma lista fechada.

NAM, cadeia A/B e troca livre de tipo de bloco **precisam de um firmware modificado**. No original eles não funcionam.

## Firmware

| Pedaleira | Firmware |
|---|---|
| **GP-200LT** | O nosso, montado no seu computador a partir do **1.8.0 oficial da Valeton**. [Passo a passo](docs/INSTALAR-GP-200LT.md) |
| **GP-200** (comum) | [Custom 0.8.2 do Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS). Não temos um firmware próprio para ela. |

**GP-200 comum:** antes de instalar, exporte os seus presets pelo programa da Valeton. Siga as instruções do Goaltoday para instalar e para voltar ao original. Depois abra o nosso programa, clique em **Conectar** e faça um **Backup**.

**GP-200LT, em resumo:** baixe o firmware oficial **versão 1.8.0** no [site da Valeton](https://valeton.net/firmware/), solte o arquivo em `GP200LT-firmware-completo.html` e instale o `.bin` que a página gerar. Nenhuma outra versão serve. O `.bin` pronto não é distribuído.

O firmware da GP-200LT traz cadeia A/B, 32 slots de NAM com seis knobs calibrados pela captura, 12 SnapTones de AMP e 5 de DST, qualquer efeito em qualquer bloco, troca de preset pelo footswitch e luzes dos footswitches apagadas.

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

### O que o backup guarda

Presets, e na GP-200LT também os ajustes gerais. IR, NAM e SnapTone ficam de fora.

Na **GP-200 comum**, as Scenes A-D também ficam de fora. Restaurar um backup, desfazer uma gravação ou salvar em outro slot apaga as Scenes do slot gravado.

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

Se o navegador segurar o download, abra a lista de downloads e escolha **Manter**. Se o antivírus apontar um vírus pelo nome, não force: abra uma issue e conte qual foi.

## Telas

As fotos foram feitas com uma pedaleira simulada.

### GP-200LT

Tela inicial:

![Tela inicial](docs/prints/lt-inicio.png)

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

Cadeia dupla de sinal (A/B):

![Cadeia dupla A/B](docs/prints/gp200-ab.png)

| NAM (32 slots) | SnapTone |
|---|---|
| ![NAM](docs/prints/gp200-nam.png) | ![SnapTone](docs/prints/gp200-snaptone.png) |

Ajustes gerais:

![Ajustes gerais](docs/prints/gp200-ajustes.png)

## Estado

Tudo foi testado com pedaleira simulada ou com o firmware em emulador. Ainda não foi confirmado numa pedaleira real:

- a cadeia A/B e os knobs novos do NAM na GP-200LT;
- a comunicação com a GP-200 comum;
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

## Pastas

| Pasta | Conteúdo |
|---|---|
| `src/`, `test/` | GP-200LT: tela, lógica e testes |
| `gp200/` | GP-200 comum: tela, lógica e testes |
| `host/` | Windows: janela e servidor local (C#) |
| `mac/` | Mac: abridor e montagem dos apps |
| `firmware/` | Páginas que montam o firmware da GP-200LT |
| `docs/` | Passo a passo, fotos e anotações do protocolo |

## Créditos

- **ANLX** v0.4.7: base do firmware completo da GP-200LT, usada com autorização do autor.
- [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS): o mod da GP-200 (GPL-3.0) serviu de referência para o formato de NAM e a cadeia paralela.
- [GP200_Custom_Editor](https://github.com/Goaltoday/GP200_Custom_Editor) (GPL-3.0): referência para o formato das mensagens.
- [Neural Amp Modeler](https://github.com/sdatkinson/neural-amp-modeler), de Steven Atkinson: formato `.nam`.

- Outros componentes, licenças e origens: [THIRD_PARTY.md](THIRD_PARTY.md).

Projeto de fã, gratuito e não oficial, sem ligação com a Valeton. "Valeton", "GP-200" e "GP-200LT" são marcas dos seus donos e aparecem só para dizer com qual aparelho o programa funciona. Os desenhos da tela são nossos; as figuras oficiais e o firmware oficial não vêm no projeto.

Se você é titular de algum direito e quer que algo seja corrigido, creditado ou retirado, [abra uma issue](https://github.com/megpietro3-blip/estudio-gp200lt/issues). Eu respondo e ajusto.
