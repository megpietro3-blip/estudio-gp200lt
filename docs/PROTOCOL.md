# GP-200LT ANLX v0.4.7 + NAM LIVE: model IDs and block swap over USB-MIDI

Worked byte examples with full SysEx frames: `vectors.json`. [D] = read in the disassembly, [E] = run in the emulator on the LIVE image, [I] = inferred. Nothing was run on the pedal. ST = 0x2025F53C.

## 1. Terms
- **pos** = block number 0..10 (the byte in the messages), not its place in the chain. Chain order is a separate list. Native family of pos = pos.
- **index** = ordinal in the family list = `Index` in algorithm.xml. It is NOT the low bits of the native ID.
- Families and counts in this build [E]: 0 PRE 31, 1 WAH 6, 2 DST 43, 3 AMP 83, 4 NR 4, 5 CAB 90 (70 factory + 20 user IR), 6 EQ 6, 7 MOD 28, 8 DLY 22, 9 RVB 15, 10 VOL 1, 11 (0x0B) NAM 32.
- NONE = index equal to the count.

## 2. ID forms (u32, little-endian on the wire) [D 0x8018D438 encode, 0x8018D4DC decode; E]
| Case | ID |
|---|---|
| model in its own position | native ID, as in algorithm.xml (AMP 0x07000001, SnapTone 6 = 0x0F00000A) |
| model of another family | `0xE9000000 | family<<16 | index` (RVB #2 in the AMP block = 0xE9090002) |
| NONE, own or other family | same E9 form, index = count (AMP NONE = 0xE9030053, RVB NONE = 0xE909000F) |
| NAM, any position | `0xEA0B0000 | slot` (slot 0..31), NAM NONE = 0xEA0B0020 |

- The pedal only ever emits native, E9 and EA. On input E5, E6, E7, E8 and E9 mean the same thing. 0xE90B00nn is accepted as NAM and comes back as EA. 0xE9030005 in the AMP position comes back as the native ID.
- A native ID of family F is accepted only in pos F. Elsewhere it is ignored (section 3).

## 3. Live "change effect" (12/14) [D 0x14DE8 -> 0x8018D4DC -> 0x8018D604; E]
Payload after nibble decoding = TLVs: `00 00 04 00 00 00 00 00` + `16 00 08 00 pos xx xx xx ID[4]`. The full 32-bit ID is read, so E9/EA codes fit in the normal message.

**Live swap works.** Effect: family map, index, stored ID and default parameters are updated and the loader loads the new module. The pedal answers with the confirmation `16 00 08 00 pos xx xx xx ID[4]` (12/0C), carrying the resulting ID, followed by three type-0x10 records. Sending a native ID of pos returns the block to its own family.

**Always compare the ID in the confirmation with the ID sent; no confirmation = not applied properly.**

| Sent | Result |
|---|---|
| valid E9/EA/native, index different from the current one | applied, confirmed |
| **valid, other family, but index EQUAL to the current index** | **half applied, NO confirmation:** the new module plays, but stored ID and parameters stay old. See 3.1 |
| E9 index > count, family > 11, EA slot > 0x20, EA family not 0x0B | block goes to model 0 of its NATIVE family (confirmed with that ID, or silent if index 0 was already selected) |
| native ID unknown, or of another family | not applied, no confirmation; but if the block was swapped, its family silently reverts while the ID stays old |
| E9/EA to **pos 5 (CAB)** | ignored: this handler looks only in the cab list (0x14E2A). Use a whole-preset write |
| native cab ID to pos 5 **while pos 5 holds a swapped block** | WRONG MODEL: the cab's ordinal is applied to the family now in the block (0x0A000024 gave amp #28, confirmed as 0xE903001C). Return to a cab with a whole-preset write [E] |
| pos > 10 | ignored |

### 3.1 Safe recipe (blocks other than 5)
1. If the family changes and the new index equals the current index, first send NONE of the new family (index = count; if the wanted item is itself NONE, send index 0) and wait for its confirmation.
2. Send the wanted ID and wait for a type-0x16 confirmation carrying exactly that ID.
3. If none arrives, send the previous ID again (section 4) and tell the user it did not fit.

Test [E]: 16,000 random swaps with this recipe (4 seeds, 3 filled NAMs) left no block inconsistent. All 3,730 combinations of block (except 5), family and index were also sent one by one from factory preset 0: every one was confirmed with the right ID and defaults, except DLY #21 as an extra block, refused for memory in all 9 foreign blocks.

## 4. Refusals (live)
The pedal never sends an error. A refusal = no 12/0C confirmation. Causes [D 0x801D9200, 0x8018D6A8; E]:
- **Second NAM:** a filled NAM slot while another block holds a filled NAM. Empty slots do not count.
- **Memory:** the whole chain must fit. Example: AMP SnapTone 1 in blocks 3, 0, 1, 2 fits; a fifth in block 6 is refused. DLY #21 does not fit beside the delay of factory preset 0.

**A refused swap is not harmless:** the family map has already changed, so the block now plays the OLD index in the NEW family (e.g. an amp in the EQ block) while reads still return the old ID. **Recovery: send the old ID again.** That restores the map; since the index is unchanged there is again no confirmation, which is normal here. [E]

To move a NAM between blocks: replace it in the first block, wait for the confirmation, then select it in the second.

## 5. Preset read and write
- Block record = 72 bytes: `14 00 44 00 pos on 0F 00 ID[4] float32[15]`. ID at record +8, parameters at +12 + 4*slot.
- First record at 0x78 in the 1176-byte read response, 0x80 in the 1184-byte write payload, 0xA0 in the 1224-byte .prst (ID at 0xA8 + 72*pos; checked on a .prst made by an earlier tool, not on one saved by the official app). Its checksum is the big-endian u16 at 0x4C6 = sum of bytes 0..0x4C3.
- **Reads return the E9/EA IDs exactly as stored** (edit buffer and stored preset). [D 0x14B22, E]
- There is no family map in the preset. On load the firmware derives it from each ID (0xA304 -> 0x8018D4DC). [D, E]
- **Writing a whole preset with E9/EA IDs works for every block, CAB included** (1,907 writes: every model in blocks 3 and 5, every third in the others; stored and edit-buffer IDs all correct), and if it is the active preset it is reloaded at once. The reply is TLV `10 20 04 00 00 00 00 00`; it acknowledges the storage only, not that the chain fits. Parameters are stored as sent, no defaults and no range check. [E]
- On load, if the chain does not fit (memory, second NAM, or an unknown native ID), the firmware turns blocks into NONE from block 10 downwards until it fits. This changes the edit buffer only; the stored preset keeps the sent IDs. **After writing, read the edit buffer and compare the 11 IDs.** [D 0x8018DB74, E]
- An invalid E9 loads model 0 of the block's native family. E5..E8 are rewritten as E9 in the edit buffer.
- **Writing a preset that is NOT active can disturb the one playing:** for blocks named in the written preset's EXP/CTRL (9) and quick-knob (3) assignments, the LIVE family map takes the written preset's family. Reloading the active preset repairs it [E]. [D 0x14964/0x1499A, E]

## 6. Parameters after a swap
- Live parameter message (12/18): TLV `05 00 0C 00 pos param xx*6 float32`. `param` = the parameter ID byte of the model now in the block = its slot 0..14 in the preset. Same numbering and ranges as that model has in its own family, i.e. `ID` (not `idx`) of the knob in algorithm.xml: some models skip a number, e.g. Slapback Trail is ID 4, idx 3. [D 0x14E4C, E]
- A model change writes the new model's defaults into its own slots. **Slots the new model does not use keep old values**: ignore them. [E]
- Values outside the range are clamped. **NaN is not caught and is stored.** [E]
- **A parameter number the model lacks (even 200) changes the model's FIRST knob.** [E]
- **On a NONE block any parameter message changes the family:** value 0..11 = family number, model 0. Never send parameters to a NONE block. [D 0x8018E810, E]

## 7. NAM
- ID = 0xEA0B0000 | slot. Parameters 0..5 = Gain, Volume, Bass, Middle, Treble, Presence; 0..100, default 50. [E]
- An empty slot can be selected: it is confirmed, reads back as its EA ID and passes the signal dry. [E]
- Name query, command 0x11, TLV type 0x1012, 24-byte value: `slot+0x40, 00, 01 00`, zeros. Reply (cmd 0x12): `12 10 18 00 | slot+0x40 u16 | state u16 (0 = filled, 1 = empty) | CRC u32 | name[16]`. Slots 0x40..0x5F. [D 0x8016562A, E]
- An empty slot returns a blank name, although the pedal screen shows "Empty NAM nn". The preset holds only the slot number, never the name.

## 8. What the pedal sends when the user changes a block on it
The same message as the confirmation in section 3: 12/0C with block and resulting ID (native, E9 or EA), then three type-0x10 records. Changing family selects model 0 of that family and sends one such message. No parameter values are sent: use the model's defaults or read the edit buffer. [E: set_family 0x8018E1A8 and select 0x74D0 called directly]

## 9. Unsafe input
- **pos > 10 inside a preset block record (type 0x14):** 0x14854 uses it unchecked as a stack index: memory corruption. [D] In the emulator positions 40 and 200 made the firmware skip the preset reload; a crash on the pedal is likely but not shown.
- NaN in any parameter. Preset writes are not range-checked at all: send finite, in-range values. [E]
- Preset records with wrong length fields. Only the first length is checked against what remains, and content is read at fixed offsets whatever the length. [D 0x14784..0x14934]
- Any parameter message to a NONE block, or with a number the model lacks (section 6).
- A new swap before the previous one is confirmed or recovered (section 4).
- CPU load is not limited by the firmware: a chain that fits in memory may still drop out. Not measured.

## 10. For the official app
- An E9/EA code can arrive in: preset reads (stored and edit buffer), type-0x16 confirmations, and type-0x16 messages caused by the pedal's own controls. The unmodified app has none of these codes in its XML files; see the earlier crash report (`gp200_editor_crash\REPORT.md`) for what a missing code does there.
- E9 codes needed = every (family, index) pair, NONE included; EA needs 33. The code does not contain the block number, so one entry per code describes it for all blocks.
- The installed algorithm.xml (sha1 626181d2...) matches the firmware for all 329 native IDs, and for parameter numbers outside CAB (CAB parameters were not compared). Default differs for Ice Delay Mix (XML 20, firmware 50).

## 11. Public spec for the regular GP-200 (Custom Firmware 0.8.2)
Not compared at byte level: github.com/Goaltoday/GP-200-FIRMWARE-MODS publishes it only as `GP200_Custom_0.8.2_Public_Protocol.zip`, which was not downloaded. Its README agrees on 32 NAM slots and on any block being able to load another effect family, and says the GP-200LT is not supported. Nothing in this file relies on it.
