# Estúdio LT

Editor não oficial para a pedaleira **Valeton GP-200LT** no Windows. Um único `.exe`, sem instalação, que edita presets, importa capturas NAM e controla a cadeia paralela A/B.

> Projeto de fã. Não tem ligação com a Valeton. Use por sua conta e risco e faça backup antes.
> **Só para a GP-200LT.** Não use na GP-200 comum nem na GP-200 JR.

## O que faz

- Edita presets ao vivo: troca modelos, gira knobs, liga e desliga blocos, muda a ordem.
- Coloca qualquer tipo de efeito em qualquer bloco, ou deixa o bloco vazio.
- **Cadeia A/B**: dois caminhos paralelos com mistura, pan, polaridade e atraso.
- **NAM**: importa arquivos `.nam` A2 Lite (48 kHz, 1.871 pesos) em 32 slots, com seis knobs calibrados pela própria captura.
- Importa IR `.wav` e capturas SnapTone.
- Ajustes gerais: entrada e saída, USB, MIDI, EQ global, chaves e pedais externos.
- Backup e restauração de presets, abrir e exportar `.prst`.
- Filtro de segurança: só saem para a pedaleira as mensagens de uma lista fechada.

NAM, cadeia A/B e troca livre de tipo de bloco dependem de um firmware modificado. **Nenhum firmware é distribuído aqui**, porque ele contém código da Valeton.

## Como usar

1. Baixe o `.exe` em *Releases*. Precisa do Windows 10 ou 11 com Edge ou Chrome.
2. Feche o programa da Valeton e ligue a pedaleira no USB.
3. Abra o programa, clique em **Conectar** e faça um **Backup**.

O `.exe` não é assinado, então o Windows pode mostrar um aviso.

## Compilar

Usa só o compilador que já vem no Windows (.NET Framework 4):

```powershell
.\build.ps1
```

O resultado sai em `dist\EstudioLT.exe`.

## Estado

A versão 1.1 foi testada com o firmware em emulador. A cadeia A/B e os knobs novos do NAM ainda não foram confirmados numa pedaleira real.

**Problema conhecido:** o `.prst` exportado com a pedaleira conectada sai com parte do cabeçalho errada. Este programa abre o arquivo, mas o editor oficial pode recusar.

Os testes em `test/` que usam o emulador precisam de um firmware, que não está incluído.

## Pastas

| Pasta | Conteúdo |
|---|---|
| `src/` | Tela e lógica (HTML, CSS, JavaScript) |
| `host/` | Janela e servidor local do Windows (C#) |
| `docs/` | Anotações do protocolo USB/MIDI |
| `test/` | Testes |

## Créditos

- [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS): o mod da GP-200 (GPL-3.0) serviu de referência para o formato de NAM e a cadeia paralela.
- [Neural Amp Modeler](https://github.com/sdatkinson/neural-amp-modeler), de Steven Atkinson: formato `.nam`.

"Valeton" e "GP-200LT" são marcas dos seus donos. As figuras oficiais não vêm no projeto.
