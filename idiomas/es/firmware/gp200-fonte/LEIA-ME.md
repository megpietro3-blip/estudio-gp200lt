# Firmware de la GP-200 con Ganancia y Volumen: código fuente

Este firmware es una versión modificada del **Custom 0.8.4 R1** de [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS), que es GPL-3.0. Nuestros cambios también son GPL-3.0 (mira `LICENSE`), sin ninguna garantía. El firmware original es de Valeton y no está aquí.

Cambios hechos el 27/12/2026:

- en el bloque NAM, los knobs Input y Output pasaron a ser **Gain** y **Volume**;
- Bass, Middle y Treble usan filtros nuevos, suaves al girar;
- con todo en 50, el sonido es el de la captura, bit a bit;
- el firmware avisa a los programas por el bit 24 de las capacidades (`HELLO`).

El resto es del Custom 0.8.4 R1, sin cambios.

| Archivo | Qué es |
|---|---|
| `motor.s` | El motor de los knobs, en ensamblador de ARM Cortex-M7 |
| `motor.py` | Arma el motor y lo pone en la imagen del Custom 0.8.4 R1 |
| `knobs.json` | Tablas de los filtros y curva genérica |
| `bps.py` | Hace el parche BPS que va dentro de la página |
| `../../gp200/src/engine/nam_cal.js` | Cómo se guarda la calibración de cada captura en los pesos |
| `../../gp200/src/engine/calworker.js`, `kmodel.js` | Cómo se mide, y el modelo de referencia del sonido |

## Compilar

Necesita Python 3 con `keystone-engine`, y la imagen del Custom 0.8.4 R1 (SHA-256 `e314706bd53abd22970dcedfaf88806ae7d90c0fb71cb743a523cbd333f275da`), generada por la página de Goaltoday sin NAM.

```
python motor.py custom-0.8.4.bin nuestro.bin
python bps.py criar oficial-1.8.0.bin nuestro.bin patch.bps
```

El resultado tiene SHA-256 `7325c0942f76a93bd3bdda61b29709af0526108e9c63d1955549763d942eb5d4`. Es el firmware 2.4. El **2.8** aplica encima las partes de [`../gp200-leve`](../gp200-leve/LEIA-ME.md), y el **2.11** las de [`../gp200-painel`](../gp200-painel/LEIA-ME.md) (notas en portugués).
