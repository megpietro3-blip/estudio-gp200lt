# How to install on the GP-200LT

Only for the **GP-200LT**, on Windows or Mac. Do not use it on the regular GP-200 or the GP-200 JR.

> **Experimental.** Custom effects, scenes, light colors, the new tuner, the stage screen, the A/B chain, the new NAM knobs and the freeze protection have not all been confirmed on a real pedal yet.
>
> **Use at your own risk.** Even though the author tests on their own GP-200LT, everyone installs and uses this at their own risk, with no warranty. Not every feature has been confirmed on a real pedal, and the regular GP-200 version was only tested in an emulator.

## What to download

| File | Where |
|---|---|
| Valeton's official firmware for the GP-200LT, **version 1.8.0** (only that one works) | [Valeton website](https://valeton.net/firmware/) |
| Valeton program for the GP-200LT | [Valeton website](https://valeton.net/software/) |
| `GP200LT-full-firmware.html` | [Releases](https://github.com/megpietro3-blip/gp200lt-studio/releases) |
| `GP-200LT-Windows-<version>.exe` or `GP-200LT-Mac-<version>.zip` (the newest) | [Releases](https://github.com/megpietro3-blip/gp200lt-studio/releases) |

If the official firmware comes in a `.zip`, extract the `.bin`.

## 1. Save what is yours

1. Connect the pedal over USB and export your presets with the Valeton program.
2. Check that the files of your SnapTone captures and your IRs are on your computer. Installing may erase what is on the pedal.
3. Keep the official `.bin`. It is how you go back to the original.

## 2. Build the firmware

The newest version is **2.18**: it lets you build the A/B chain on the pedal itself and fixes the freeze when opening the **Footswitch** screen. **Global tempo (GP-200LT, firmware 2.18):** LT firmware 2.18 keeps the TAP BPM across preset changes when Global tempo is on. When off, each preset uses its saved BPM. Regular GP-200 firmware 2.18 is separate and does not have this feature. **General settings → Input and output.**

In LT Studio (2.29 or newer): click **Firmware**, then **Build the firmware 2.18**, and choose the official 1.8.0 `.bin`. The pedal does not need to be connected. Update the app first if you are on a version older than 2.29.

Or with the page:

1. Open `GP200LT-full-firmware.html` in Chrome, Edge or Brave.
2. Drop the official 1.8.0 `.bin` on the page.
3. Wait for the message **Done** and click **Download the full firmware**.

The downloaded file is called `INSTALL_GP-200LT_firmware-2.18.bin`. Everything happens on your computer, nothing is uploaded.

Want your own image on the screen when the pedal turns on? Before building, click **Use my own image** in the **Firmware** window (or **Choose the image** on the page). The file name will include `-my-image`.

Already installed an earlier version of our firmware? Follow the same steps, always starting from the official file, and install over it.

Already use ANLX v0.4.7? You can use [`GP200LT-if-you-already-have-ANLX.html`](../firmware/GP200LT-if-you-already-have-ANLX.html) and drop the ANLX `.bin` (file c3c8b324) on it. The legacy ANLX page builds 2.17. For 2.18 use the official 1.8.0 base and the full builder.

## 3. Install it on the pedal

1. Close LT Studio, if it is open.
2. Open the Valeton program with the pedal connected over USB.
3. Go to **Firmware Update** and choose `INSTALL_GP-200LT_firmware-2.18.bin`.
4. Wait until it finishes. **Do not turn off the pedal or unplug the cable.**
5. When it restarts, begin with the **volume low** and without headphones.

## 4. Check

1. See if the presets, captures and IRs are still there.
2. Play some presets and change presets with the footswitch.
3. The footswitch lights stay off. That is on purpose.

## 5. Use LT Studio

1. Close the Valeton program.
2. **Windows:** open the `GP-200LT-Windows-<version>.exe` you downloaded. If "Windows protected your PC" appears, click **More info** and then **Run anyway**.
   **Mac:** install Chrome, Edge or Brave, open the `.zip` and drag the app to Applications. If the Mac blocks it, click **OK** or **Done** (do not move it to the Trash), go to **System Settings > Privacy & Security** and click **Open Anyway**. [More details](../README.md#it-may-contain-malware-what-to-do).
3. Click **Connect** (on the Mac, allow MIDI when the browser asks) and make a **Backup**. It keeps presets and global settings, not captures, IRs or NAMs.
4. **NAM:** import an A2 Lite `.nam` file (48 kHz) into one of the 32 slots. Each preset uses one NAM. The six knobs at 50 give the capture's sound.
5. **Scenes:** click **Create scenes in this preset**, open **A**, **B**, **C** or **D**, change what you want and save. The **+4** button creates scenes **E** to **H**. In **Footswitches**, choose which one calls each scene, when pressed and when held. [More details](../README.md#scenes).
6. **Your own effects:** click **Effects**, create or choose one, listen and click **Put on the pedal**. Up to 8 fit. With **Remove**, the factory one comes back. [More details](../README.md#your-own-effects).
7. **A/B chain:** turn on A/B, put blocks on paths A and B, adjust the mix and save the preset.
8. **Lights and stage screen:** in **Settings**, choose the light color of each footswitch and, if you want, turn on the stage screen. [More details](../README.md#footswitch-lights-tuner-and-stage-screen).

With firmware 2.17, the A/B chain can also be built on the pedal itself (see below). It is saved in the preset. Do not edit that preset with the Valeton program, because it may erase the split. The same goes for a preset with scenes.

## A/B chain on the pedal (2.17)

![A/B chain screen on the GP-200LT](prints/lt-ab-pedaleira.png)

In **Patch Settings > FX Loop**, turn the middle knob to **A/B** to switch it on. Press **PARA** until the chain shows in three rows: A on top, the series in the middle and B at the bottom.

1. **Turn PARA**: chooses a block.
2. **Click PARA**: move mode. Turning PARA moves the block along its row. Click again to let go.
3. **Middle knob**: down sends the block to the end of B. Up sends it to A.
4. **Left knob**: turning left pulls the block on the left into A/B. Turning right gives it back.
5. **Right knob**: turning right pulls the block on the right. Turning left gives it back.
6. **Back**: leaves the editor.

Save the preset as usual to keep the chain.

## If something goes wrong

| Problem | What to do |
|---|---|
| Bad sound or no stereo through RETURN | RETURN is mono: use a TS (mono) cable. Connect the output of a preamp or pedal to it, not the guitar directly. Lower the volume of the external device if it distorts, and keep reverb and delay after the return |
| The page refuses the file | Download V1.8.0 for the **GP-200LT** again. Another version or model does not work |
| The update does not start | Test with the official `.bin`. If it also fails, the problem is the program, the driver or the cable |
| The pedal stopped on the update screen | Try to install the official `.bin`. There are reports of the updater failing on Windows 11; in that case Windows 10 or a Mac helps |
| A pedal stopped sounding | The preset went over the limit and the pedal paused that effect so it would not freeze. LT Studio shows which one. Replace a heavy pedal with a lighter one or empty a block |
| The sound drops out, crackles or freezes | Remove pedals from the preset. If it continues, go back to the original |
| CTRL 5, 6, 7 or 8 does nothing on the footswitch | The pedal has firmware 2.7 or earlier, which only accepts CTRL 1 to 4 on the footswitches. Build and install 2.18 |
| The app says scenes need the new firmware | The pedal has another firmware. Build and install version 2.18 |
| The **+4** button does not appear in the scenes | The pedal has a firmware older than 2.11, with only 4 scenes. Build and install 2.18 |
| The app says the pedal does not accept custom effects | It has a firmware older than 2.5. Build and install 2.18 |
| LT Studio does not connect | Close the Valeton program and click **Connect** again |

**To go back to the original:** install the official V1.8.0 `.bin` the same way as in step 3. NAMs, the A/B chain, scenes, custom effects and the extra SnapTones stop working.
