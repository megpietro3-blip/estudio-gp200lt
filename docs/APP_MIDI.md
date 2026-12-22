# GP-200LT: settings messages for our app

Sources: (A) bytes the official exe produced from its own UI against the emulated pedal, captured before the static-only limit; (B) official exe read statically; (C) emulated LIVE firmware (`fw.bin`, sha256 `adc93748...fc20625`): read, change, read back, restore, out of range. Nothing here was sent to a real pedal.

PROVEN = A or B gives the message and C confirms it. PARTLY = the gap is named. UNPROVEN = do not build on it.

## 0. Conventions

Frame: `F0 21 25 7E 47 50 2D 32 cmd n&7F n>>7 off&7F off>>7 <payload as hi/lo nibbles> F7`, at most 183 payload bytes per frame. cmd `11` = read, `12` = write; the pedal answers with cmd `12`.
Bytes below are the payload before nibble splitting: `type u16LE, length u16LE, data`. All numbers are little-endian.
`P` = the prefix `00 00 04 00 00 00 pp pp` (pp pp = current preset, 0-255). It goes in the same message, before the preset-level record.
Full example, Input Level = 7: payload `08 10 04 00 01 00 07 00`; frame `F0 21 25 7E 47 50 2D 32 12 08 00 00 00 00 08 01 00 00 04 00 00 00 01 00 00 00 07 00 00 F7`.

**Storage.** Global settings, footswitches and global EQ change RAM at once and set a dirty flag. Nothing is written to flash at that moment. The firmware's periodic routine (0x9918) saves the settings block about 10 passes after the last change (sector 0x7FF000, seen in the emulator). There is no save message. Let the pedal sit a few seconds before power off, and do not stream slider values faster than needed.
Preset-level records (sections 3 and 5) change only the edit buffer; they need the normal preset save.

## 1. Global settings, type 0x1008: PROVEN

Read `08 10 04 00 [id u16] 00 00` cmd 11. Write `08 10 04 00 [id u16][value i16]` cmd 12. Both answer `08 10 04 00 [id][value now in force]` (cmd 12). Use the answer as the truth: the pedal clamps some values.

Read everything at once: `07 10 00 00` cmd 11 -> `07 10 48 00` + 72 bytes. "Table" is the offset inside those 72 bytes.

| id | Setting | Values to send | Table | Out of range |
|---|---|---|---|---|
| 01 | Input Level (dB) | -20..20 | 06 | clamped |
| 02 | Input Mode | 0 A.GT, 1 E.GT, 2 Line | 08 | 3 is accepted: never send |
| 03 / 04 | No Cab Mode L / R | 0/1 | 0a / 0c | non-zero = 1 |
| 05 | USB Rec Level (dB) | -20..20 | 0e | clamped |
| 06 / 07 | Rec Mode L / R | 0 Dry, 1 Wet | 10 / 12 | non-zero = 1 |
| 08 | AUX to USB | 0/1 | 14 | non-zero = 1 |
| 09 | Monitor Level (dB) | -20..20 | 16 | clamped |
| 24 | Auto Cab Match | 0/1 | 46 | |
| 28 | Display Mode | 0 Footswitch, 1 Patch, 2 Signal Chain | 39 | not checked: never send above 2 |
| 0e | MIDI In Source | 0 DIN, 1 USB, 2 Mixed | 1c | becomes 0 |
| 0f / 10 | Input Channel DIN / USB | 0 Omni, 1-16 | 1e / 20 | capped at 16, **negatives stored** |
| 11 / 12 | Output Channel DIN / USB | 0 Omni, 1-16 | 22 / 24 | same |
| 13 | MIDI Clock Source | 0 Internal, 1 DIN, 2 USB, 3 External, 4 Mixed | 26 | becomes 0 |
| 14 / 15 | Clock Out DIN / USB | 0/1 | 28 / 2a | one write answers both ids |
| 18 | FS Template | 0 Patch, 1 Stomp, 2 User | 30 | becomes 0 |
| 23 | FS (bank select) Mode | 0 Wait, 1 Initial | 44 | |
| 1e | Global EQ on/off | 0/1 | 3a | |

`06 10 00 00` cmd 11 -> 846 bytes with everything: the 0x1007 table (offset 0), drum 0x1002 (4c), 0x1010 (58), 0x1000 (60), global EQ 0x1004 (6a, 0x7c data bytes), 20 style names 0x0A (ea), three footswitch tables 0x100E (2ca). Offsets are hex from the start of the payload.

### External EXP / footswitch jacks (LT page): PROVEN

Same 0x1008 message.

| id | LT label | Values | Table |
|---|---|---|---|
| 0d | EXP/FS 1 Mode | 0 EXP, 1 Single FS, 2 Dual FS | 2c |
| 1a / 1c | EXT FS 1 / EXT FS 2 | function code (section 2) | 32 / 34 |
| 0c | EXP/FS 2 Mode | 0 EXP, 1 Single FS, 2 Dual FS | 2d |
| 1f / 21 | EXT FS 3 / EXT FS 4 | function code | 3c / 40 |

The numbering is not in id order: 0d is jack 1 and 0c is jack 2 (exe: state bytes 0x840/0x841 against artwork `en_lt_settings_bg_exp 1_x / 2_x`). None of these six values is checked by the pedal, so our app must send only listed ones. In Single mode the page enables only the first switch of that jack; in EXP mode, neither.

Ids 1b, 1d, 20, 22 are stored too (table 33, 35, 3e, 42) and look like the HOLD side of these switches. The app never sends them: UNPROVEN, do not send.

## 2. Footswitch assignment, type 0x100F: PROVEN (LT slot numbers from the exe only)

Read `0F 10 04 00 [template] 00 [slot] 00` cmd 11. Write `0F 10 04 00 [template] 00 [slot] [function]` cmd 12. Both answer `0F 10 04 00 [template] 00 [slot] [function]`.
All at once: the three `0E 10 28 00 [template u16] ...` records in the 0x1006 answer. Each holds 40 data bytes; the 20 functions, in slot order, are the last 20.

Template: 0 Patch, 1 Stomp, 2 User. The template in use is 0x1008 id 18; Wait/Initial is id 23.

LT slots: FS1 TAP 0, HOLD 1; FS2 2/3; FS3 4/5; FS4 6/7; FS1+2 = 0x11, FS2+3 = 0x12, FS3+4 = 0x13. Slots 8-0x10 belong to the 8-switch GP-200: leave them alone. The LT mapping comes from the exe's LT branch (0x467b51, 0x4670a0, table 0x4676e0). The firmware stores every slot, but its LT button scan was not traced, so try one combo on the real pedal first.

Functions: 00 None, 01-04 CTRL1-4, 05 Looper, 06 Drum, 07 Tuner, 08 TAP, 09 Bank+, 0A Bank-, 0B Patch+, 0C Patch-, 0D-10 Patch A-D, 11 Bank, 12 Drum Patch+, 13 Drum Patch-, 14 EXP1 A/B, 15 MIDI, 17-1A CTRL5-8. 16 is not offered.
Menus seen on the 8-switch page: TAP offers all; HOLD offers no CTRL and no TAP; combos offer no TAP; EXT FS offers no MIDI. The LT page was not opened, so its menus are PARTLY proven.

Out of range: template above 2 or slot above 0x13 is ignored on write, with no answer. **The function code is not checked** (1B and FF were stored). **Reads are not bounds-checked**: never read outside those limits.

## 3. CTRL assignment in a preset, type 0x0F: PROVEN

Read `P 0F 00 08 00 [ctrl 0-7] 00 00 00 00 00 00 00` cmd 11 -> `0F 00 08 00 [ctrl][state] xx xx [mask u32]`.
Write `P 0F 00 08 00 [ctrl] 00 00 00 [mask u32]` cmd 12. No 0x0F answer; the first edit of a preset answers `11 10 04 00 01 00 01 00` (edited flag). Read back to confirm.
Mask bit = block: 0 PRE ... 7 MOD, 8 DLY, 9 RVB, 10 VOL (observed: 0, 1 WAH, 7, 10). Bits 11-31 hold leftovers in stored presets: read, change only bits 0-10, write back.
`state` (byte 5) comes from a separate byte in RAM and the write ignores it; its meaning is UNPROVEN. `xx` is noise. ctrl above 7 is ignored on write and must not be read.

## 4. Global EQ, type 0x1005: PROVEN

Read `05 10 08 00 [id u16] 00 00 00 00 00 00` cmd 11. Write `05 10 08 00 [id u16] 00 00 [float32]` cmd 12. Both answer the same record with the value in force. On/off is 0x1008 id 1e.

| id | Meaning | Limits enforced by the pedal |
|---|---|---|
| 01 | Low Cut frequency | 19-20000 Hz, 19 = OFF |
| 08 / 0a / 09 | Band 1 freq / gain / Q | 20-20000 Hz / -20..20 dB / 0.1-10 |
| 0c / 0e / 0d | Band 2 | same |
| 10 / 12 / 11 | Band 3 | same |
| 14 / 16 / 15 | Band 4 | same |
| 1c | High Cut frequency | 20-20001 Hz, 20001 = OFF |
| 1e | Volume | 0-100 |

Finite values are clamped. **NaN is stored as it is**: check for a finite number before sending. Ids 00, 02-07, 0b, 0f, 13, 17-1b, 1d exist but the app's page does not use them: do not send. Ids above 1e: no answer.

## 5. Patch style, tempo and quick access: PROVEN

Patch values: read `P 06 00 04 00 [id u16] 00 00` cmd 11, write `P 06 00 04 00 [id u16][value i16]` cmd 12, answer `06 00 04 00 [id][value]`.
- id 1 Tempo (BPM): **any number is stored**. The official limits were not captured, so our app must impose its own.
- id 2 Style: index 0-19. Cut to one signed byte and not checked: never send above 19 or below 0.
- Also 0 Volume 0-100, 3/4 FX Send/Return 0-100, 5 FX mode 0/1 (others ignored), 6 Pan (signed, 0 centre; -100 and 100 were stored, not clamped).

Style names: read `0A 00 14 00 [idx u16] 00 00 + 16 zero bytes` cmd 11 -> same record with 16 characters. 0-11 factory, 12-19 user. Never read above 19 (not bounds-checked).
Rename: `0A 00 14 00 [idx u16] 00 00 [16 chars]` cmd 12, no answer. The list is shared by all presets and saved with the global settings. Only 12-19: the pedal also lets factory names be overwritten.

Quick access: read `P 10 00 04 00 [knob 0-2] 00 00 00` cmd 11, write `P 10 00 04 00 [knob][target][param] 00` cmd 12, answer `10 00 04 00 [knob][target][param] 00`.
Target: 0-0A = block position with its parameter index; **0B Patch Volume, 0C Patch Tempo, FF OFF** (param 00). The target is not checked (0D was stored): send only these. Knob above 2 is ignored.

## 6. Never send

| Message | Why | Basis |
|---|---|---|
| 0x1008 id **27**, any value, **read or write** | Reset. 0 resets the footswitch table and rewrites the settings sector at once; 1-5 call the same reset routine with other scopes (not run; treat as factory resets). The handler ignores the command, so a read also resets | emulator + code |
| 0x1008 id **29** | Erases a stored capture: values 0-10 (hex) go to the stock delete routine; 40-5F erased a flash sector of the added capture area in the LIVE image | code; 40 and 5F seen erasing |
| 0x1008 id **17** | Calls a storage routine for user item 0-13 (hex), apparently IR delete | code; effect not run |
| 0x1008 id 16 | Selects the pedal's string table (language, by the look of it); not checked | code |
| 0x1008 ids 0a, 0b, 19, 1b, 1d, 20, 22, 25, 26 | No handler, read-only, or never sent by the app | emulator |
| 0x2007 / 0x2008 | Moves stored presets immediately | emulator |
| 0x2009, 0x200D-0x200F and other 0x20xx not in PROTOCOL.md | Look like transfer/update; not studied | handler table only |
| 0x1009, 0x1012 writes; 0x1002, 0x1004, 0x100C, 0x1011, 0x1013, 0x1015 writes | Bulk or storage records not studied here. Use only what PROTOCOL.md proves | handler table only |

Calibration: no calibration message was identified, which does not prove that none exists. Whitelist: our app should send only the ids and values listed in sections 1-5.

**Footswitch LEDs.** No setting labelled as LED control was found, and the LED driver was not traced. Treat these as possibly changing the LEDs, because they change what a switch does or which mode is shown: 0x100F, 0x1008 ids 18, 23, 28 and 27, and CTRL masks. After changing one, the LEDs-off behaviour needs a check on the real pedal.

## 7. Already known: crash and layout

- The official app crashes at 0x598442 when the pedal reports an effect code missing from its XML: lookup 0x592A30 returns -1 and the caller uses it as an index. A second site, 0x5BEAE0 (paint), follows a null pointer.
- The XML `Module` attribute decides which block owns a selection (0x579A10). Missing artwork draws nothing and does not crash.
- Settings window 990x909: Generals, Footswitch, EXP/Footswitch, Global EQ, MIDI, Firmware Update, About, Help, Release Notes. Patch Setting 1154x600: CTRL, EXP, Quick Access Para, FX Loop. Main window 1734x937. Opening settings sends nothing; the values are read at connection.
- The screenshots in `work\ui\` show the 8-switch GP-200 footswitch and EXP pages. The LT pages have 4 switches, 3 combos and 2 jacks; their artwork is in `test\app_xml\Resource\GP-200\LT\Settings\`.
