# NAM knobs v2: exact laws and what the PC app computes at import

Knob order, names, IDs and range are unchanged: Gain, Volume, Bass, Middle, Treble, Presence, 0-100, default 50.
All at 50 = the plain capture, bit for bit. A .nam holds one setting of an amp; the real amp's controls cannot be recovered from it.

## Signal path (44.1 kHz, float32, blocks of 64)
`input -> voicing -> drive -> capture -> offset removal -> Bass -> Middle -> Treble -> Presence -> makeup x Volume -> guard`

| Knob | Law |
|---|---|
| Gain | `drive(k)` before and `makeup(k)` after the capture, both read from the 21-point curves of the calibration (one point every 5 units, linear interpolation of the linear gains). Above 50 a voicing filter of amount p = voice x (k-50)/50 is added before the capture: low shelf 200 Hz Q 0.7071, -18 dB x p; bell 1100 Hz Q 0.5, +8 dB x p |
| Volume | linear amplitude k/50: 0 mute, 20 = -8 dB, 50 = 0, 100 = +6 dB (the stock amps' own law) |
| Bass | low shelf 210 Hz, Q 0.55, -15 dB at 0, +11 dB at 100 |
| Middle | bell 650 Hz, Q 0.5, -12 / +9 dB |
| Treble | bell 2300 Hz, Q 0.45, -13 / +10 dB |
| Presence | high shelf 5200 Hz, Q 0.65, -14 / +14 dB |

- Filters: RBJ cookbook biquads (`bq` in `src/kmodel.js`; shelves use the Q form); dB is linear in the knob on each side of 50.
- Drive ceiling: extra drive is limited so the block peak at the capture's input stays <= `ceil` (release 0.12 s, never below 1x), because captures misbehave outside their training range. It also fades out between -55 and -70 dBFS peak, so silence is not amplified by it.
- Offset removal: 4 Hz tracker, faded in over the first 10 units that Gain or a tone knob is away from 50. Not active for Volume alone.
- Guard: reduces only what the knobs added, when the peak would pass max(1.5, the capture's own held peak); attack 16 samples, release 0.25 s.
- Smoothing: each knob moves 7 % of the remaining way per 1.45 ms block, at most 1 unit per block; gains and filter coefficients are ramped per sample. NaN or infinity counts as 50; other values are limited to 0-100.

## What the app does at import
Embed `src/kmodel.js` and `src/record.js` (plain JS, no dependencies; browser globals `KnobsV2`, `KnobsV2Record`).

```js
const cal = KnobsV2.calibrate(x => runNetwork(x), {tick: f => progress(f)});   // Float32Array in and out, 48 kHz, fresh network state on each call
KnobsV2Record.attach(body, cal);                                               // body = the 0x2000-byte slot body, record already in 0..0x1D7F
```

- `runNetwork` runs the capture as the pedal does (A2 Lite, no loudness normalisation), restarting from a settled, silent state on every call.
- It takes about 16-20 network runs of 3.2 s. Run it in a worker.
- `calibrate` throws on a silent or unstable capture. Then send the body without a calibration block (zeros).
- `attach` must come after the record is complete: it copies the record's CRC-32 (offset 8). The block lies inside the 0x2000-byte body the app already sends in message 0x1013 (value: 0x18-byte header + body), so compute that header's u32 at offset 4 (sum of all body bytes) after `attach`.
- Older apps send zeros there, and the pedal uses its generic curves.

## Calibration block: 256 bytes at 0x1E00 of the slot body (flash 0x459E00 + 0x2000 x slot), little endian

| Offset | Type | Content | Accepted |
|---|---|---|---|
| 0x00 | u32 | magic 0x324C434B, bytes `4B 43 4C 32` ("KCL2") | exact |
| 0x04 | u32 | CRC-32 of the capture = u32 at offset 8 of the slot record | must equal the stored capture's, otherwise generic curves |
| 0x08 | u32 | CRC-32 (zlib) of bytes 0x10-0xFF of this block | exact |
| 0x0C | u32 | version 2 | exact |
| 0x10 | f32 | ceil | 0.25 to 4 |
| 0x14 | f32 | voice | 0 to 1.5 |
| 0x18 | 8 bytes | reserved, 0 | |
| 0x20 | 21 x f32 | drive at Gain 0, 5, ... 100 (linear) | 0.0005 to 64; entry 10 (0x48) exactly 1.0 |
| 0x74 | 21 x f32 | makeup at Gain 0, 5, ... 100 (linear) | 0.0005 to 64; entry 10 (0x9C) exactly 1.0 |
| 0xC8 | 56 bytes | reserved, 0 | |

Slot bytes 0x1D80-0x1DFF and 0x1F00-0x1FFF stay 0. Any failed check means the generic curves; the capture still loads. Generic curves (straight lines in dB): drive -16 dB at Gain 0 to +4 dB at 100, makeup +2.5 to -2.5 dB, voice 1, ceil 1. They are bounded so an unknown capture cannot jump in loudness; Gain is weaker than with a calibration. A rename keeps the block; replacing the capture removes it.

## Check your integration
`vectors.json` (made by `src/vectors.js`) has three memoryless stand-in captures with the resulting curves and the full 256-byte block.
Compare dB curves within 0.05 dB; the exact bytes can differ in the last digits between JavaScript engines. `KnobsV2Record.encode` for a given `cal` must match byte for byte.
The curves are always computed from the imported capture; nothing in the app or pedal is fitted to particular files.
