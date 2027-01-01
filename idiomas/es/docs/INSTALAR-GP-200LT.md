# Cómo instalar en la GP-200LT

Solo para la **GP-200LT**, en Windows o Mac. No lo uses en la GP-200 común ni en la GP-200 JR.

> **Experimental.** Los efectos propios, las escenas, el color de las luces, el afinador nuevo, la pantalla de escenario, la cadena A/B, los knobs nuevos del NAM y la protección contra trabas todavía no se confirmaron todos en una pedalera real.
>
> **Úsalo bajo tu propio riesgo.** Aunque el autor lo prueba en su propia GP-200LT, cada persona lo instala y lo usa bajo su propio riesgo, sin garantía. No todas las funciones se confirmaron en una pedalera real, y la versión de la GP-200 común solo se probó en un emulador.

## Qué descargar

| Archivo | Dónde |
|---|---|
| Firmware oficial de Valeton para la GP-200LT, **versión 1.8.0** (solo sirve ese) | [Sitio de Valeton](https://valeton.net/firmware/) |
| Programa de Valeton para la GP-200LT | [Sitio de Valeton](https://valeton.net/software/) |
| `GP200LT-firmware-completo.html` | [Releases](https://github.com/megpietro3-blip/estudio-gp200lt-es/releases) |
| `GP-200LT-Windows-<versión>.exe` o `GP-200LT-Mac-<versión>.zip` (la más nueva) | [Releases](https://github.com/megpietro3-blip/estudio-gp200lt-es/releases) |

Si el firmware oficial viene en un `.zip`, extrae el `.bin`.

## 1. Guarda lo que es tuyo

1. Conecta la pedalera por USB y exporta tus presets con el programa de Valeton.
2. Verifica que los archivos de tus capturas SnapTone y tus IR estén en la computadora. La instalación puede borrar lo que hay en la pedalera.
3. Guarda el `.bin` oficial. Con él vuelves al original.

## 2. Crea el firmware

La versión más nueva es la **2.18**: permite armar la cadena A/B en la propia pedalera y corrige el bloqueo al abrir la pantalla **Footswitch**. **Tiempo global (GP-200LT, firmware 2.18):** El firmware 2.18 de la LT mantiene el BPM del TAP al cambiar de preset con Tiempo global activado. Desactivado, cada preset usa su BPM guardado. El firmware 2.18 de la GP-200 común es distinto y no incluye esta función. **Ajustes generales → Entrada y salida.**

En Estudio LT (2.29 o más nuevo): haz clic en **Firmware**, luego en **Crear el firmware 2.18**, y elige el `.bin` oficial 1.8.0. La pedalera no necesita estar conectada. Actualiza primero el programa si tienes una versión anterior a la 2.29.

O con la página:

1. Abre `GP200LT-firmware-completo.html` en Chrome, Edge o Brave.
2. Suelta el `.bin` oficial 1.8.0 en la página.
3. Espera el mensaje **Listo** y haz clic en **Descargar el firmware completo**.

El archivo descargado se llama `INSTALAR_GP-200LT_firmware-2.18.bin`. Todo pasa en tu computadora, no se envía nada.

¿Quieres tu propia imagen en la pantalla al encender? Antes de crear, haz clic en **Poner mi imagen** en la ventana **Firmware** (o en **Elegir la imagen** en la página). El archivo sale con `-mi-imagen` en el nombre.

¿Ya instalaste una versión anterior de nuestro firmware? Sigue los mismos pasos, siempre a partir del oficial, e instálalo encima.

¿Ya usas el ANLX v0.4.7? Puedes usar [`GP200LT-si-ya-tienes-ANLX.html`](../firmware/GP200LT-si-ya-tienes-ANLX.html) y soltar en ella el `.bin` del ANLX (archivo c3c8b324). La página ANLX anterior crea la 2.17. Para la 2.18 usa la base oficial 1.8.0 y el montador completo.

## 3. Instálalo en la pedalera

1. Cierra Estudio LT, si está abierto.
2. Abre el programa de Valeton con la pedalera conectada por USB.
3. Ve a **Firmware Update** y elige `INSTALAR_GP-200LT_firmware-2.18.bin`.
4. Espera a que termine. **No apagues la pedalera ni desconectes el cable.**
5. Cuando se reinicie, empieza con el **volumen bajo** y sin audífonos.

## 4. Verifica

1. Mira si los presets, las capturas y los IR siguen ahí.
2. Toca algunos presets y cambia de preset con el pulsador.
3. Las luces de los pulsadores quedan apagadas. Es a propósito.

## 5. Usa Estudio LT

1. Cierra el programa de Valeton.
2. **Windows:** abre el `GP-200LT-Windows-<versión>.exe` que descargaste. Si aparece "Windows protegió su PC", haz clic en **Más información** y luego en **Ejecutar de todas formas**.
   **Mac:** instala Chrome, Edge o Brave, abre el `.zip` y arrastra el programa a Aplicaciones. Si la Mac lo bloquea, haz clic en **OK** o **Listo** (no lo muevas a la Papelera), ve a **Ajustes del Sistema > Privacidad y seguridad** y haz clic en **Abrir igualmente**. [Más detalles](../README.md#puede-contener-malware-qué-hacer).
3. Haz clic en **Conectar** (en la Mac, permite el MIDI cuando el navegador lo pida) y haz una **Copia de seguridad**. Guarda presets y ajustes generales, no capturas, IR ni NAM.
4. **NAM:** importa un archivo `.nam` A2 Lite (48 kHz) en uno de los 32 slots. Cada preset usa un NAM. Los seis knobs en 50 dan el sonido de la captura.
5. **Escenas:** haz clic en **Crear escenas en este preset**, abre la **A**, la **B**, la **C** o la **D**, cambia lo que quieras y guarda. El botón **+4** crea las escenas **E** a **H**. En **Pulsadores**, elige cuál llama a cada una, al pisar y al mantener. [Más detalles](../README.md#escenas).
6. **Efectos propios:** haz clic en **Efectos**, crea o elige uno, escúchalo y haz clic en **Poner en la pedalera**. Caben 8. Con **Quitar**, vuelve el de fábrica. [Más detalles](../README.md#efectos-propios).
7. **Cadena A/B:** enciende la A/B, pon bloques en los caminos A y B, ajusta la mezcla y guarda el preset.
8. **Luces y pantalla de escenario:** en **Ajustes**, elige el color de la luz de cada pulsador y, si quieres, enciende la pantalla de escenario. [Más detalles](../README.md#luz-de-los-pulsadores-afinador-y-pantalla-de-escenario).

Con el firmware 2.17, la cadena A/B también se puede armar en la propia pedalera (mira abajo). Queda guardada en el preset. No edites ese preset con el programa de Valeton, porque puede borrar la división. Lo mismo vale para un preset con escenas.

## Cadena A/B en la pedalera (2.17)

![Pantalla de la cadena A/B en la GP-200LT](prints/lt-ab-pedaleira.png)

En **Patch Settings > FX Loop**, gira la perilla del medio hasta **A/B** para encenderla. Presiona **PARA** hasta que aparezca la cadena en tres filas: A arriba, la serie en el medio y B abajo.

1. **Girar PARA**: elige el bloque.
2. **Clic en PARA**: modo mover. Al girar PARA, el bloque avanza en su fila. Otro clic lo suelta.
3. **Perilla del medio**: hacia abajo, el bloque va al final de B. Hacia arriba, va a A.
4. **Perilla izquierda**: girando a la izquierda, trae a A/B el bloque de la izquierda. Girando a la derecha, lo devuelve.
5. **Perilla derecha**: girando a la derecha, trae el bloque de la derecha. Girando a la izquierda, lo devuelve.
6. **Back**: sale del editor.

Guarda el preset como siempre para conservar la cadena.

## Si algo sale mal

| Problema | Qué hacer |
|---|---|
| Mal sonido o sin estéreo por el RETURN | El RETURN es mono: usa un cable TS (mono). Conéctale la salida de un previo o pedal, no la guitarra directamente. Baja el volumen del equipo externo si distorsiona, y deja reverb y delay después del retorno |
| La página rechaza el archivo | Descarga de nuevo el V1.8.0 de la **GP-200LT**. Otra versión u otro modelo no sirve |
| La actualización no empieza | Prueba con el `.bin` oficial. Si también falla, el problema es el programa, el driver o el cable |
| La pedalera se quedó en la pantalla de actualización | Intenta instalar el `.bin` oficial. Hay reportes de fallas del actualizador en Windows 11; en ese caso ayuda usar Windows 10 o una Mac |
| Un pedal dejó de sonar | El preset pasó del límite y la pedalera pausó ese pedal para no trabarse. Estudio LT muestra cuál. Cambia un pedal pesado por uno más liviano o vacía un bloque |
| El sonido se corta, chasquea o se traba | Quita pedales del preset. Si sigue, vuelve al original |
| El CTRL 5, 6, 7 u 8 no hace nada en el pulsador | La pedalera tiene el firmware 2.7 o anterior, que solo acepta los CTRL 1 a 4 en los pulsadores. Crea e instala el 2.18 |
| El programa dice que las escenas necesitan el firmware nuevo | La pedalera tiene otro firmware. Crea e instala el de la versión 2.18 |
| No aparece el botón **+4** en las escenas | La pedalera tiene un firmware anterior al 2.11, con solo 4 escenas. Crea e instala el 2.18 |
| El programa dice que la pedalera no acepta efectos propios | Tiene un firmware anterior al 2.5. Crea e instala el 2.18 |
| Estudio LT no conecta | Cierra el programa de Valeton y haz clic en **Conectar** de nuevo |

**Para volver al original:** instala el `.bin` oficial V1.8.0 de la misma forma que en el paso 3. Los NAM, la cadena A/B, las escenas, los efectos propios y los SnapTones extra dejan de funcionar.
