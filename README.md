# SELAH · See the music

[Try SELAH live](https://ivan-3101.github.io/selah/) · [Engineering walkthrough](docs/first-light.md) · [GPL-3.0-only](LICENSE)

SELAH turns your music into a moving 3D sphere. Play the original 96-second synth loop, open a song from your computer, or share audio from a browser tab or screen.

![Energy, a glowing sphere with arcs of light tracing its surface](docs/sphere.png)

## Try Energy 2.0

Open the [live demo](https://ivan-3101.github.io/selah/) and press **Play**. Watch the outline of the sphere on a bass hit, then follow the lightning across its surface. The tempo estimate appears after several regular beats.

To see how the two effects work independently, open **Visual settings**. Try **Deformation** at 35% under **Sphere** and **Lightning intensity** at 140% under **Lighting**. The surface moves less while the arcs remain vivid.

| Tab | What you can change |
| --- | --- |
| Sphere | Musical response, sensitivity, deformation, smoothness, size, motion speed and adaptive response |
| Lighting | Custom three-colour palette, colour speed, lightning in Energy, glow and trails |
| Atmosphere | Background, brightness, drift speed, music response and star density |
| Camera | Auto orbit, music-driven zoom and recentering |
| Presets | Save, apply, update or delete a named combination of style, palette and controls |

Presets use browser storage on the current origin. A different port, browser profile or domain has a separate list. You can apply the saved camera controls and choose a fresh viewing angle by dragging.

## Compare musical response

Press **R** during a familiar passage to change how the sphere moves. Watch its outline as a kick follows a hi-hat. You can also choose a mode in **Visual settings → Sphere** and save it with a preset.

| Mode | What to watch |
| --- | --- |
| Classic | The original flowing motion with a shared impact across frequencies. This is the default, including for older presets. |
| Precision | A distinct expansion on bass attacks, a quick return between hits and fine ripples on higher notes. |
| Expressive | The same independent attack detection with gentler pulses, longer waves and more movement between beats. |

## Choose an atmosphere

Press **A** during playback to cycle through **Classic**, **Aurora** and **Nebula** without changing the sphere style. Classic keeps the original starfield and is the default for older presets.

| Aurora | Nebula |
| --- | --- |
| ![Energy with flowing curtains of light](docs/aurora.jpg) | ![Energy with violet and blue interstellar clouds](docs/nebula.jpg) |

Open **Visual settings → Atmosphere** to tune the sky. Try **Drift speed** at zero to hold the shapes in place while the music changes their brightness. **Music response** controls that brightness boost. Both skies follow the sphere's palette, including Dynamic colours.

## Listen

- **Play** starts Celestial Drift, generated in your browser.
- **Audio source → Open audio file** decodes and loops a local track. Choose a single song, since decoding a long recording can use substantial memory.
- **Audio source → Share screen audio** opens your browser's sharing prompt. For YouTube, select its tab with audio. For desktop playback on Windows, try Chrome or Edge, choose Entire Screen and turn on system audio. Use Stop sharing when finished.

Screen sharing requests a video track because browsers require it. SELAH only analyzes audio. It never requests a microphone, reads screen frames, saves recordings or uploads your song. System audio may include notification sounds.

Spotify playback worked in manual testing on Windows 11 using shared audio. Capture availability can vary by browser, device and content protections.

## Explore

**Energy** opens first at 80% sensitivity. Bass pushes out the silhouette, midrange sounds fold the surface and treble adds small ripples. Press H to center the sphere and hide the player. Drag in either direction to orbit, scroll over the canvas to zoom and double-click to recenter.

Use the arrows or dots to switch between **Energy**, **Original**, **Liquid Metal** and **Wireframe**.

**Dynamic colours** starts on and shifts the palette with the energy and frequency balance of the music. Turn it off in Visual settings for a fixed palette. Reset settings turns it back on.

| Shortcut | Action |
| --- | --- |
| Left / Right | Change sphere style |
| R | Cycle Classic, Precision and Expressive, even with controls hidden |
| A | Cycle backgrounds, even with controls hidden |
| Space | Play or pause when the canvas has focus |
| F | Toggle fullscreen |
| H | Hide or show controls |
| Escape | Restore controls and dismiss panels |

Click the sphere to restore hidden controls. Set motion speed and audio sensitivity to zero for a still image.

## How sound becomes motion

1. **Measure the sound.** The Web Audio API splits the signal into frequencies using a fast Fourier transform (FFT). [Spectrum analysis](src/spectrum.ts) converts decibels to linear power before combining frequencies into bass, mids, highs and 32 finer bands.
2. **Follow the rhythm.** [Music analysis](src/music.ts) tracks sudden increases in energy to estimate tempo and detect builds and drops. A steady rhythm can still register at half or double its perceived tempo.
3. **Draw each frame.** The [Three.js engine](src/engine.ts) passes those measurements to GLSL shaders running on the GPU through WebGL 2. Separate shaders [reshape the sphere](src/deform.glsl) and [draw lightning](src/arcs.vert), so each effect can respond differently to the same beat.

React and TypeScript handle the [player](src/main.tsx) and [visual settings](src/Settings.tsx). The [engineering walkthrough](docs/first-light.md) covers the rendering pipeline in more detail.

## Run locally

Use Node.js 24, npm and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Open the local address Vite prints. Run `npm test` for the spectrum and musical analysis tests and `npm run build` for type checking and a production bundle. With the dev server running on port 5173 and Google Chrome installed, run `node tests/browser.mjs` for a browser smoke test. Screen capture is simulated in that test.

Run `node tests/sphere.mjs` against the same server to check audio reactivity. It freezes rotation, feeds three tones into the shared audio input, and compares rendered frames with silence.

Run `node tests/controls.mjs` to check the demo tempo, custom colours, preset persistence, orbit controls and small-screen layout.

Run `node tests/atmosphere.mjs` to compare rendered sky pixels, check the sphere stays intact and verify the atmosphere controls and presets.

## Roadmap

This is the web edition. Future experiments include measuring frame times at 1440p and trying native Windows loopback capture in a Tauri prototype. Neither native capture nor a desktop installer is included in this release.

## License

Copyright © 2026 Ivan Dsouza

SELAH is free software under the [GNU General Public License, version 3 only](LICENSE) (`GPL-3.0-only`). You may use, modify and redistribute SELAH under those terms, including commercially. SELAH comes without warranty.

Open **Visual settings** on the [live site](https://ivan-3101.github.io/selah/) to download the source ZIP for the exact commit running in your browser. You can also read the [published license](https://ivan-3101.github.io/selah/LICENSE.txt) and [third-party notices](https://ivan-3101.github.io/selah/THIRD-PARTY-NOTICES.txt). Libraries, icons and fonts retain their own licenses.
