# GP-200LT Dual Chain (A/B): control and storage protocol, version 1

Status: BUILT, emulator-tested, never run on a pedal. Only images named `...DUALCHAIN_EXPERIMENTAL...` answer message 0x1003; every other image ignores it and plays the preset in series.

## 1. Model
The pedal still has ONE list of 11 positions (0 = first in the signal path). Three numbers, each 0..11 and `start <= split <= end`, cut it:

    positions 0 .. start-1        common, before the split
    positions start .. split-1    path A
    positions split .. end-1      path B
    positions end .. 10           common, after the merge

- Both paths get the same input: the signal arriving at `start`.
- They are POSITIONS IN THE PLAYING ORDER, not block numbers. Moving a block across a border on the pedal or in the app moves it to the other path. To "put a block in path B", reorder the chain and/or change the borders.
- An empty path is legal and is a dry path (start = split: A is dry; split = end: B is dry).
- Each block runs once, as before. Two copies of one effect are made with a second block, as today.

Merge, per channel: `out = gA * A + gB * B`
- `t = blend/100; s = t*t*(3-2*t); gA = sqrt(1-s); gB = sqrt(s)`. 0 = only A, 100 = only B, 50 = both at -3.01 dB.
- If both paths carry the same signal, 50 is 3 dB louder than either path alone.
- `invert` = 1 changes the sign of B.
- `align` -95..95 samples at 44.1 kHz since firmware 2.3 (-32..32 before): positive delays A, negative delays B.
- pan of each path -100..100 is a balance control: pan > 0 multiplies LEFT by (100-pan)/100; pan < 0 multiplies RIGHT by (100+pan)/100. 0 changes nothing.

FX loop: send/return positions keep working. A tap at position p belongs to the path of position p; at p = end it is after the merge.
No-Cab output setting: with "No Cab" on one output only, the stock firmware runs the CAB block after the whole chain for the other output. That stays true even if the CAB sits in A or B: it then acts on the mix. Show a warning in that case.

## 2. Message (same SysEx framing and nibble coding as every other TLV, see gp200_app_protocol\PROTOCOL.md)
Type **0x1003**, little-endian. Unused by Valeton on GP-200LT 1.8.0 and GP-200 1.8.0.

**GET**, command 0x11: TLV `03 10 04 00 | 01 00 00 00` (byte 0 of the value = protocol version 1).

**SET**, command 0x12: TLV `03 10 0C 00 |` 12-byte value:

| offset | type | field | range |
|---|---|---|---|
| 0 | u8 | version | 1 |
| 1 | u8 | enable | 0 or 1. With 0 all other fields are ignored and the stored words become 0 |
| 2 | u8 | start | 0..11 |
| 3 | u8 | split | start..11 |
| 4 | u8 | end | split..11 |
| 5 | u8 | invert | 0 or 1 |
| 6 | i8 | align | -95..95 (-32..32 before firmware 2.3) |
| 7 | u8 | blend, in steps of 0.5 % | 0..200 (100 = 50 %) |
| 8 | i8 | pan A | -100..100 |
| 9 | i8 | pan B | -100..100 |
| 10 | u16 | reserved | 0 |

**Reply** to both, command 0x12: TLV `03 10 14 00 |` 20-byte value:

| offset | type | field |
|---|---|---|
| 0 | u8 | version = 1 |
| 1 | u8 | enabled in the edit buffer (0/1) |
| 2..9 | | start, split, end, invert, align, blend, pan A, pan B as in SET; when not enabled: 0,0,0,0,0,100,0,0 |
| 10 | u8 | result: 0 = OK; 1 = SET refused, nothing changed (bad version, length or value) |
| 11 | u8 | running: 1 = the audio code is using a split now. It may lag a SET by one audio block |
| 12 | u32 | stored word 13 |
| 16 | u32 | stored word 14 |

Rules for the app
- After connecting, GET. No reply within 1 s = firmware without Dual Chain: hide the controls.
- GET again after every preset change, preset write or preset message from the pedal. The pedal does not announce chain changes on its own.
- A SET acts on the edit buffer and the sound at once and marks the preset as edited. It is kept only when the preset is SAVED, on the pedal or by the app.
- Always send the complete state. Wait for the reply before the next SET (while dragging, send the newest value when the reply arrives).
- NEVER send parameter 13 or 14 with the live parameter message (type 0x05): a number the model lacks changes the model's first knob.
- Example SET, A = positions 2..4, B = 5..6, merge at 7, blend 50 %: `03 10 0C 00 01 01 02 05 07 00 00 64 00 00 00 00`
- Example OFF: `03 10 0C 00 01 00 00 00 00 00 00 00 00 00 00 00`

## 2b. Load report (firmware 2.3)
GET with value `03 00 00 00`, command 0x11. Reply: 64-byte value.

| offset | type | field |
|---|---|---|
| 0 | u8 | 3 |
| 2 | u8 | align limit (95) |
| 3 | u8 | number of blocks (11) |
| 4 | u32 | mask of paused blocks |
| 8 | u32 | cycles of the last audio block |
| 12 | u32 | peak since the previous report |
| 16 | u32 | budget: 870748 cycles for 64 samples |
| 20.. | 11 x u32 | cycles of each block |

Older firmware answers with the 20-byte state of version 1 (byte 0 = 1): no report. Above 95 % of the budget the firmware pauses blocks: first those switched off, then MOD/DLY/RVB, PRE/WAH/DST/NR/EQ, AMP, NAM and CAB; never VOL. It tries again whenever an effect, its on/off state or the preset changes. The pause is not stored.

## 3. Storage in the preset
**(Changed 2026-12-22: word 2 moved from block 9 slot 14 to block 8 slot 13. The base firmware uses slot 14 of every block to remember the family of an emptied (NONE) block.)**
Two float32 values, **slot 13 of block 9** and **slot 13 of block 8** (records of type 0x14, block byte 9 and 8), written here as u32. Record byte offset = 12 + 4*13 = 64.

- **word 1, block 9 slot 13** = `0x4A500000 | end<<16 | split<<12 | start<<8 | invert<<7 | (align+32)`
- **word 1 for align -95..-33 (firmware 2.3)** = `0x4A600000 | end<<16 | split<<12 | start<<8 | invert<<7 | (-align)`, low field 33..95. The first form covers -32..95. Older firmware reads the second tag, or a low field above 64, as OFF.
- **word 2, block 8 slot 13** = `0x46000000 | blend<<16 | (panB+100)<<8 | (panA+100)`, blend in 0.5 % steps 0..200

The split is ON only if both tags match (word 1 bits 31..20 = 0x4A5 or 0x4A6, word 2 bits 31..24 = 0x46) and every field is in range. Anything else, zero, NaN and infinity included, means OFF: plain series. All valid words are ordinary finite floats.

- No model uses slot 13 (highest used model slot is 12); choosing another effect, or NONE, in blocks 8 and 9 leaves it alone.
- Whole-preset read and write carry all 15 slots unchanged, so an app may also set the split there. To switch it off write 0 to both.
- Existing presets have no valid tags: OFF.
- **Older firmware / stock firmware / official app:** the words are carried or ignored; the preset plays in series, so its tone and level differ. An editor that rebuilds a preset from only the parameters it knows would drop the words (= split off). Not tested with the official app.
- **Scenes:** the split belongs to the preset, not to the scene: all scenes share it. **Footswitches** that switch blocks on or off act inside the paths as usual.
- NOT compatible with the GP-200 0.8.2 mod's own chain words (block 10, slots 13/14; block 0/1 slot 13). They are ignored here, and that mod ignores ours.
