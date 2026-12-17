# First light Ã‚Â· From a sound to a star

Start with the demo playing in Energy. Open visual settings, turn motion speed to zero and leave sensitivity up. The slow rotation stops, but changes in the sound still animate the sphere. Now turn sensitivity to zero. That separates the two inputs to the animation, elapsed time and music.

## 1. Find the audio clock

[demo.ts](../src/demo.ts) generates stereo samples for Celestial Drift. Each note has a frequency, a volume envelope and a stereo position. An envelope controls how quickly a note rises and fades. The kick starts higher and drops in pitch. The track loops after 128 beats at 80 beats per minute, or 96 seconds.

[audio.ts](../src/audio.ts) uses the Web Audio clock to play those samples. Local files take the same path after decoding. Both connect to an analyser and a separate volume control. Turning down the output keeps the visuals active. Shared audio connects only to the analyser so the speakers do not play a second copy.

## 2. Look inside one frame

The analyser computes a fast Fourier transform (FFT) over 2,048 samples. At 48,000 samples per second that covers roughly 43 milliseconds. Adjacent frequency bins are about 23.4 Hz apart. A 440 Hz tone lands near bin 19. A bin number only makes sense together with its sample rate, which is why the tests cover two common rates.

[spectrum.ts](../src/spectrum.ts) groups the bins into bass, mids and highs. It converts decibels to power, sums that power per band and takes the square root. This keeps a strong narrow note from disappearing in a wide band of empty bins. Alongside the three broad bands it fills 32 smaller logarithmic bands. The values control motion and do not identify instruments.

### Why a kick feels different from a held note

A loud bass note can last several seconds. Using its level alone would keep the sphere expanded. Instead, each band tracks a recent peak and a moving average. A sudden rise above that average triggers an impact. It decays over a fraction of a second while a wave travels out from the center. A short cooldown stops the same attack from triggering twice. A sharp guitar chord can trigger a wave too.

### Listen over a longer window

[music.ts](../src/music.ts) collects recent attacks, compares their spacing to candidate tempos between 60 and 180 BPM and weights stronger, more recent attacks more heavily. Wait a few seconds for enough evidence. Half-time, double-time, syncopated rhythms and very irregular music can give ambiguous estimates.

The analyser tracks recent peaks across several seconds. Fast and slow averages show whether energy is rising, steady or falling. A sustained rise arms the drop detector. A strong returning bass attack can then trigger a short surge in lighting and zoom. A longer stretch of high energy gradually raises intensity, including during many choruses. This is an estimate of loud musical sections. It cannot identify the structure of a particular song.

Turn off Adaptive response to compare the direct frequency response with this longer-term modulation.

### Compare two closely spaced hits

Classic gives every impact a shared 185 ms cooldown. If a high-frequency hit starts that cooldown and a kick follows 125 ms later, the bass level still moves the sphere, but the kick cannot start a new impact.

Precision and Expressive use [independent attack detectors](../src/motion.ts) for bass, mids and treble. Each detector compares the current level with a short average. A sudden rise triggers a pulse, and the difference must fall again before the next trigger. Only bass starts the broad expansion. A high note can excite its own patch of the surface at the same time.

The detector runs on each audio sample from the analyser. The renderer advances the wave between samples, so several frames can follow the same attack smoothly on high-refresh displays. The bass pulse takes 54 ms in Precision or 98 ms in Expressive to fall to about 37% of its initial strength. Both react to measured attacks. Neither invents hits from the tempo estimate.

The [motion tests](../tests/motion.test.mjs) reproduce the 125 ms case, simultaneous hits and recovery. The [browser test](../tests/sphere.mjs) compares rendered pixels from isolated tones and silence in all three modes.

## 3. Sculpt the sphere

[sphere.ts](../src/sphere.ts) creates a sphere from triangles and views it through a perspective camera. Every frame [sphere.vert](../src/sphere.vert) and [deform.glsl](../src/deform.glsl) move the vertices along their original directions. Bass bends the silhouette in broad lobes, midrange energy folds the surface, and treble adds smaller ripples. Sharp attacks send a ridge across the sphere.

To see why a highlight moves, imagine laying two tiny rulers across a patch of the surface at right angles. The shader samples the height at both ends of each ruler to estimate the local slopes. Together those slopes tell us which way the surface faces. [sphere.frag](../src/sphere.frag) uses that direction to calculate reflections. Turn motion speed down to zero while playing the demo to isolate how the sound changes those reflections.

## 4. Compare the styles

The renderer in [engine.ts](../src/engine.ts) shares the same frequency measurements and colours across all four styles. Switching styles keeps audio playback and camera rotation continuous.

- **Energy** combines a lightning pattern on the surface with 22 curved ribbons in 3D. Each ribbon has two forks attached to points on the same moving curve. Their height follows energy and treble. Bass changes the size and brightness of the central glow.
- **Original** places flowing luminous contours on the moving surface.
- **Liquid Metal** uses broader waves and reflects a simulated studio. The apparent bends in the lights follow the surface slopes.
- **Wireframe** uses a sphere built from subdivided triangles. Inside each triangle the shader measures distance to its edges to draw glowing lines.

With **Dynamic colours** on, the balance between bass and treble shifts the hue around a slower colour change driven by musical energy. Switching it off restores the selected palette.

## 5. Follow the light

[lighting.ts](../src/lighting.ts) draws the sphere to a texture, extracts the brightest regions and blurs them at one third of the display resolution in each dimension. A second texture keeps the previous glow. It fades exponentially with elapsed time, leaving a trail as the arcs move. The final pass blends this light back into the sharp frame. To bypass the extra passes, set Glow intensity and Light trails to zero.

The camera orbits the centre in spherical coordinates. Horizontal drag changes longitude and vertical drag changes latitude. A damped zoom combines your scroll position and a small pulse from bass, with the strength controlled separately.

## 6. Look behind the sphere

Press **A** to cycle between Classic, Aurora and Nebula. All three run in [sky.frag](../src/sky.frag) on a plane behind the sphere. The background uses screen coordinates so the camera can pulse to a kick without moving the entire sky.

Aurora draws three overlapping curtains. Each pixel's distance from a winding curve determines its brightness. Light fades more slowly above each curve, giving the curtain a bright lower edge and a soft upper veil.

Nebula starts with a small grid of repeatable random values generated once in [sphere.ts](../src/sphere.ts). The shader samples that texture at seven scales, rotating the grid between samples. Large patterns define the clouds and finer patterns add detail. The first set of clouds bends the coordinates used to sample the second set. This technique, called **domain warping**, creates the twisting edges of the gas. It costs more texture reads than Aurora.

Try **Drift speed** at zero, then raise **Music response**. The sky brightens with sustained musical energy. A slower fade gives the sphere room to respond to individual hits while the background follows the longer passage. The sphere and sky share the same three palette colours.

## 7. Try a small change

In deform.glsl, find the line that adds ripples to the radius. Halve the coefficient multiplying the treble term and listen to a passage with cymbals. The fine texture should soften while the large bass-driven folds remain. Restore the value when done.

For the desktop experiment, compare native Windows capture with the web version using the same three broad levels and 32 detail bands. That lets us keep the rendering code while changing where the sound comes from.
