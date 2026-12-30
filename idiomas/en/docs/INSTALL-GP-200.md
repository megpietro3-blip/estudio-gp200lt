# How to install on the regular GP-200

Only for the **regular GP-200**, on Windows or Mac. Do not use it on the GP-200LT or the GP-200 JR. For the LT, see [this other guide](INSTALL-GP-200LT.md).

> **Experimental.** The new NAM Gain and Volume were only tested in an emulator, not on a real pedal. Everyone installs it at their own risk, with no warranty.

## What this firmware changes

It is built on [Goaltoday's Custom 0.8.4 R1](https://github.com/Goaltoday/GP-200-FIRMWARE-MODS), which brought NAM, the A/B chain, scenes and free blocks. What is ours are the NAM knobs:

| Knob | What it does |
|---|---|
| **Gain** | Changes the distortion. The volume is compensated, so the sound does not jump. Above 50 it also tightens the lows and brings out the mids, like an amp with more gain |
| **Volume** | Only the volume. At 0, silence |
| **Bass, Middle, Treble** | Lows, mids and highs, after the amp |

With everything at 50, the sound is exactly the capture's.

NAM, CAB, IR and the fixed part of the chain do the same math with less work around it. The sound is the same and more effects fit at once.

You can choose the light color of each footswitch (or no light), the tuner is larger and easier to read, and there is a stage screen with the preset name in large letters, which only appears if you turn it on in **Settings**.

Since 2.18, the pedal protects itself when too many effects are on: instead of freezing, it pauses the heaviest pedals (first the ones that are off, then modulation, delay and reverb, with AMP and CAB last; VOL never). About 1 second after the load drops, the pedal comes back by itself. Changing preset or effect also frees the paused ones. With app 2.20 or newer, the **Processor** bar shows the load measured by the pedal and marks the paused pedals.

> **2.18 was only tested in an emulator.** Nobody has installed it on a real regular GP-200 yet. If anything seems wrong, go back to 2.13 (see the end of this guide).

## 1. Save what is yours

1. Connect the pedal over USB and export your presets with the Valeton program.
2. Check that the files of your NAMs, SnapTones and IRs are on your computer. Installing may erase what is on the pedal, and the 32 NAM slots come empty.
3. Download the official firmware for the **regular GP-200, version 1.8.0**, from the [Valeton website](https://valeton.net/firmware/). Only that version works. If it comes in a `.zip`, extract the `.bin`. Keep it: it is how you go back to the original. The firmware we build already comes out as version **1.8.2**, Valeton's latest; 1.8.0 is only the starting file.

## 2. Build the firmware

In GP-200 Studio: click **Firmware**, then **Build firmware 2.18**, and choose the official `.bin`. The pedal does not need to be connected.

Or with the page `GP200-firmware-gain-volume.html`, which is in [Releases](https://github.com/megpietro3-blip/gp200lt-studio/releases): open it in Chrome, Edge or Brave, drop the official `.bin`, wait for **Done** and download.

The file is called `INSTALL_GP-200_firmware-2.18.bin`. Everything happens on your computer, nothing is uploaded.

Want your own image on the screen when the pedal turns on? Before building, click **Use my own image** in the **Firmware** window (or **Choose the image** on the page). The file name will include `-my-image`.

## 3. Install it on the pedal

1. Close GP-200 Studio.
2. Open the Valeton program with the pedal connected over USB.
3. Go to **Firmware Update** and choose `INSTALL_GP-200_firmware-2.18.bin`.
4. Wait until it finishes. **Do not turn off the pedal or unplug the cable.**
5. When it restarts, begin with the **volume low** and without headphones.

## 4. Import your NAMs

1. Close the Valeton program, open GP-200 Studio and click **Connect**.
2. Click **NAM** and then **Import**. The app listens to the capture at several levels and calibrates the Gain for it. It takes a few seconds.
3. A NAM imported by another program also plays, but Gain uses a generic curve. Import it again to calibrate.

**Already used Goaltoday's Custom?** Presets with Input or Output away from 50 will sound different, because the knobs changed. Adjust them again.

## If something goes wrong

| Problem | What to do |
|---|---|
| Bad sound or no stereo through RETURN | RETURN is mono: use a TS (mono) cable. Connect the output of a preamp or pedal to it, not the guitar directly. Lower the volume of the external device if it distorts, and keep reverb and delay after the return |
| The app or the page refuses the file | Download V1.8.0 for the **regular GP-200** again. Another version, another model or an already modified firmware does not work |
| The NAM knobs are still called Input and Output | The pedal has another firmware. Check with the **Firmware** button |
| The pedal stopped on the update screen | Try to install the official `.bin`. If it fails on Windows 11, try Windows 10 or a Mac |
| The sound drops out, crackles or freezes | Remove pedals from the preset. If it continues, go back to the original |

**To go back to the original:** install the official V1.8.0 `.bin` the same way as in step 3.

## Going back to 2.13

App 2.20 only builds 2.18. To go back:

1. Download app **2.19** from [Releases](https://github.com/megpietro3-blip/gp200lt-studio/releases/tag/v2.19) and use its **Firmware** button to build 2.13 from the same official 1.8.0 `.bin`.
2. Install `INSTALL_GP-200_firmware-2.13.bin` with the Valeton program, as above.

Or install the official Valeton firmware 1.8.0 to go back to stock.
