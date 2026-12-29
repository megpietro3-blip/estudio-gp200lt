# Componentes e referências de terceiros

Este arquivo diz o que se sabe da origem de cada parte. Se algo estiver errado ou faltando, abra uma issue.

| Parte | Origem | Licença |
|---|---|---|
| Firmware completo da GP-200LT (`firmware/`) | Baseado no ANLX v0.4.7, com autorização do autor. A página traz só o patch; o firmware oficial é o da própria pessoa | Do autor do ANLX; o firmware original é da Valeton |
| Firmware da GP-200 (`firmware/GP200-firmware-ganho-volume.html`, `gp200/src/firmware.json`) | Custom 0.8.4 R1 do [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS), modificado por nós. Vai só o patch; o firmware oficial é o da própria pessoa. [Código-fonte das mudanças](firmware/gp200-fonte/) | GPL-3.0; o firmware original é da Valeton |
| `engine/nam_a2lite.js` | Módulo `REXXELNamModels`. O formato que ele grava foi recuperado do Custom Firmware 0.6.3 do [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS) | O repositório do Goaltoday é GPL-3.0; o arquivo não traz licença própria |
| `engine/gp200usb.js` | Porte de `gp200_usb.py`, com comentários em francês. O arquivo não diz o autor nem a licença | Desconhecida. Se você é o autor, avise |
| Formato das mensagens e cadeia paralela | Referência: [GP-200-FIRMWARE-MODS](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS) e [GP200_Custom_Editor](https://github.com/Goaltoday/GP200_Custom_Editor) | GPL-3.0 |
| `engine/nam_engine.js` | Leitura e cálculo de redes `.nam` conferidos com o NeuralAmpModelerCore | MIT, texto abaixo |

## NeuralAmpModelerCore

MIT License

Copyright (c) 2023 Steven Atkinson

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## ToneFX VFX SDK

Os efeitos portáteis (`efeitos/vfx`, `efeitos/noite`) usam a interface e as funções de matemática do [ToneFX VFX SDK](https://github.com/ricardojlrufino/tonefx-vfx-effects-sdk), sob licença MIT. A ponte para a GP-200 e o som do Breu são nossos.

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
