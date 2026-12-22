# Estúdio GP-200 / GP-200LT

Editores não oficiais para as pedaleiras Valeton. Editam presets, importam capturas NAM e controlam a cadeia paralela A/B.

| Sua pedaleira | Programa | Sistema |
|---|---|---|
| **GP-200LT** | Estúdio LT (`EstudioLT-1.2.exe`) | Windows |
| **GP-200 comum** | Estúdio GP-200 (`Estudio-GP200-Mac.zip`) | Mac |

As fotos foram feitas com uma pedaleira simulada.

Cada programa serve só para a pedaleira da sua linha. A versão Mac **não funciona na GP-200LT**.

> Projeto de fã. Não tem ligação com a Valeton. Use por sua conta e risco e faça backup antes.
> Nenhum dos dois serve na GP-200 JR.

## Windows: GP-200LT

### Telas

Tela inicial:

![Tela inicial](docs/prints/lt-inicio.png)

Cadeia dupla de sinal (A/B):

![Cadeia dupla A/B](docs/prints/lt-ab.png)

| NAM (32 slots) | SnapTone |
|---|---|
| ![NAM](docs/prints/lt-nam.png) | ![SnapTone](docs/prints/lt-snaptone.png) |

Ajustes gerais:

![Ajustes gerais](docs/prints/lt-ajustes.png)

### O que faz

- Edita presets ao vivo: troca modelos, gira knobs, liga e desliga blocos, muda a ordem.
- Coloca qualquer tipo de efeito em qualquer bloco, ou deixa o bloco vazio.
- **Cadeia A/B**: dois caminhos paralelos com mistura, pan, polaridade e atraso.
- **NAM**: importa arquivos `.nam` A2 Lite (48 kHz, 1.871 pesos) em 32 slots, com seis knobs calibrados pela própria captura.
- Importa IR `.wav` e capturas SnapTone.
- Ajustes gerais: entrada e saída, USB, MIDI, EQ global, chaves e pedais externos.
- Backup e restauração de presets, abrir e exportar `.prst`.
- Filtro de segurança: só saem para a pedaleira as mensagens de uma lista fechada.

NAM, cadeia A/B, 12 SnapTones de AMP e troca livre de tipo de bloco dependem do firmware completo, abaixo.

### Firmware completo

**[Passo a passo para instalar](docs/INSTALAR-GP-200LT.md)**

Traz cadeia dupla A/B, 32 slots de NAM com seis knobs, 12 SnapTones de AMP e 5 de DST, qualquer efeito em qualquer bloco, troca de preset pelo footswitch e luzes dos footswitches apagadas.

Em resumo: baixe o firmware oficial V1.8.0 no [site da Valeton](https://valeton.net/firmware/), solte o arquivo em `GP200LT-firmware-completo.html` e instale o `.bin` que a página gerar. O `.bin` pronto não é distribuído porque contém o firmware da Valeton.

### Como usar

1. Baixe o `.exe` em *Releases*. Precisa do Windows 10 ou 11 com Edge ou Chrome.
2. Feche o programa da Valeton e ligue a pedaleira no USB.
3. Abra o programa, clique em **Conectar** e faça um **Backup**.

O `.exe` não é assinado, então o Windows pode mostrar um aviso.

### Compilar

Usa só o compilador que já vem no Windows (.NET Framework 4):

```powershell
.\build.ps1
```

O resultado sai em `dist\EstudioLT.exe`.

### Estado

A versão 1.2 foi testada com o firmware em emulador. A cadeia A/B e os knobs novos do NAM ainda não foram confirmados numa pedaleira real.

A 1.2 corrige o `.prst` exportado com a pedaleira conectada, que saía com parte do cabeçalho errada. O arquivo ainda não foi aberto no editor oficial para confirmar.

Os testes em `test/` que usam o emulador precisam de um firmware, que não está incluído.

## Mac: GP-200 comum

Edita presets, blocos e ajustes gerais, importa NAM e IR, e faz backup dos presets. NAM, cadeia A/B e troca livre de blocos precisam do firmware [Custom 0.8.2 do Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS). No firmware original esses três não funcionam.

### Telas

Tela inicial:

![Tela inicial](docs/prints/mac-inicio.png)

Cadeia dupla de sinal (A/B):

![Cadeia dupla A/B](docs/prints/mac-ab.png)

| NAM (32 slots) | SnapTone |
|---|---|
| ![NAM](docs/prints/mac-nam.png) | ![SnapTone](docs/prints/mac-snaptone.png) |

Ajustes gerais:

![Ajustes gerais](docs/prints/mac-ajustes.png)

### Como usar

1. Instale o Chrome, o Edge ou o Brave. O Safari não conversa com a pedaleira.
2. Baixe `Estudio-GP200-Mac.zip` em *Releases*, abra o zip e arraste o app para Aplicativos.
3. O app não é assinado pela Apple e o Mac vai bloquear na primeira vez. Vá em **Ajustes do Sistema > Privacidade e Segurança** e clique em **Abrir Mesmo Assim**.
4. Feche o programa da Valeton, ligue a pedaleira no USB, clique em **Conectar**, permita o MIDI e faça um **Backup**.

Se o app não abrir, use `Estudio-GP200.html` direto no Chrome, Edge ou Brave.

O backup guarda só os presets: IR, NAM, SnapTone e as Scenes A-D ficam de fora. Restaurar um backup, desfazer uma gravação ou salvar em outro slot apaga as Scenes do slot gravado.

**Estado:** o app abre num Mac real, mas a comunicação foi testada só com uma pedaleira simulada.

Para compilar (Python 3 com Pillow), dentro de `mac/`: crie a pasta `dist` e rode `python tools/build.py`.

Os testes em `mac/test/` dependem da especificação do firmware Custom, em `mac/ref/spec/`, que não está incluída. Sem ela, eles não rodam.

## Pastas

| Pasta | Conteúdo |
|---|---|
| `src/` | Windows: tela e lógica (HTML, CSS, JavaScript) |
| `host/` | Windows: janela e servidor local (C#) |
| `firmware/` | Páginas que montam o firmware completo da GP-200LT |
| `docs/` | Passo a passo de instalação e anotações do protocolo USB/MIDI |
| `test/` | Windows: testes |
| `mac/` | Versão Mac: código, montagem do app e testes |

## Créditos

- **ANLX** v0.4.7: base do firmware completo da GP-200LT, usada com autorização do autor.
- [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS): o mod da GP-200 (GPL-3.0) serviu de referência para o formato de NAM e a cadeia paralela.
- [GP200_Custom_Editor](https://github.com/Goaltoday/GP200_Custom_Editor) (GPL-3.0): referência para o formato das mensagens.
- [Neural Amp Modeler](https://github.com/sdatkinson/neural-amp-modeler), de Steven Atkinson: formato `.nam`.

"Valeton" e "GP-200LT" são marcas dos seus donos. As figuras oficiais não vêm no projeto.
