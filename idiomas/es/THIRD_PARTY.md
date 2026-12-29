# Componentes y referencias de terceros

Este archivo dice lo que se sabe del origen de cada parte. Si algo está mal o falta, abre una issue.

| Parte | Origen | Licencia |
|---|---|---|
| Firmware completo de la GP-200LT (`firmware/`) | Basado en el ANLX v0.4.7, con autorización del autor. La página trae solo el parche; el firmware oficial es el de cada persona | Del autor del ANLX; el firmware original es de Valeton |
| Firmware de la GP-200 (`firmware/GP200-firmware-gain-volume.html`, `gp200/src/firmware.json`) | Custom 0.8.4 R1 de [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS), modificado por nosotros. Va solo el parche; el firmware oficial es el de cada persona. [Código fuente de los cambios](firmware/gp200-fonte/) | GPL-3.0; el firmware original es de Valeton |
| `engine/nam_a2lite.js` | Módulo `REXXELNamModels`. El formato que graba se recuperó del Custom Firmware 0.6.3 de [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS) | El repositorio de Goaltoday es GPL-3.0; el archivo no trae licencia propia |
| `engine/gp200usb.js` | Adaptación de `gp200_usb.py`, con comentarios en francés. El archivo no dice el autor ni la licencia | Desconocida. Si eres el autor, avísanos |
| Formato de los mensajes y cadena paralela | Referencia: [GP-200-FIRMWARE-MODS](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS) y [GP200_Custom_Editor](https://github.com/Goaltoday/GP200_Custom_Editor) | GPL-3.0 |
| `engine/nam_engine.js` | Lectura y cálculo de redes `.nam` verificados con NeuralAmpModelerCore | MIT, texto abajo |

## NeuralAmpModelerCore

MIT License

Copyright (c) 2023 Steven Atkinson

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## ToneFX VFX SDK

Los efectos portátiles (`efeitos/vfx`, `efeitos/noite`) usan la interfaz y las funciones matemáticas del [ToneFX VFX SDK](https://github.com/ricardojlrufino/tonefx-vfx-effects-sdk), con licencia MIT. El puente para la GP-200 y el sonido del Eco Oscuro son nuestros.

```text
MIT License

Copyright (c) 2026 VFX Guitar Plugin Spec contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
