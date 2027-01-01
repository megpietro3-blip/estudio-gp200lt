# GP-200 / GP-200LT Studio

**Windows apps are unsigned.** Check the SHA-256 in SHA256SUMS.txt before opening. If you see a security alert, stop and report it on Discord.

**Unsigned Windows apps.** Check SHA-256 before opening. If you see a security alert, stop and report it on Discord. Use at your own risk.

Unofficial editors for the GP-200 and GP-200LT pedals, on Windows and Mac. Edit presets, import NAM captures, control the parallel A/B chain and create tones and effects with AI, for free.

**Languages:** English · [Português](https://github.com/megpietro3-blip/estudio-gp200lt) · [Español](https://github.com/megpietro3-blip/estudio-gp200lt-es)

**Community** · [Discord](https://discord.gg/8e6azmEMV) · [Instagram @gp200.studio](https://www.instagram.com/gp200.studio/) · [Fluxer](https://fluxer.gg/CzT1NcuO) — Get help in voice chat, share presets and follow updates for your model.

**Current versions** · App 2.35 · GP-200LT firmware 2.18.

**Highlights** · Scenes, A/B routing, NAM/IR/SnapTone, TONE3000 via Create/Import on the LT, VFX effects and AI tone building. Version 2.35 supports dragging presets with Undo and setting LED colors by function.

![GP-200LT · Editor](docs/prints/lt-conectada-editor.jpg)

![GP-200LT · Studio](docs/prints/lt-conectada-estudio.jpg)

Full-window screenshots of the connected GP-200LT in app 2.30. Downloads below are version 2.35.

## Download yours

| Your pedal | Windows | Mac |
|---|---|---|
| **GP-200** (regular) | [GP-200-Windows-2.35.exe](https://github.com/megpietro3-blip/gp200lt-studio/releases/download/v2.35/GP-200-Windows-2.35.exe) | [GP-200-Mac-2.35.zip](https://github.com/megpietro3-blip/gp200lt-studio/releases/download/v2.35/GP-200-Mac-2.35.zip) |
| **GP-200LT** | [GP-200LT-Windows-2.35.exe](https://github.com/megpietro3-blip/gp200lt-studio/releases/download/v2.35/GP-200LT-Windows-2.35.exe) | [GP-200LT-Mac-2.35.zip](https://github.com/megpietro3-blip/gp200lt-studio/releases/download/v2.35/GP-200LT-Mac-2.35.zip) |

All four files are in **[Releases](https://github.com/megpietro3-blip/gp200lt-studio/releases/latest)**.

Each app works only with its own pedal and refuses the other one. None of them works with the GP-200 JR.

> **Use at your own risk.** Even though the author tests on their own GP-200LT, everyone installs and uses this at their own risk, with no warranty. Not every feature has been confirmed on a real pedal, and the regular GP-200 version was only tested in an emulator.
>
> Unofficial editor, unaffiliated with Valeton. Back up before flashing firmware. GP-200 and GP-200LT files are not interchangeable. Use only files for your exact model.

## What it does

- **AI tones**: describe a sound, a song or a guitarist, and it builds the preset. [How to use](#ai).
- **Your own effects**: ask for a delay, a reverb, a compressor or anything you can think of. The AI creates a new effect, you listen on the computer and put it on the pedal. [How to use](#your-own-effects).
- **Copy a sound**: copies a plugin, a pedal or a unit into your pedal and shows a similarity score. [How to use](#copy-a-sound).
- **Create/Import** (GP-200LT): pick the block and ask for the sound by name, by describing it, from a file or from a link. It searches NAM captures and IRs on TONE3000, reads any file by its content and checks author, license and slot before saving. It converts Helix presets (`.hlx`) to the pedal's own blocks, showing what stayed the same, what is similar and what was left out.
- **Gear in 3D**: every pedal, amp and cabinet looks like real gear, with an animation when you switch. The knobs in the drawing turn too. On a slow computer, turn it off with the **?** button.
- **Colors your way**: purple, navy blue, black, white, wine, pink, gold, the original look or any color you pick. [How to use](#colors).
- **New pedals**: ten pedals of ours stored in the app, including an octaver and a dark analog delay. You install only the ones you want. [How to use](#new-pedals).
- **Looper**: a panel to record, overdub and play the pedal's looper. [How to use](#looper).
- **Studio with a band** (Windows): record, play over and mix tracks. The app finds the tempo, key and chords of what you recorded and creates drums, bass, keys and riff ideas with tab, in 10 styles.
- **Copy the sound of a song**: choose a section, and the app builds a similar preset and adjusts the equalizer while listening to you play.
- **Equal volume**: measures each preset while you play and makes them all equally loud.
- **Show mode**: plays your backing track and changes presets and scenes by itself, at the set time. [How to use](#show-mode).
- **Complete preset**: a single file with the preset, the scenes, the NAMs, the IRs, the captures and the custom effects it uses.
- Puts any effect type in any block, or leaves the block empty.
- **Scenes**: several sounds in the same preset. You choose which pedals turn on, which knobs change and which footswitch calls each scene. [How to use](#scenes).
- **Light for each footswitch, larger tuner and stage screen** with the preset name in large letters. [How to use](#footswitch-lights-tuner-and-stage-screen).
- **Startup image**: put your photo, a drawing or your band's name on the screen that appears when the pedal turns on. [How to use](#startup-image).
- **Global tempo** (GP-200LT, firmware 2.18): TAP BPM carries across preset changes. **General settings → Input and output**.
- **Drag presets to reorganize**: drop in the middle to swap two, or on the edge to insert and shift the ones between. Nothing is overwritten, and it can be undone.
- **Footswitch LED color by function**: pick colors for boost, ambience, modulation and more, with a per-switch preview.
- **Clear patch, CTRL with the real effect and draggable FX loop** in the chain.
- **A/B chain**: two parallel paths with mix, pan, polarity and delay. On the GP-200LT with firmware 2.17 or newer (current: 2.18), you can also build the chain on the pedal itself, without the computer. [How to use it](docs/INSTALL-GP-200LT.md#ab-chain-on-the-pedal-217).
- **NAM**: imports A2 Lite `.nam` files (48 kHz, 1,871 weights) into 32 slots.
- Imports `.wav` IRs and SnapTone captures.
- **Updates from inside the app**: when a new version comes out, it tells you and you click Update. [How it works](#updating).
- **Processor meter** on the GP-200LT: shows how heavy the preset is and which pedals were paused so the sound does not freeze.
- Global settings: input and output, USB, MIDI, global EQ, footswitches and external pedals.
- Preset backup and restore, open and export `.prst`.
- Every preset you replace is kept on your computer: **Backup > Replaced presets…** (the last 300, without scenes).
- Safety filter: only messages from a closed list are sent to the pedal.

Scenes, NAM, the A/B chain, custom effects, the startup image and free block types **need a modified firmware**. They do not work on the original one.

## Colors

![Color menu](docs/prints/cores.png)

Click the round button next to **?** and choose. The app remembers your choice. **Another color…** builds the whole look from any color.

## Firmware

**Global tempo (GP-200LT, firmware 2.18):** LT firmware 2.18 keeps the TAP BPM across preset changes when Global tempo is on. When off, each preset uses its saved BPM. Regular GP-200 firmware 2.18 is separate and does not have this feature. **General settings → Input and output.**


| Pedal | Firmware |
|---|---|
| **GP-200LT** | Ours, built on your computer from **Valeton's official 1.8.0**. [Step by step](docs/INSTALL-GP-200LT.md) |
| **GP-200** (regular) | Ours, with Gain and Volume on NAM, also built from the **official 1.8.0**. [Step by step](docs/INSTALL-GP-200.md) |

**In short, for both:** download the official firmware **version 1.8.0** for your pedal from the [Valeton website](https://valeton.net/firmware/), click **Firmware** in our app, choose **Build the firmware**, open the official file and install the resulting `.bin` with the Valeton program. The pages `GP200LT-full-firmware.html` and `GP200-firmware-gain-volume.html` do the same. No other version works. The finished `.bin` is not distributed.

The **regular GP-200** firmware is built on [Goaltoday's Custom 0.8.4 R1](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS): 32 NAM slots, A/B chain, up to 8 scenes and any effect in any block. The difference is in the NAM: instead of Input and Output there are **Gain** and **Volume**. Gain changes the distortion and body of the sound without jumps in volume, with a curve measured on each capture. The app also works with Goaltoday's firmware, with its knobs.

The **GP-200LT** firmware has room for 8 custom effects, up to 8 scenes, the A/B chain, 32 NAM slots with six knobs calibrated from the capture, 12 AMP SnapTones and 5 DST ones, any effect in any block, preset change by footswitch, and footswitch lights off until you choose a color.

**Already have our firmware?** The current one is **2.18** on the GP-200LT (built by the **Firmware** button in app 2.30 or newer, or by the firmware page), which lets you build the A/B chain on the pedal itself and fixes a freeze when opening the Footswitch screen. On the regular GP-200 the newest is **2.18** (built by the **Firmware** button in app 2.20 or newer): with too many effects on, the pedal pauses the heaviest ones instead of freezing, and the app shows the real load. It was only tested in an emulator ([how to go back to 2.13](docs/INSTALL-GP-200.md#going-back-to-213)). If yours is older, build and install the newest for your pedal. On the GP-200LT it fixes the color of each footswitch and the footswitch tuner right after power-on, and both pedals accept `.vfx` effects. You also get a much lighter SnapTone and the level meter, plus up to 8 scenes, the footswitch lights, the new tuner and the stage screen, which came with 2.11.

### Footswitch lights, tuner and stage screen

They need firmware 2.11 or newer, on both pedals.

![Tuner and stage screen](docs/prints/afinador-e-palco.png)

- **Light for each footswitch:** in **Settings**, on the footswitch page, choose the color of each one, or **Dark**. On the GP-200LT they all stay dark until you choose.
- **Tuner:** opens the same way as always, with a larger drawing that is easier to read.
- **Stage screen:** shows the preset name in large letters, to read standing up. It comes turned off. To use it, turn it on in **Settings**, on the **Input and output** page.

### Startup image

![Startup image](docs/prints/imagem-ao-ligar.png)

1. Click **Firmware** and then **Use my own image**.
2. Choose a photo or drawing, adjust the zoom and drag to position it. You can also write a text. The preview shows how it will look on the pedal.
3. Click **Store and build the firmware** and open the official **1.8.0** `.bin`. Our current firmware, already built, also works.
4. Install the resulting file with the Valeton program.

The image lives inside the firmware, so changing it means installing the firmware again. Nothing else in it changes. An animated GIF becomes a still image. To go back to the default, click **Back to the default image** and build again from the official file. The firmware pages have the same option.

### Many pedals at once (GP-200LT)

The pedal has a processing limit, and a single NAM uses about half of it. With firmware 2.3 or newer, when the preset goes over the limit, the pedal pauses effects until it fits, instead of freezing. The ones already turned off go first, then modulation, delay and reverb. AMP, NAM and CAB are the last ones, and VOL never goes.

The app shows the load and the name of what was paused. To bring it back, replace a heavy pedal with a lighter one or leave a block empty.

### NAM together with an AMP in the A/B chain (GP-200LT)

NAM responds slightly later than the regular amps. Added together without correction, the sound becomes hollow. When you turn on A/B with a NAM in one of the paths, the app sets the delay by itself. The **Align** button redoes this adjustment. If the NAM is quieter than the amp, raise its Volume or change the mix.

## Scenes

A scene is a different sound inside the same preset. When you change scenes, the pedal only turns on, turns off and adjusts what you chose.

1. Build the normal sound of the preset. That is the **Base**.
2. In the **SCENES** strip, below the chain, click **Create scenes in this preset**.
3. Click **A** and turn on, turn off or adjust whatever you want. That stays only in scene A. Repeat for **B**, **C** and **D**. Want more? Click **+4** to also get **E**, **F**, **G** and **H**.
4. To see everything together, click **Choose pedals and knobs**: a table with the pedals and knobs of each scene. In orange, what differs from the Base.
5. In **Footswitches**, choose which footswitch calls each scene.
6. Click **Save**. Otherwise the scenes are lost when you change presets.

| Pedal | Scenes per preset | Needs |
|---|---|---|
| **GP-200LT** | up to 8 | our firmware 2.11 or newer (4 scenes from 2.2 to 2.10) |
| **GP-200** (regular) | up to 8 | our firmware, or Goaltoday's Custom 0.8.4 (4 on 0.8.2) |

Good to know:

- By default, the models are the same in every scene. To use another amp, cabinet or effect in one scene, open **Choose pedals and knobs**, click the pedal and then **+ another model**. It only happens if you ask. The second model takes another block of the chain and uses processor.
- The order of the pedals and the A/B chain are the same in every scene. Change them in the Base.
- Space is limited. If too many knobs differ, the app warns you and does not save.
- The knob assigned to the expression pedal follows the pedal's position, not the scene.
- On the GP-200LT, pressing the footswitch of the open scene again goes back to the Base. Wait a moment between one scene and the next.

## AI

Click **AI**, write the sound you want and click **Create tone**. Ask for changes, such as "less treble", until you like it, and then click **Use this tone**. It goes into the open preset without saving: it is a starting point to finish by ear.

- No account or key needed. The free daily quota is shared by everyone and resets at midnight UTC.
- If the quota runs out, you can use your own free Google key in **AI options**.
- What you write goes over the internet to our server and to the AI model, both on Cloudflare. The server does not store requests. Do not write personal data.
- In **Copy sound**, the song never leaves your computer. Only the measurements of the sound (lows, brightness, distortion) and the name you write go to the AI.

## Your own effects

1. Click **Effects** and describe what you want, or choose a ready-made one.
2. Click **Listen**. The sound is made with the same math that goes to the pedal. You can also listen with your own audio.
3. Turn the controls or ask for changes.
4. Click **Put on the pedal** and choose a place. The factory effect in that place is gone while yours is there.
5. Choose **Add to the open preset** and save the preset.

| Pedal | Needs | To remove |
|---|---|---|
| **GP-200LT** | our firmware **2.5** or newer | **Remove** button: the factory one comes back right away. Up to 8 fit |
| **GP-200** (regular) | our firmware **2.4** or newer, or Goaltoday's Custom 0.8.4 | install the firmware again |

The pedal does not run an AI. The AI chooses and connects the pieces of the effect, and the app builds the file and checks the limits before sending.

### New pedals

![New pedals](docs/prints/pedais-novos.png)

They are in the **Effects** window, on the **New pedals** tab. The factory pedals do not change: a new one only goes to the pedal if you click **Install** and choose which one it replaces.

- **Distortion, overdrive and fuzz:** Swedish Saw, Scooped Metal, Old Gold, Plush, Spark and Octave Fuzz.
- **Octaver:** one and two octaves below the guitar. Mode 0 accepts chords.
- **Dark Echo:** dark analog delay. The repeats lose brightness and stay behind what you play. With Tail at 1, they ring out after you turn the pedal off.
- **Modulation:** Dim Chorus and Rotary Cabinet.

Click **Listen and adjust** to try them on the computer first. They need the same firmware as the custom effects.

## Copy a sound

In **Effects > Copy a sound**:

- **Plugin** (Windows, 64-bit VST or VST3): click **Choose plugin**, dial in the sound in its window and click **Copy**. Needs the 2.16 `.exe` or newer.
- **Pedal or unit**: save the test audio, play all of it through the unit, record the return and open the recording. On a Mac, use this for plugins too.
- **Name only**: the AI creates an effect in the style of what you typed.

The program shows a score from 0 to 100 and lets you compare with the original. Copy one effect at a time. VST is a trademark of Steinberg.

## Looper

![Looper](docs/prints/looper.png)

Click **Looper**, next to the drums. The panel controls the looper that already exists in the pedal: record, overdub, play, stop, erase, half speed and reverse. It also chooses whether the loop goes before or after the effects.

- No new firmware needed.
- The pedal does not tell the app what the looper is doing. If you use your foot and the screen at the same time, the panel may show something else.

## Undo and keep the chain light

![Undo buttons and the weight of each block](docs/prints/desfazer-e-peso.png)

- **Undo** and **Redo** (Ctrl+Z and Ctrl+Y) walk through the changes of the open preset, step by step.
- **As it was** returns the preset to what is saved on the pedal.
- Each block shows how much processor it uses. On the **GP-200LT** the number comes from the pedal. On the regular **GP-200** it is an estimate (hence the `~`): the real value appears on its screen.
- On the **GP-200LT**, the **Effects** window has **Restore all factory effects**.

## Show mode

1. Click **Show mode** and add your backing tracks.
2. Play the song and click **Mark this point** where the sound should change, choosing the preset or the scene.
3. Choose where the backing track plays. It can be the pedal itself, over USB.
4. Click **Play**. The space bar plays and stops.

The changes are sent slightly early, to compensate for the pedal's response time. Adjust it in **Send changes early**. The songs stay only on your computer.

## How to use

### Windows

1. Use Windows 10 or 11 with Edge or Chrome.
2. Close the Valeton program and connect the pedal over USB.
3. Open the `.exe`, click **Connect** and make a **Backup**.

The `.exe` is not signed, so Windows may show a warning. [See what to do](#it-may-contain-malware-what-to-do).

### Mac

1. Install Chrome, Edge or Brave. Safari cannot talk to the pedal.
2. Open the `.zip` and drag the app to Applications.
3. The app is not signed by Apple and the Mac will block it the first time. [See what to do](#it-may-contain-malware-what-to-do).
4. Close the Valeton program, connect the pedal over USB, click **Connect**, allow MIDI and make a **Backup**.

If the app does not open, open the file `If the app does not open - ….html`, which comes in the same `.zip`, in Chrome, Edge or Brave.

### Updating

There are two separate things: the **app**, on your computer, and the **firmware**, inside the pedal.

**App.** When it opens, it looks for a new version here on GitHub. If there is one, **Update to…** appears (on the Mac, a window asks). You decide, and nothing is installed without your yes.

- **Windows, from 2.18 on:** the button downloads the whole app, checks it and reopens by itself. If you are on 2.17 or older, download the new `.exe` here one last time and use it instead of the old one. Your presets and settings stay.
- **Mac, from 2.3 on:** update from inside the app.

- The downloaded file is checked before it is used. On Windows, if the new version does not open properly, the app goes back to the original one.
- Without internet, it opens normally. The check does not send anything about you or the pedal. Only the AI sends something, and only when you ask: [what it sends](#ai).
- Sometimes a version will need the whole new app. In that case it sends you to this page.

**Firmware.** It never changes by itself. Each new app already knows how to build the newest firmware, so update the app first.

![Firmware window](docs/prints/firmware-montar.png)

1. Click **Firmware**. With a GP-200LT connected, the window tells you which version it has and what the new one changes.
2. Click **Build the firmware** and open the official Valeton firmware **V1.8.0**. The app builds ours on your computer and saves the `.bin` in Downloads.
3. Make a **Backup** and install the `.bin` with the Valeton program, in **Firmware Update**.

If you do not want to change, keep using the app with the firmware you already have.

The English app is separate from the Portuguese and Spanish ones. You can have more than one, but keep only one open and connected at a time.

### What the backup keeps

The 256 presets and the global settings. IRs, NAMs, SnapTones and custom effects are left out. To keep a whole sound, use **Complete preset**.

**Scenes** are also left out. Restoring a backup or undoing a save erases the scenes of that slot. Saving to another slot takes the scenes along.

## "It may contain malware": what to do

This warning appears because the app is not signed: Apple's and Microsoft's signatures cost money, and this is a free fan project. It does not mean a virus was found, only that Apple or Microsoft does not know the app. All the code is open here, for anyone who wants to check. Download **only from this page**.

### On the Mac

The message says the app **was not opened** and that Apple could not verify it is free of malware.

1. Click **OK** or **Done**. Do **not** click "Move to Trash".
2. Open the **Apple** menu (the apple in the corner of the screen) and go to **System Settings**.
3. Click **Privacy & Security** and scroll to **Security**.
4. Next to the app's name, click **Open Anyway**.
5. Type your Mac password or use Touch ID and confirm with **Open Anyway**.

You only need to do this the first time. The button disappears about an hour after the attempt: if it is not there, try to open the app again and go back to Settings.

### On Windows

If the blue screen **"Windows protected your PC"** appears:

1. Click **More info**.
2. Click **Run anyway**.

If the browser holds the download, open the download list and choose **Keep**.

**Never turn off your antivirus to use the app.** If the antivirus deletes the file or names a specific virus, do not force it: open an issue with a screenshot of the warning, the antivirus name and the file version. We send the file to the antivirus maker for review.

### Check that the file is the right one

Version 2.35 lists the **SHA-256** of each download in the **digest** field of the [GitHub release](https://api.github.com/repos/megpietro3-blip/gp200lt-studio/releases/tags/v2.35).

- **Windows:** open PowerShell in your Downloads folder and type `Get-FileHash .\` followed by the name of your file.
- **Mac:** open Terminal and type `shasum -a 256 ~/Downloads/` followed by the name of your file.

Compare the number with the value after sha256: in the digest field. If it is different, delete the file and download it again from this page.

### Windows 11 does not find the pedal

1. Close the Valeton app: only one app at a time can talk to the pedal.
2. Plug the cable straight into the computer, with no hub, and click **Connect** again.
3. If it still does not connect, click **Connection diagnostics** at the bottom and send the text in an issue.

While we fix it, a temporary workaround that worked for one user: right-click the `.exe`, choose **Properties** > **Compatibility** and tick **Run this program in compatibility mode for Windows 10**.

## Screens

The pictures were taken with a simulated pedal.

| AI tones | Effect made with the AI |
|---|---|
| ![AI tones](docs/prints/ia-timbre.png) | ![Custom effect](docs/prints/ia-efeito.png) |

| Show mode | Copy sound |
|---|---|
| ![Show mode](docs/prints/modo-show.png) | ![Copy sound](docs/prints/copiar-som.png) |

| Pedal in 3D | Tape delay |
|---|---|
| ![Pedal in 3D](docs/prints/gp200-3d-drive.png) | ![Tape delay](docs/prints/gp200-3d-delay.png) |

### GP-200LT

Main screen:

![Main screen](docs/prints/lt-inicio.png)

Scenes, with the pedals and knobs of each one:

![Scenes](docs/prints/lt-cenas.png)

Dual signal chain (A/B):

![Dual A/B chain](docs/prints/lt-ab.png)

| NAM (32 slots) | SnapTone |
|---|---|
| ![NAM](docs/prints/lt-nam.png) | ![SnapTone](docs/prints/lt-snaptone.png) |

Global settings:

![Global settings](docs/prints/lt-ajustes.png)

### Regular GP-200

Main screen:

![Main screen](docs/prints/gp200-inicio.png)

Scenes, with the pedals and knobs of each one:

![Scenes](docs/prints/gp200-cenas.png)

Dual signal chain (A/B):

![Dual A/B chain](docs/prints/gp200-ab.png)

| NAM (32 slots) | SnapTone |
|---|---|
| ![NAM](docs/prints/gp200-nam.png) | ![SnapTone](docs/prints/gp200-snaptone.png) |

Global settings:

![Global settings](docs/prints/gp200-ajustes.png)

## Status

The automatic tests use a simulated pedal and the firmware in an emulator. All of this still needs confirming on real pedals:

- custom effects, new pedals, the looper from the app and a different model per scene, on both pedals;
- Equal volume, Copy sound and Show mode, with the sound and timing of a real pedal;
- scenes, footswitch light colors, the new tuner and the stage screen, on both pedals;
- the freeze protection and the NAM alignment;
- the A/B chain and the new NAM knobs on the GP-200LT;
- communication with the regular GP-200, and the Gain and Volume of our firmware for it;
- the GP-200LT app on a Mac;
- exported `.prst` files, opened in the official editor.

## Building

Windows (creates both `.exe` files in `dist`, using only the compiler that comes with the system):

```powershell
.\build.ps1
```

Mac (creates both `.zip` files in `dist`; needs Python 3 with Pillow):

```
python mac/build.py
```

The code in this repository is generated from the [Portuguese one](https://github.com/megpietro3-blip/estudio-gp200lt), where development happens: the texts change, the logic is the same. Code comments and some technical notes are still in Portuguese. The tests are also there.

## Folders

| Folder | Content |
|---|---|
| `src/` | GP-200LT: screen and logic |
| `gp200/` | Regular GP-200: screen and logic |
| `host/` | Windows: window and local server (C#) |
| `mac/` | Mac: launcher and app packaging |
| `firmware/` | Pages that build the firmware |
| `firmware/gp200-fonte/` | Source code of our GP-200 firmware (GPL-3.0) |
| `firmware/lt-efeitos/` | Source code of custom effects on the GP-200LT (MIT) |
| `servidor/` | AI server (Cloudflare Workers) |
| `docs/` | Step by step, pictures and protocol notes |

## Credits

- **ANLX** v0.4.7: base of the full GP-200LT firmware, used with the author's permission.
- [Goaltoday](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS): Custom 0.8.4 R1 (GPL-3.0) is the base of our regular GP-200 firmware, and the mod was the reference for the NAM format and the parallel chain.
- [GP200_Custom_Editor](https://github.com/Goaltoday/GP200_Custom_Editor) (GPL-3.0): reference for the message format.
- [Neural Amp Modeler](https://github.com/sdatkinson/neural-amp-modeler), by Steven Atkinson: `.nam` format.
- Other components, licenses and origins: [THIRD_PARTY.md](THIRD_PARTY.md).

Free, unofficial fan project, not affiliated with Valeton. "Valeton", "GP-200" and "GP-200LT" are trademarks of their owners and appear only to say which device the app works with. The drawings on the screen are ours; the official artwork and the official firmware are not included.

If you hold any rights and want something corrected, credited or removed, [open an issue](https://github.com/megpietro3-blip/gp200lt-studio/issues). I will reply and fix it.
