# First light · From a sound to a star

Start with the demo playing in Genesis. Open visual settings, turn motion speed to zero and leave sensitivity up. The slow rotation stops, but changes in the sound still animate the galaxy. Now turn sensitivity to zero. That separates the two inputs to the animation, elapsed time and music.

## 1. Find the audio clock

[demo.ts](../src/demo.ts) generates stereo samples for Celestial Drift. Each note has a frequency, a volume envelope and a stereo position. An envelope controls how quickly a note rises and fades. The kick starts higher and drops in pitch. The track loops after 128 beats at 80 beats per minute, or 96 seconds.

[audio.ts](../src/audio.ts) uses the Web Audio clock to play those samples. Local files take the same path after decoding. Both connect to an analyser and a separate volume control. Turning down the output keeps the visuals active. Shared audio connects only to the analyser so the speakers do not play a second copy.

## 2. Look inside one frame

The analyser computes a fast Fourier transform (FFT) over 2,048 samples. At 48,000 samples per second that covers roughly 43 milliseconds. Adjacent frequency bins are about 23.4 Hz apart. A 440 Hz tone lands near bin 19. A bin number only makes sense together with its sample rate, which is why the tests cover two common rates.

[spectrum.ts](../src/spectrum.ts) groups the bins into bass, mids and highs. It converts decibels to power, sums that power per band and takes the square root. This keeps a strong narrow note from disappearing in a wide band of empty bins. Alongside the three broad bands it fills 32 smaller logarithmic bands. The values control motion and do not identify instruments.

### Why a kick feels different from a held note

A loud bass note can last several seconds. Using its level alone would hold the galaxy open. Instead, each band tracks a recent peak and a moving average. A sudden rise above that average triggers an impact. It decays over a fraction of a second while a wave travels out from the center. A short cooldown stops the same attack from triggering twice. This detects changes in energy rather than estimating tempo, so a sharp guitar chord can trigger a wave too.

Play the demo and switch to Halo. The same 32 bands that push stars along the spiral in Genesis now control different sections of the ring. In Tides, they raise peaks across the wave. Turn sensitivity to zero to see just the background animation.

## 3. Sculpt the sphere

[sphere.ts](../src/sphere.ts) creates a sphere from triangles and views it through a perspective camera. Every frame [sphere.vert](../src/sphere.vert) moves the vertices along their original directions. Bass bends the silhouette in broad lobes, midrange energy folds the surface, and treble adds smaller ripples. Sharp attacks send a ridge across the sphere.

To see why a highlight moves, imagine laying two tiny rulers across a patch of the surface at right angles. The shader samples the height at both ends of each ruler to estimate the local slopes. Together those slopes tell us which way the surface faces. [sphere.frag](../src/sphere.frag) uses that direction to calculate reflections. Turn motion speed down to zero while playing the demo to isolate how the sound changes those reflections.

## 4. Draw the galaxy

[galaxy.ts](../src/galaxy.ts) creates a reusable buffer of 150,000 random triples, drawing 112,500 by default. Each triple is a seed. Each frame the CPU updates a few shared values called uniforms. The graphics processor runs [stars.vert](../src/stars.vert) for each star, using the seed and uniforms to calculate position, size and color.

The spiral comes from changing the angle as the radius grows. Two arms start half a turn apart. Rotating the disk in three dimensions makes it look tilted. [space.frag](../src/space.frag) shades the background pixel by pixel, layering noise at several scales for the dusty bands. The core responds to bass, the disk to mids and the stars to highs.

React handles buttons and labels. The renderer updates independently, so moving the stars does not require React to rebuild the interface every frame.

## 5. Try a small change

In stars.vert, find the expression containing 3.55 and change that number to 5. The stars wind more tightly while the dust stays put. Make the same change in space.frag to bring them back together. Restore both values when done.

For the desktop experiment, compare native Windows capture with the web version using the same three broad levels and 32 detail bands. That lets us keep the rendering code while changing where the sound comes from.
