export type Energy = { bass: number; mids: number; highs: number }
export const bands = 32

// Web Audio returns decibels. Sum power before taking the square root so
// a strong narrow note isn't averaged away by hundreds of empty FFT bins.
export function measure(
  bins: Float32Array,
  rate: number,
  size: number,
  detail?: Float32Array,
): Energy {
  detail?.fill(0)
  let bass = 0,
    mids = 0,
    highs = 0
  for (let i = 1; i < bins.length; i++) {
    const hz = (i * rate) / size
    if (hz >= 12000) break
    if (hz < 25 || bins[i] < -85) continue
    const power = 10 ** (bins[i] * 0.1)
    if (hz < 200) bass += power
    else if (hz < 2000) mids += power
    else highs += power
    if (detail) {
      const slot = Math.min(
        bands - 1,
        Math.floor((Math.log2(hz / 25) * bands) / 9),
      )
      detail[slot] += power
    }
  }
  if (detail) for (let i = 0; i < bands; i++) detail[i] = Math.sqrt(detail[i])
  return {
    bass: Math.sqrt(bass),
    mids: Math.sqrt(mids),
    highs: Math.sqrt(highs),
  }
}

class Envelope {
  peak = 0
  average = 0
  value = 0
  rise = 0

  follow(level: number, floor: number, dt: number) {
    this.peak = Math.max(floor, level, this.peak * Math.exp(-dt / 2.4))
    const relative = Math.min(1, level / this.peak)
    this.rise = Math.max(0, (level - this.average) / this.peak)
    this.average += (level - this.average) * (1 - Math.exp(-dt / 0.115))
    // Fast attack and a softer return. Sustained tones stay visible at a
    // lower level, leaving headroom for the next note.
    const target =
      Math.sqrt(relative) * 0.43 + relative * 0.22 + this.rise * 0.35
    const tau = target > this.value ? 0.015 : 0.14
    this.value += (target - this.value) * (1 - Math.exp(-dt / tau))
    return this.value
  }
}

export class Response {
  private low = new Envelope()
  private middle = new Envelope()
  private high = new Envelope()
  private slots = Array.from({ length: bands }, () => new Envelope())
  readonly spectrum = new Float32Array(bands)
  impact = 0
  age = 1
  strength = 0
  private kickAge = 1
  private kick = 0
  private burstAge = 2
  scatter = 0
  explosion = 0

  update(input: Energy, detail: Float32Array, dt: number) {
    const bass = this.low.follow(input.bass, 0.012, dt)
    const mids = this.middle.follow(input.mids, 0.008, dt)
    const highs = this.high.follow(input.highs, 0.003, dt)
    for (let i = 0; i < bands; i++) {
      this.spectrum[i] = this.slots[i].follow(detail[i], 0.0025, dt)
    }
    this.age += dt
    this.impact *= Math.exp(-dt / 0.145)
    // Ignore the tail of a hit. A sustained bass tone can't keep retriggering.
    const onset = Math.max(
      this.low.rise * 1.4,
      this.middle.rise * 0.76,
      this.high.rise * 0.52,
    )
    if (this.age > 0.185 && onset > 0.32) {
      this.age = 0
      this.strength = Math.min(1, onset * 1.28)
      this.impact = this.strength
    }
    // Only low-frequency attacks disperse particles. Reserve the longer
    // breakup for strong kicks, with time for the surface to re-form.
    this.kickAge += dt
    this.burstAge += dt
    if (this.low.rise > 0.34 && this.kickAge > 0.22) {
      this.kickAge = 0
      this.kick = Math.min(1, this.low.rise * 1.4)
    }
    if (this.low.rise > 0.66 && input.bass > 0.009 && this.burstAge > 1.15) {
      this.burstAge = 0
    }
    this.scatter = this.kick * pulse(this.kickAge, 0.085, 0.46)
    this.explosion = pulse(this.burstAge, 0.19, 0.96)
    return { bass, mids, highs }
  }
}

function pulse(age: number, attack: number, duration: number) {
  if (age >= duration) return 0
  const x = age < attack ? age / attack : (duration - age) / (duration - attack)
  return x * x * (3 - 2 * x)
}
