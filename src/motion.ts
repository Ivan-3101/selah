import { bands, type Energy } from './spectrum.ts'

// Each frequency range tracks its own baseline, so a hi-hat cannot lock
// out a kick. Time here comes from the audio samples, not animation frames.
class Attack {
  private peak = 0
  private average = 0
  private armed = true
  level = 0
  sequence = 0
  age = 1
  strength = 0

  update(value: number, floor: number, dt: number) {
    this.age += dt
    this.peak = Math.max(floor, value, this.peak * Math.exp(-dt / 2.4))
    const rise = (value - this.average) / this.peak
    this.level = value / this.peak
    this.average += (value - this.average) * (1 - Math.exp(-dt / 0.058))

    // Require a dip before another hit can fire. Refine the strength over
    // the first few samples without moving the start time of the attack.
    if (rise < 0.11) this.armed = true
    if (this.armed && this.age >= 0.07 && rise > 0.27) {
      this.sequence++
      this.age = 0
      this.strength = 0
      this.armed = false
    }
    if (this.age < 0.035)
      this.strength = Math.max(this.strength, Math.min(1, rise * 1.55))
  }

  pulse(release: number) {
    return this.strength * Math.exp(-this.age / release)
  }
}

export class Attacks {
  readonly bass = new Attack()
  readonly mids = new Attack()
  readonly highs = new Attack()

  update(input: Energy, dt: number) {
    this.bass.update(input.bass, 0.012, dt)
    this.mids.update(input.mids, 0.008, dt)
    this.highs.update(input.highs, 0.003, dt)
  }
}

const follow = (
  value: number,
  target: number,
  attack: number,
  release: number,
) => value + (target - value) * (target > value ? attack : release)

// Render between analyser samples. The two modes share their history so a
// mode change during a held note won't create a spurious onset.
export class MusicalResponse {
  private peaks = new Float32Array(bands)
  private lastBass?: Attack
  private sequence = 0
  readonly spectrum = new Float32Array(bands)
  bass = 0
  mids = 0
  highs = 0
  impact = 0
  age = 1
  strength = 0

  update(hits: Attacks, detail: Float32Array, dt: number, expressive: boolean) {
    const attack = 1 - Math.exp(-dt / (expressive ? 0.014 : 0.007))
    const release = 1 - Math.exp(-dt / (expressive ? 0.095 : 0.049))
    const trebleRelease = 1 - Math.exp(-dt / (expressive ? 0.065 : 0.032))
    const { bass, mids, highs } = hits
    this.bass = follow(this.bass, 0.7 * bass.level, attack, release)
    this.mids = follow(
      this.mids,
      0.65 * mids.level + 0.35 * mids.pulse(0.065),
      attack,
      release,
    )
    this.highs = follow(
      this.highs,
      0.53 * highs.level + 0.47 * highs.pulse(0.042),
      attack,
      trebleRelease,
    )
    // At 144 Hz there are usually two or three draws per 16 ms sample.
    // Advance the wave between samples and resync on each real attack.
    const fresh = this.lastBass !== bass || this.sequence !== bass.sequence
    this.age = fresh ? bass.age : Math.max(bass.age, this.age + dt)
    this.lastBass = bass
    this.sequence = bass.sequence
    this.strength = bass.strength
    this.impact =
      this.strength * Math.exp(-this.age / (expressive ? 0.098 : 0.054))

    const decay = Math.exp(-dt / 2.4)
    for (let i = 0; i < bands; i++) {
      this.peaks[i] = Math.max(0.0025, detail[i], this.peaks[i] * decay)
      // Preserve differences between neighbouring notes, including quiet bins.
      const level = detail[i] / this.peaks[i]
      this.spectrum[i] = follow(
        this.spectrum[i],
        level,
        attack,
        i >= 22 ? trebleRelease : release,
      )
    }
  }
}
