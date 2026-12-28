# Firmware da GP-200 com Ganho e Volume: código-fonte

Este firmware é uma versão modificada do **Custom 0.8.4 R1** do [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS), que é GPL-3.0. As nossas mudanças também são GPL-3.0 (veja `LICENSE`), sem nenhuma garantia. O firmware original é da Valeton e não está aqui.

Mudanças feitas em 27/12/2026:

- no bloco NAM, os knobs Input e Output viraram **Gain** e **Volume**;
- Bass, Middle e Treble usam filtros novos, suaves ao girar;
- com tudo em 50, o som é o da captura, bit a bit;
- o firmware avisa os programas pelo bit 24 das capacidades (`HELLO`).

O resto é do Custom 0.8.4 R1, sem alteração.

| Arquivo | O que é |
|---|---|
| `motor.s` | O motor dos knobs, em assembly do ARM Cortex-M7 |
| `motor.py` | Monta o motor e coloca na imagem do Custom 0.8.4 R1 |
| `knobs.json` | Tabelas dos filtros e curva genérica |
| `bps.py` | Faz o patch BPS que vai dentro da página |
| `../../gp200/src/engine/nam_cal.js` | Como a calibração de cada captura é guardada nos pesos |
| `../../gp200/src/engine/calworker.js`, `kmodel.js` | Como ela é medida, e o modelo de referência do som |

## Montar

Precisa de Python 3 com `keystone-engine`, e da imagem do Custom 0.8.4 R1 (SHA-256 `e314706bd53abd22970dcedfaf88806ae7d90c0fb71cb743a523cbd333f275da`), gerada pela página do Goaltoday sem NAMs.

```
python motor.py custom-0.8.4.bin nosso.bin
python bps.py criar oficial-1.8.0.bin nosso.bin patch.bps
```

O resultado tem SHA-256 `7325c0942f76a93bd3bdda61b29709af0526108e9c63d1955549763d942eb5d4`. É o firmware 2.4. O **2.8** aplica por cima dele as partes de [`../gp200-leve`](../gp200-leve/LEIA-ME.md).
