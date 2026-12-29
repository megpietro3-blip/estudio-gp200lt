# Third-party components and references

This file says what is known about the origin of each part. If something is wrong or missing, open an issue.

| Part | Origin | License |
|---|---|---|
| Full GP-200LT firmware (`firmware/`) | Based on ANLX v0.4.7, with the author's permission. The page contains only the patch; the official firmware is the user's own | The ANLX author's; the original firmware belongs to Valeton |
| GP-200 firmware (`firmware/GP200-firmware-gain-volume.html`, `gp200/src/firmware.json`) | [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS)'s Custom 0.8.4 R1, modified by us. Only the patch is included; the official firmware is the user's own. [Source code of the changes](firmware/gp200-fonte/) | GPL-3.0; the original firmware belongs to Valeton |
| `engine/nam_a2lite.js` | `REXXELNamModels` module. The format it writes was recovered from [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS)'s Custom Firmware 0.6.3 | Goaltoday's repository is GPL-3.0; the file carries no license of its own |
| `engine/gp200usb.js` | Port of `gp200_usb.py`, with comments in French. The file does not state its author or license | Unknown. If you are the author, let us know |
| Message format and parallel chain | Reference: [GP-200-FIRMWARE-MODS](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS) and [GP200_Custom_Editor](https://github.com/Goaltoday/GP200_Custom_Editor) | GPL-3.0 |
| `engine/nam_engine.js` | Reading and computing `.nam` networks, checked against NeuralAmpModelerCore | MIT, text below |

## NeuralAmpModelerCore

MIT License

Copyright (c) 2023 Steven Atkinson

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## ToneFX VFX SDK

The portable effects (`efeitos/vfx`, `efeitos/noite`) use the interface and math functions of the [ToneFX VFX SDK](https://github.com/ricardojlrufino/tonefx-vfx-effects-sdk), under the MIT license. The bridge to the GP-200 and the sound of Dark Echo are ours.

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
