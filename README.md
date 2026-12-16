# SELAH · See the music

[Open the visualizer](https://ivan-3101.github.io/selah/) · [How it works](docs/first-light.md)

SELAH turns your music into a moving 3D sphere. Play the original 96-second synth loop, open a song from your computer, or share audio from a browser tab or screen.

![Energy, a glowing sphere with arcs of light tracing its surface](docs/sphere.png)

## Listen

- **Play** starts Celestial Drift, generated in your browser.
- **Audio source → Open audio file** decodes and loops a local track. Choose a single song, since decoding a long recording can use substantial memory.
- **Audio source → Share screen audio** opens your browser's sharing prompt. For YouTube, select its tab with audio. For desktop playback on Windows, try Chrome or Edge, choose Entire Screen and turn on system audio. Use Stop sharing when finished.

Screen sharing requests a video track because browsers require it. SELAH only analyzes audio. It never requests a microphone, reads screen frames, saves recordings or uploads your song. System audio may include notification sounds. Audio availability depends on the browser, device and content protections. Spotify playback is unverified.

## Explore

**Energy** opens first at 80% sensitivity. Bass pushes out the silhouette, midrange sounds fold the surface and treble adds small ripples. Press H to center the sphere and hide the player. Drag horizontally to rotate it. The sliders button changes sensitivity, motion speed, star density and colors.

Use the arrows or dots to switch between **Energy**, **Original**, **Liquid Metal** and **Wireframe**.

**Dynamic colours** starts on and shifts the palette with the energy and frequency balance of the music. Turn it off in Visual settings for a fixed palette. Reset settings turns it back on. Set sensitivity to 100% to restore the original response.

| Shortcut | Action |
| --- | --- |
| Left / Right | Change sphere style |
| Space | Play or pause when the canvas has focus |
| F | Toggle fullscreen |
| H | Hide or show controls |
| Escape | Restore controls and dismiss panels |

Click the sphere to restore hidden controls. Set motion speed and audio sensitivity to zero for a still image.

## Run locally

Use Node.js 24, npm and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Open the local address Vite prints. Run `npm test` for the spectrum tests and `npm run build` for type checking and a production bundle. With the dev server running on port 5173 and Google Chrome installed, run `node tests/browser.mjs` for a browser smoke test. Screen capture is simulated in that test.

Run `node tests/sphere.mjs` against the same server to check audio reactivity. It freezes rotation, feeds three tones into the shared audio input, and compares rendered frames with silence.

## Roadmap

This is the web edition. Future experiments include measuring frame times at 1440p and trying native Windows loopback capture in a Tauri prototype. Neither native capture nor a desktop installer is included in this release.
