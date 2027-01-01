# Estudio GP-200 / GP-200LT

**Aplicaciones para Windows sin firma digital.** Compruebe el SHA-256 antes de abrir. Si hay una alerta de seguridad, deténgase e informe en Discord. Uso bajo su responsabilidad.

Editores no oficiales para las pedaleras GP-200 y GP-200LT, en Windows y Mac. Edita presets, importa capturas NAM, controla la cadena paralela A/B y crea sonidos y efectos con IA, gratis.

**Idiomas:** Español · [Português](https://github.com/megpietro3-blip/estudio-gp200lt) · [English](https://github.com/megpietro3-blip/gp200lt-studio)

**Comunidad** · [Discord](https://discord.gg/8e6azmEMV) · [Instagram @gp200.studio](https://www.instagram.com/gp200.studio/) · [Fluxer](https://fluxer.gg/CzT1NcuO) — Resuelve dudas por voz, comparte presets y sigue las actualizaciones de tu modelo.

**Versiones actuales** · App 2.35 · Firmware de la GP-200LT 2.18.

**Funciones destacadas** · Escenas, cadena A/B, NAM/IR/SnapTone, TONE3000 desde Crear/Importar en la LT, efectos VFX e IA de tonos. La versión 2.35 permite arrastrar presets con Deshacer y elegir el color del LED por función.

![GP-200LT · Editor](docs/prints/lt-conectada-editor.jpg)

![GP-200LT · Studio](docs/prints/lt-conectada-estudio.jpg)

Capturas reales de la GP-200LT conectada, con la ventana completa de la app 2.30. Las descargas son de la versión 2.35.

## Descarga el tuyo

| Tu pedalera | Windows | Mac |
|---|---|---|
| **GP-200** (común) | [GP-200-Windows-2.35.exe](https://github.com/megpietro3-blip/estudio-gp200lt-es/releases/download/v2.35/GP-200-Windows-2.35.exe) | [GP-200-Mac-2.35.zip](https://github.com/megpietro3-blip/estudio-gp200lt-es/releases/download/v2.35/GP-200-Mac-2.35.zip) |
| **GP-200LT** | [GP-200LT-Windows-2.35.exe](https://github.com/megpietro3-blip/estudio-gp200lt-es/releases/download/v2.35/GP-200LT-Windows-2.35.exe) | [GP-200LT-Mac-2.35.zip](https://github.com/megpietro3-blip/estudio-gp200lt-es/releases/download/v2.35/GP-200LT-Mac-2.35.zip) |

Los cuatro están en **[Releases](https://github.com/megpietro3-blip/estudio-gp200lt-es/releases/latest)**.

Cada programa solo funciona con su propia pedalera y rechaza la otra. Ninguno sirve para la GP-200 JR.

> **Úsalo bajo tu propio riesgo.** Aunque el autor lo prueba en su propia GP-200LT, cada persona lo instala y lo usa bajo su propio riesgo, sin garantía. No todas las funciones se confirmaron en una pedalera real, y la versión de la GP-200 común solo se probó en un emulador.
>
> Editor no oficial, sin relación con Valeton. Haz una copia de seguridad antes de instalar el firmware. Los archivos de la GP-200 y la GP-200LT no son intercambiables. Usa solo archivos del modelo exacto.

## Qué hace

- **IA de sonidos**: describe un sonido, una canción o un guitarrista, y arma el preset. [Cómo usarla](#ia).
- **Efectos propios**: pide un delay, un reverb, un compresor o lo que imagines. La IA crea un efecto nuevo, lo escuchas en la computadora y lo pones en la pedalera. [Cómo usarlos](#efectos-propios).
- **Copiar un sonido**: copia un plugin, un pedal o un aparato dentro de la pedalera y muestra la nota de parecido. [Cómo usarlo](#copiar-un-sonido).
- **Crear/Importar** (GP-200LT): elige el bloque y pide el sonido por nombre, describiéndolo, desde un archivo o desde un enlace. Busca capturas NAM e IR en TONE3000, lee cualquier archivo por su contenido y revisa autor, licencia y slot antes de grabar. Convierte presets del Helix (`.hlx`) a los bloques de la pedalera, mostrando qué quedó igual, parecido o fuera.
- **Equipos en 3D**: cada pedal, ampli y caja aparece como un equipo real, con animación al cambiar. Los knobs del dibujo también giran. En una computadora lenta, apágalo con el botón **?**.
- **Colores a tu gusto**: morado, azul marino, negro, blanco, vino, rosa, dorado, el original o cualquier color que elijas. [Cómo cambiarlos](#colores).
- **Pedales nuevos**: diez pedales nuestros guardados en el programa, con octavador y un delay analógico oscuro. Instalas solo los que quieras. [Cómo usarlos](#pedales-nuevos).
- **Looper**: un panel para grabar, sobregrabar y tocar el looper de la pedalera. [Cómo usarlo](#looper).
- **Estudio con banda** (Windows): graba, toca encima y mezcla pistas. El programa encuentra el tempo, la tonalidad y los acordes de lo que grabaste y crea batería, bajo, teclado e ideas de riff con tablatura, en 10 estilos.
- **Copiar el sonido de una canción**: eliges una parte, y arma un preset parecido y ajusta el ecualizador mientras te escucha tocar.
- **Volumen igual**: mide cada preset mientras tocas y deja todos al mismo volumen.
- **Modo show**: toca tu pista y cambia presets y escenas solo, a la hora marcada. [Cómo usarlo](#modo-show).
- **Preset completo**: un solo archivo con el preset, las escenas, los NAM, los IR, las capturas y los efectos propios que usa.
- Pone cualquier tipo de efecto en cualquier bloque, o deja el bloque vacío.
- **Escenas**: varios sonidos en el mismo preset. Eliges qué pedales se encienden, qué knobs cambian y qué pulsador llama a cada escena. [Cómo usarlas](#escenas).
- **Luz de cada pulsador, afinador más grande y pantalla de escenario** con el nombre del preset en letras grandes. [Cómo usarlos](#luz-de-los-pulsadores-afinador-y-pantalla-de-escenario).
- **Imagen al encender**: pon tu foto, un dibujo o el nombre de tu banda en la pantalla que aparece al encender la pedalera. [Cómo ponerla](#imagen-al-encender).
- **Tiempo global** (GP-200LT, firmware 2.18): el BPM del TAP sigue al cambiar de preset. **Ajustes generales → Entrada y salida**.
- **Reordenar presets arrastrando**: suelta en el medio para intercambiar dos, o en el borde para insertar empujando los del medio. Nada se sobrescribe y se puede deshacer.
- **Color del LED por función**: elige colores para boost, ambiente, modulación y más, con vista previa por pulsador.
- **Limpiar patch, CTRL con el efecto real y FX loop arrastrable** en la cadena.
- **Cadena A/B**: dos caminos paralelos con mezcla, pan, polaridad y delay. En la GP-200LT con el firmware 2.17 o más nuevo (actual: 2.18), también puedes armar la cadena en la propia pedalera, sin la computadora. [Cómo usarla](docs/INSTALAR-GP-200LT.md#cadena-ab-en-la-pedalera-217).
- **NAM**: importa archivos `.nam` A2 Lite (48 kHz, 1.871 pesos) en 32 slots.
- Importa IR en `.wav` y capturas SnapTone.
- **Se actualiza desde el programa**: cuando sale una versión nueva, te avisa y haces clic en Actualizar. [Cómo funciona](#actualizar).
- **Medidor de procesador** en la GP-200LT: muestra cuánto pesa el preset y qué pedales se pausaron para que el sonido no se trabe.
- Ajustes generales: entrada y salida, USB, MIDI, EQ global, pulsadores y pedales externos.
- Copia de seguridad y restauración de los presets, abrir y exportar `.prst`.
- El preset que reemplazas queda guardado en la computadora: **Backup > Presets reemplazados…** (los últimos 300, sin las escenas).
- Filtro de seguridad: solo se envían a la pedalera los mensajes de una lista cerrada.

Las escenas, el NAM, la cadena A/B, los efectos propios, la imagen al encender y el cambio libre de efectos **necesitan un firmware modificado**. En el original no funcionan.

## Colores

![Menú de colores](docs/prints/cores.png)

Haz clic en el botón redondo al lado de **?** y elige. El programa recuerda tu elección. **Otro color…** arma todo el aspecto a partir de cualquier color.

## Firmware

**Tiempo global (GP-200LT, firmware 2.18):** El firmware 2.18 de la LT mantiene el BPM del TAP al cambiar de preset con Tiempo global activado. Desactivado, cada preset usa su BPM guardado. El firmware 2.18 de la GP-200 común es distinto y no incluye esta función. **Ajustes generales → Entrada y salida.**


| Pedalera | Firmware |
|---|---|
| **GP-200LT** | El nuestro, creado en tu computadora a partir del **1.8.0 oficial** de Valeton. [Paso a paso](docs/INSTALAR-GP-200LT.md) |
| **GP-200** (común) | El nuestro, con Ganancia y Volumen en el NAM, también creado a partir del **1.8.0 oficial**. [Paso a paso](docs/INSTALAR-GP-200.md) |

**En resumen, para las dos:** descarga el firmware oficial **versión 1.8.0** de tu pedalera en el [sitio de Valeton](https://valeton.net/firmware/), haz clic en **Firmware** en nuestro programa, elige **Crear el firmware**, abre el archivo oficial e instala el `.bin` generado con el programa de Valeton. Las páginas `GP200LT-firmware-completo.html` y `GP200-firmware-gain-volume.html` hacen lo mismo. Ninguna otra versión sirve. El `.bin` listo no se distribuye.

El de la **GP-200 común** está hecho sobre el [Custom 0.8.4 R1 de Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS): 32 slots NAM, cadena A/B, hasta 8 escenas y cualquier efecto en cualquier bloque. La diferencia está en el NAM: en lugar de Input y Output, hay **Ganancia** (Gain) y **Volumen** (Volume). La Ganancia cambia la distorsión y el cuerpo del sonido sin saltos de volumen, con una curva medida en cada captura. El programa también funciona con el firmware de Goaltoday, con sus knobs.

El de la **GP-200LT** tiene lugar para 8 efectos propios, hasta 8 escenas, la cadena A/B, 32 slots NAM con seis knobs calibrados con la captura, 12 SnapTones de AMP y 5 de DST, cualquier efecto en cualquier bloque, cambio de preset con el pulsador, y las luces de los pulsadores apagadas hasta que elijas un color.

**¿Ya tienes nuestro firmware?** El actual es el **2.18** en la GP-200LT (lo crea el botón **Firmware** del programa 2.30 o más nuevo, o la página del firmware), que permite armar la cadena A/B en la propia pedalera y corrige un bloqueo al abrir la pantalla Footswitch. En la GP-200 común el más nuevo es el **2.18** (lo crea el botón **Firmware** del programa 2.20 o más nuevo): con demasiados efectos, la pedalera pausa los más pesados en lugar de bloquearse, y el programa muestra la carga real. Solo se probó en emulador ([cómo volver a la 2.13](docs/INSTALAR-GP-200.md#volver-a-la-213)). Si el tuyo es anterior, crea e instala el más nuevo para tu pedalera. En la GP-200LT corrige el color de cada pulsador y el afinador del pulsador al encender, y las dos pedaleras aceptan efectos `.vfx`. También tendrás un SnapTone mucho más ligero y el medidor de volumen, además de hasta 8 escenas, la luz de los pulsadores, el afinador nuevo y la pantalla de escenario, que llegaron con el 2.11.

### Luz de los pulsadores, afinador y pantalla de escenario

Necesitan el firmware 2.11 o más nuevo, en las dos pedaleras.

![Afinador y pantalla de escenario](docs/prints/afinador-e-palco.png)

- **Luz de cada pulsador:** en **Ajustes**, en la página de los pulsadores, elige el color de cada uno, o **Apagada**. En la GP-200LT todas siguen apagadas hasta que elijas.
- **Afinador:** se abre igual que siempre, con un dibujo más grande y fácil de leer.
- **Pantalla de escenario:** muestra el nombre del preset en letras grandes, para leer de pie. Viene apagada. Para usarla, enciéndela en **Ajustes**, en la página **Entrada y salida**.

### Imagen al encender

![Imagen al encender](docs/prints/imagem-ao-ligar.png)

1. Haz clic en **Firmware** y luego en **Poner mi imagen**.
2. Elige una foto o un dibujo, ajusta el zoom y arrastra para ubicarla. También puedes escribir un texto. La vista previa muestra cómo queda en la pedalera.
3. Haz clic en **Guardar y crear el firmware** y abre el `.bin` oficial **1.8.0**. También sirve nuestro firmware actual ya creado.
4. Instala el archivo generado con el programa de Valeton.

La imagen vive dentro del firmware, así que cambiarla exige instalar el firmware de nuevo. No cambia nada más en él. Un GIF animado queda como imagen fija. Para volver a la original, haz clic en **Volver a la imagen original** y crea de nuevo a partir del oficial. Las páginas de firmware tienen la misma opción.

### Muchos pedales a la vez (GP-200LT)

La pedalera tiene un límite de procesamiento, y un NAM solo usa cerca de la mitad. Con el firmware 2.3 o más nuevo, cuando el preset pasa del límite, la pedalera pausa efectos hasta que quepa, en vez de trabarse. Primero salen los que ya están apagados, luego modulación, delay y reverb. AMP, NAM y CAB son los últimos, y el VOL nunca sale.

El programa muestra la carga y el nombre de lo que se pausó. Para recuperarlo, cambia un pedal pesado por uno más liviano o deja un bloque vacío.

### NAM junto con un AMP en la cadena A/B (GP-200LT)

El NAM responde un poco después que los amplis comunes. Sumados sin corrección, el sonido queda hueco. Al encender la A/B con un NAM en uno de los caminos, el programa ajusta el delay solo. El botón **Alinear** repite ese ajuste. Si el NAM queda más bajo que el ampli, sube su Volume o cambia la mezcla.

## Escenas

Una escena es un sonido diferente dentro del mismo preset. Al cambiar de escena, la pedalera solo enciende, apaga y ajusta lo que elegiste.

1. Arma el sonido normal del preset. Esa es la **Base**.
2. En la franja **ESCENAS**, debajo de la cadena, haz clic en **Crear escenas en este preset**.
3. Haz clic en **A** y enciende, apaga o ajusta lo que quieras. Eso queda solo en la escena A. Repite en **B**, **C** y **D**. ¿Quieres más? Haz clic en **+4** para tener también **E**, **F**, **G** y **H**.
4. Para ver todo junto, haz clic en **Elegir pedales y knobs**: una tabla con los pedales y knobs de cada escena. En naranja, lo que cambia respecto de la Base.
5. En **Pulsadores**, elige qué pulsador llama a cada escena.
6. Haz clic en **Guardar**. Si no, las escenas se pierden al cambiar de preset.

| Pedalera | Escenas por preset | Necesita |
|---|---|---|
| **GP-200LT** | hasta 8 | nuestro firmware 2.11 o más nuevo (4 escenas del 2.2 al 2.10) |
| **GP-200** (común) | hasta 8 | nuestro firmware, o el Custom 0.8.4 de Goaltoday (4 en el 0.8.2) |

Es bueno saber:

- Por defecto, los modelos son los mismos en todas las escenas. Para usar otro ampli, caja o efecto en una escena, abre **Elegir pedales y knobs**, haz clic en el pedal y luego en **+ otro modelo**. Solo pasa si lo pides. El segundo modelo ocupa otro bloque de la cadena y usa procesador.
- El orden de los pedales y la cadena A/B son iguales en todas las escenas. Cámbialos en la Base.
- El espacio es limitado. Si cambian demasiados knobs, el programa te avisa y no guarda.
- El knob asignado al pedal de expresión sigue la posición del pedal, no la escena.
- En la GP-200LT, pisar otra vez el pulsador de la escena abierta vuelve a la Base. Espera un instante entre una escena y otra.

## IA

Haz clic en **IA**, escribe el sonido que quieres y haz clic en **Crear sonido**. Pide cambios, como "menos agudos", hasta que te guste, y luego haz clic en **Usar este sonido**. Entra en el preset abierto sin guardar: es un punto de partida para terminar de oído.

- No hace falta cuenta ni clave. La cuota gratuita del día es compartida por todos y se renueva a medianoche UTC.
- Si la cuota se acaba, puedes usar tu propia clave gratuita de Google en **Opciones de la IA**.
- Lo que escribes va por internet a nuestro servidor y al modelo de IA, ambos en Cloudflare. El servidor no guarda los pedidos. No escribas datos personales.
- En **Copiar sonido**, la canción no sale de tu computadora. A la IA solo van las medidas del sonido (graves, brillo, distorsión) y el nombre que escribas.

## Efectos propios

1. Haz clic en **Efectos** y describe lo que quieres, o elige uno listo.
2. Haz clic en **Escuchar**. El sonido se calcula con la misma cuenta que va a la pedalera. También puedes escucharlo con tu propio audio.
3. Mueve los controles o pide cambios.
4. Haz clic en **Poner en la pedalera** y elige un lugar. El efecto de fábrica de ese lugar desaparece mientras el tuyo esté ahí.
5. Elige **Poner en el preset abierto** y guarda el preset.

| Pedalera | Necesita | Para quitar |
|---|---|---|
| **GP-200LT** | nuestro firmware **2.5** o más nuevo | botón **Quitar**: el de fábrica vuelve enseguida. Caben 8 |
| **GP-200** (común) | nuestro firmware **2.4** o más nuevo, o el Custom 0.8.4 de Goaltoday | instalar el firmware de nuevo |

La pedalera no ejecuta IA. La IA elige y conecta las piezas del efecto, y el programa arma el archivo y verifica los límites antes de enviarlo.

### Pedales nuevos

![Pedales nuevos](docs/prints/pedais-novos.png)

Están en la ventana **Efectos**, en la pestaña **Pedales nuevos**. Los pedales de fábrica no cambian: uno nuevo solo va a la pedalera si haces clic en **Instalar** y eliges cuál reemplaza.

- **Distorsión, overdrive y fuzz:** Sierra Sueca, Metal Hueco, Oro Viejo, Peluche, Chispa y Fuzz Octavado.
- **Octavador:** una y dos octavas por debajo de la guitarra. El modo 0 acepta acordes.
- **Eco Oscuro:** delay analógico oscuro. Las repeticiones pierden brillo y quedan detrás de lo que tocas. Con Tail en 1, terminan de sonar después de apagar el pedal.
- **Modulación:** Coro Dimensión y Caja Giratoria.

Haz clic en **Escuchar y ajustar** para probarlos antes en la computadora. Necesitan el mismo firmware que los efectos propios.

## Copiar un sonido

En **Efectos > Copiar un sonido**:

- **Plugin** (Windows, VST o VST3 de 64 bits): haz clic en **Elegir plugin**, ajusta el sonido en su ventana y haz clic en **Copiar**. Necesita el `.exe` 2.16 o más nuevo.
- **Pedal o aparato**: guarda el audio de prueba, tócalo entero por el aparato, graba el retorno y abre la grabación. En Mac, usa este camino también para los plugins.
- **Solo el nombre**: la IA crea un efecto en el estilo de lo que escribiste.

El programa muestra una nota de 0 a 100 y deja comparar con el original. Copia un efecto por vez. VST es marca de Steinberg.

## Looper

![Looper](docs/prints/looper.png)

Haz clic en **Looper**, al lado de la batería. El panel controla el looper que ya existe en la pedalera: grabar, sobregrabar, tocar, parar, borrar, mitad de velocidad y al revés. También elige si el loop va antes o después de los efectos.

- No hace falta un firmware nuevo.
- La pedalera no le dice al programa qué está haciendo el looper. Si usas el pie y la pantalla a la vez, el panel puede mostrar otra cosa.

## Deshacer y dejar la cadena liviana

![Botones de deshacer y el peso de cada bloque](docs/prints/desfazer-e-peso.png)

- **Deshacer** y **Rehacer** (Ctrl+Z y Ctrl+Y) recorren los cambios del preset abierto, paso a paso.
- **Como estaba** devuelve el preset a lo que está guardado en la pedalera.
- Cada bloque muestra cuánto procesador usa. En la **GP-200LT** el número viene de la pedalera. En la **GP-200** común es una estimación (por eso el `~`): el valor real aparece en su pantalla.
- En la **GP-200LT**, la ventana **Efectos** tiene **Restaurar todo de fábrica**.

## Modo show

1. Haz clic en **Modo show** y agrega tus pistas.
2. Toca la canción y haz clic en **Marcar en este punto** donde el sonido debe cambiar, eligiendo el preset o la escena.
3. Elige por dónde sale la pista. Puede ser por la propia pedalera, por USB.
4. Haz clic en **Tocar**. La barra espaciadora toca y para.

Los cambios se envían un poco antes, para compensar el tiempo de respuesta de la pedalera. Ajústalo en **Adelantar los cambios**. Las canciones se quedan solo en tu computadora.

## Cómo usar

### Windows

1. Usa Windows 10 u 11 con Edge o Chrome.
2. Cierra el programa de Valeton y conecta la pedalera por USB.
3. Abre el `.exe`, haz clic en **Conectar** y haz una **Copia de seguridad**.

El `.exe` no está firmado, así que Windows puede mostrar un aviso. [Mira qué hacer](#puede-contener-malware-qué-hacer).

### Mac

1. Instala Chrome, Edge o Brave. Safari no se comunica con la pedalera.
2. Abre el `.zip` y arrastra el programa a Aplicaciones.
3. El programa no está firmado por Apple y la Mac lo bloqueará la primera vez. [Mira qué hacer](#puede-contener-malware-qué-hacer).
4. Cierra el programa de Valeton, conecta la pedalera por USB, haz clic en **Conectar**, permite el MIDI y haz una **Copia de seguridad**.

Si el programa no abre, abre el archivo `Si la app no abre - ….html`, que viene en el mismo `.zip`, en Chrome, Edge o Brave.

### Actualizar

Son dos cosas separadas: el **programa**, en tu computadora, y el **firmware**, dentro de la pedalera.

**Programa.** Al abrirse, busca una versión nueva aquí en GitHub. Si hay una, aparece **Actualizar a la…** (en la Mac, una ventana pregunta). Tú decides, y nada se instala sin tu sí.

- **Windows, desde la 2.18:** el botón descarga el programa completo, lo verifica y se abre de nuevo solo. Si tienes la 2.17 o una anterior, descarga el `.exe` nuevo aquí una última vez y úsalo en lugar del antiguo. Tus presets y ajustes se quedan.
- **Mac, desde la 2.3:** actualiza desde el programa.

- El archivo descargado se verifica antes de usarlo. En Windows, si la versión nueva no abre bien, el programa vuelve a la original.
- Sin internet, abre normalmente. La búsqueda no envía nada sobre ti ni sobre la pedalera. Solo la IA envía algo, y solo cuando lo pides: [qué envía](#ia).
- A veces una versión necesitará el programa completo nuevo. En ese caso te manda a esta página.

**Firmware.** Nunca cambia solo. Cada programa nuevo ya sabe crear el firmware más nuevo, así que actualiza primero el programa.

![Ventana Firmware](docs/prints/firmware-montar.png)

1. Haz clic en **Firmware**. Con una GP-200LT conectada, la ventana dice qué versión tiene y qué cambia en la nueva.
2. Haz clic en **Crear el firmware** y abre el firmware oficial **V1.8.0** de Valeton. El programa crea el nuestro en tu computadora y guarda el `.bin` en Descargas.
3. Haz una **copia de seguridad** e instala el `.bin` con el programa de Valeton, en **Firmware Update**.

Si no quieres cambiar, sigue usando el programa con el firmware que ya tienes.

El programa en español es independiente de los de portugués e inglés. Puedes tener más de uno, pero deja solo uno abierto y conectado a la vez.

### Qué guarda la copia de seguridad

Los 256 presets y los ajustes generales. Los IR, NAM, SnapTones y efectos propios quedan fuera. Para guardar un sonido entero, usa **Preset completo**.

Las **escenas** también quedan fuera. Restaurar una copia o deshacer un guardado borra las escenas de ese lugar. Guardar en otro lugar lleva las escenas también.

## "Puede contener malware": qué hacer

Este aviso aparece porque el programa no está firmado: las firmas de Apple y de Microsoft se pagan, y este es un proyecto gratuito de un fan. No quiere decir que se encontró un virus, solo que Apple o Microsoft no conocen el programa. Todo el código está abierto aquí, para quien quiera revisarlo. Descárgalo **solo desde esta página**.

### En la Mac

El mensaje dice que la app **no se abrió** y que Apple no pudo verificar si contiene malware.

1. Haz clic en **OK** o **Listo**. **No** hagas clic en "Trasladar a la Papelera".
2. Abre el menú **Apple** (la manzana en la esquina de la pantalla) y entra en **Ajustes del Sistema** (o **Configuración del Sistema**).
3. Haz clic en **Privacidad y seguridad** y baja hasta **Seguridad**.
4. Al lado del nombre de la app, haz clic en **Abrir igualmente** (o **Abrir de todos modos**).
5. Escribe la contraseña de tu Mac o usa Touch ID y confirma.

Solo hace falta la primera vez. El botón desaparece cerca de una hora después del intento: si no está, intenta abrir la app otra vez y vuelve a los Ajustes.

### En Windows

Si aparece la pantalla azul **"Windows protegió su PC"**:

1. Haz clic en **Más información**.
2. Haz clic en **Ejecutar de todas formas**.

Si el navegador retiene la descarga, abre la lista de descargas y elige **Conservar**.

**Nunca desactives el antivirus para usar el programa.** Si el antivirus borra el archivo o señala un virus por su nombre, no lo fuerces: abre un issue con una captura del aviso, el nombre del antivirus y la versión del archivo. Nosotros enviamos el archivo al fabricante del antivirus para que lo revise.

### Comprobar que el archivo es el correcto

La versión 2.35 indica el **SHA-256** de cada descarga en el campo **digest** de la [publicación en GitHub](https://api.github.com/repos/megpietro3-blip/estudio-gp200lt-es/releases/tags/v2.35).

- **Windows:** abre PowerShell en la carpeta de descargas y escribe `Get-FileHash .\` seguido del nombre de tu archivo.
- **Mac:** abre la Terminal y escribe `shasum -a 256 ~/Downloads/` seguido del nombre de tu archivo.

Compara el número con el valor que sigue a sha256: en el campo digest del archivo. Si es distinto, borra el archivo y descárgalo de nuevo desde esta página.

### Windows 11 no encuentra la pedalera

1. Cierra el programa de Valeton: solo un programa a la vez puede hablar con la pedalera.
2. Conecta el cable directo a la computadora, sin hub, y haz clic en **Conectar** otra vez.
3. Si aun así no conecta, haz clic en **Diagnóstico de conexión**, abajo, y envía el texto en un issue.

Mientras lo corregimos, una solución temporal que le funcionó a un usuario: haz clic derecho en el `.exe`, **Propiedades** > **Compatibilidad** y marca **Ejecutar este programa en modo de compatibilidad para Windows 10**.

## Pantallas

Las imágenes se hicieron con una pedalera simulada.

| IA de sonidos | Efecto hecho con la IA |
|---|---|
| ![IA de sonidos](docs/prints/ia-timbre.png) | ![Efecto propio](docs/prints/ia-efeito.png) |

| Modo show | Copiar sonido |
|---|---|
| ![Modo show](docs/prints/modo-show.png) | ![Copiar sonido](docs/prints/copiar-som.png) |

| Pedal en 3D | Delay de cinta |
|---|---|
| ![Pedal en 3D](docs/prints/gp200-3d-drive.png) | ![Delay de cinta](docs/prints/gp200-3d-delay.png) |

### GP-200LT

Pantalla principal:

![Pantalla principal](docs/prints/lt-inicio.png)

Escenas, con los pedales y knobs de cada una:

![Escenas](docs/prints/lt-cenas.png)

Doble cadena de señal (A/B):

![Doble cadena A/B](docs/prints/lt-ab.png)

| NAM (32 slots) | SnapTone |
|---|---|
| ![NAM](docs/prints/lt-nam.png) | ![SnapTone](docs/prints/lt-snaptone.png) |

Ajustes generales:

![Ajustes generales](docs/prints/lt-ajustes.png)

### GP-200 común

Pantalla principal:

![Pantalla principal](docs/prints/gp200-inicio.png)

Escenas, con los pedales y knobs de cada una:

![Escenas](docs/prints/gp200-cenas.png)

Doble cadena de señal (A/B):

![Doble cadena A/B](docs/prints/gp200-ab.png)

| NAM (32 slots) | SnapTone |
|---|---|
| ![NAM](docs/prints/gp200-nam.png) | ![SnapTone](docs/prints/gp200-snaptone.png) |

Ajustes generales:

![Ajustes generales](docs/prints/gp200-ajustes.png)

## Estado

Las pruebas automáticas usan una pedalera simulada y el firmware en un emulador. Todavía falta confirmar todo esto en pedaleras reales:

- los efectos propios, los pedales nuevos, el looper desde el programa y otro modelo por escena, en las dos pedaleras;
- Volumen igual, Copiar sonido y Modo show, con el sonido y los tiempos de una pedalera real;
- las escenas, el color de las luces, el afinador nuevo y la pantalla de escenario, en las dos pedaleras;
- la protección contra trabas y la alineación del NAM;
- la cadena A/B y los knobs nuevos del NAM en la GP-200LT;
- la comunicación con la GP-200 común, y la Ganancia y el Volumen de nuestro firmware para ella;
- el programa de la GP-200LT en una Mac;
- los archivos `.prst` exportados, abiertos en el editor oficial.

## Compilar

Windows (crea los dos `.exe` en `dist`, usando solo el compilador que viene con el sistema):

```powershell
.\build.ps1
```

Mac (crea los dos `.zip` en `dist`; necesita Python 3 con Pillow):

```
python mac/build.py
```

El código de este repositorio se genera a partir del [repositorio en portugués](https://github.com/megpietro3-blip/estudio-gp200lt), donde ocurre el desarrollo: cambian los textos, la lógica es la misma. Los comentarios del código y algunas notas técnicas siguen en portugués. Las pruebas también están allí.

## Carpetas

| Carpeta | Contenido |
|---|---|
| `src/` | GP-200LT: pantalla y lógica |
| `gp200/` | GP-200 común: pantalla y lógica |
| `host/` | Windows: ventana y servidor local (C#) |
| `mac/` | Mac: lanzador y armado de la app |
| `firmware/` | Páginas que crean el firmware |
| `firmware/gp200-fonte/` | Código fuente de nuestro firmware de la GP-200 (GPL-3.0) |
| `firmware/lt-efeitos/` | Código fuente de los efectos propios en la GP-200LT (MIT) |
| `servidor/` | Servidor de la IA (Cloudflare Workers) |
| `docs/` | Paso a paso, imágenes y notas del protocolo |

## Créditos

- **ANLX** v0.4.7: base del firmware completo de la GP-200LT, usado con autorización del autor.
- [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS): el Custom 0.8.4 R1 (GPL-3.0) es la base de nuestro firmware de la GP-200 común, y el mod fue la referencia del formato NAM y de la cadena paralela.
- [GP200_Custom_Editor](https://github.com/Goaltoday/GP200_Custom_Editor) (GPL-3.0): referencia del formato de los mensajes.
- [Neural Amp Modeler](https://github.com/sdatkinson/neural-amp-modeler), de Steven Atkinson: formato `.nam`.
- Otros componentes, licencias y orígenes: [THIRD_PARTY.md](THIRD_PARTY.md).

Proyecto de un fan, gratuito y no oficial, sin relación con Valeton. "Valeton", "GP-200" y "GP-200LT" son marcas de sus dueños y aparecen solo para decir con qué equipo funciona el programa. Los dibujos de la pantalla son nuestros; las figuras oficiales y el firmware oficial no vienen incluidos.

Si eres titular de algún derecho y quieres que algo se corrija, se acredite o se retire, [abre un issue](https://github.com/megpietro3-blip/estudio-gp200lt-es/issues). Respondo y lo ajusto.
