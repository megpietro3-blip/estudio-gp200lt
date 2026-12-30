# Cómo instalar en la GP-200 común

Solo para la **GP-200 común**, en Windows o Mac. No lo uses en la GP-200LT ni en la GP-200 JR. Para la LT, mira [esta otra guía](INSTALAR-GP-200LT.md).

> **Experimental.** La Ganancia y el Volumen nuevos del NAM solo se probaron en un emulador, no en una pedalera real. Cada persona lo instala bajo su propio riesgo, sin garantía.

## Qué cambia este firmware

Está hecho sobre el [Custom 0.8.4 R1 de Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS), que trajo el NAM, la cadena A/B, las escenas y los bloques libres. Lo nuestro son los knobs del NAM:

| Knob | Qué hace |
|---|---|
| **Gain** (ganancia) | Cambia la distorsión. El volumen se compensa, así el sonido no salta. Por encima de 50 también aprieta los graves y resalta los medios, como un ampli con más ganancia |
| **Volume** | Solo el volumen. En 0, silencio |
| **Bass, Middle, Treble** | Graves, medios y agudos, después del ampli |

Con todo en 50, el sonido es exactamente el de la captura.

El NAM, el CAB, el IR y la parte fija de la cadena hacen la misma cuenta con menos trabajo alrededor. El sonido es el mismo y caben más efectos a la vez.

Puedes elegir el color de la luz de cada pulsador (o dejarlo sin luz), el afinador es más grande y fácil de leer, y hay una pantalla de escenario con el nombre del preset en letras grandes, que solo aparece si la enciendes en **Ajustes**.

Desde la 2.18, la pedalera se protege cuando hay demasiados efectos encendidos: en lugar de bloquearse, pausa los pedales más pesados (primero los apagados, luego modulación, delay y reverb, y el AMP y el CAB al final; el VOL nunca). Cerca de 1 segundo después de que baja la carga, el pedal vuelve solo. Cambiar de preset o de efecto también libera los pausados. Con el programa 2.20 o más nuevo, la barra **Procesador** muestra la carga medida por la pedalera y marca los pedales pausados.

> **La 2.18 solo se probó en emulador.** Nadie la instaló todavía en una GP-200 común de verdad. Si algo te parece raro, vuelve a la 2.13 (mira el final de esta guía).

## 1. Guarda lo que es tuyo

1. Conecta la pedalera por USB y exporta tus presets con el programa de Valeton.
2. Verifica que los archivos de tus NAM, SnapTones e IR estén en la computadora. La instalación puede borrar lo que hay en la pedalera, y los 32 slots NAM vienen vacíos.
3. Descarga el firmware oficial de la **GP-200 común, versión 1.8.0**, en el [sitio de Valeton](https://valeton.net/firmware/). Solo sirve esa versión. Si viene en un `.zip`, extrae el `.bin`. Guárdalo: con él vuelves al original. El firmware que creamos ya sale como versión **1.8.2**, la última de Valeton; el 1.8.0 es solo el archivo de partida.

## 2. Crea el firmware

En Estudio GP-200: haz clic en **Firmware**, luego en **Crear el firmware 2.18**, y elige el `.bin` oficial. La pedalera no necesita estar conectada.

O con la página `GP200-firmware-gain-volume.html`, que está en [Releases](https://github.com/megpietro3-blip/estudio-gp200lt-es/releases): ábrela en Chrome, Edge o Brave, suelta el `.bin` oficial, espera el **Listo** y descarga.

El archivo se llama `INSTALAR_GP-200_firmware-2.18.bin`. Todo pasa en tu computadora, no se envía nada.

¿Quieres tu propia imagen en la pantalla al encender? Antes de crear, haz clic en **Poner mi imagen** en la ventana **Firmware** (o en **Elegir la imagen** en la página). El archivo sale con `-mi-imagen` en el nombre.

## 3. Instálalo en la pedalera

1. Cierra Estudio GP-200.
2. Abre el programa de Valeton con la pedalera conectada por USB.
3. Ve a **Firmware Update** y elige `INSTALAR_GP-200_firmware-2.18.bin`.
4. Espera a que termine. **No apagues la pedalera ni desconectes el cable.**
5. Cuando se reinicie, empieza con el **volumen bajo** y sin audífonos.

## 4. Importa tus NAM

1. Cierra el programa de Valeton, abre Estudio GP-200 y haz clic en **Conectar**.
2. Haz clic en **NAM** y luego en **Importar**. El programa escucha la captura a varios niveles y calibra la Ganancia para ella. Tarda unos segundos.
3. Un NAM importado con otro programa también suena, pero la Ganancia usa una curva genérica. Impórtalo de nuevo para calibrarla.

**¿Ya usabas el Custom de Goaltoday?** Los presets con Input u Output fuera de 50 sonarán diferentes, porque los knobs cambiaron. Ajústalos de nuevo.

## Si algo sale mal

| Problema | Qué hacer |
|---|---|
| Mal sonido o sin estéreo por el RETURN | El RETURN es mono: usa un cable TS (mono). Conéctale la salida de un previo o pedal, no la guitarra directamente. Baja el volumen del equipo externo si distorsiona, y deja reverb y delay después del retorno |
| El programa o la página rechaza el archivo | Descarga de nuevo el V1.8.0 de la **GP-200 común**. Otra versión, otro modelo o un firmware ya modificado no sirve |
| Los knobs del NAM siguen llamándose Input y Output | La pedalera tiene otro firmware. Verifícalo con el botón **Firmware** |
| La pedalera se quedó en la pantalla de actualización | Intenta instalar el `.bin` oficial. Si falla en Windows 11, prueba con Windows 10 o una Mac |
| El sonido se corta, chasquea o se traba | Quita pedales del preset. Si sigue, vuelve al original |

**Para volver al original:** instala el `.bin` oficial V1.8.0 de la misma forma que en el paso 3.

## Volver a la 2.13

El programa 2.20 solo crea la 2.18. Para volver:

1. Descarga el programa **2.19** en [Releases](https://github.com/megpietro3-blip/estudio-gp200lt-es/releases/tag/v2.19) y usa su botón **Firmware** para crear la 2.13 con el mismo `.bin` oficial 1.8.0.
2. Instala `INSTALAR_GP-200_firmware-2.13.bin` con el programa de Valeton, como arriba.

O instala el firmware oficial 1.8.0 de Valeton para volver al original.
