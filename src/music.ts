import type { Energy } from './spectrum.ts'
import { Attacks } from './motion.ts'

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const follow = (a: number, b: number, dt: number, seconds: number) =>
  a + (b - a) * (1 - Math.exp(-dt / seconds))

// Compare the spacing of recent attacks at several beat multiples. This also
// lets a missed beat contribute to the correct tempo.
class Tempo {
  events: { at: number; weight: number }[] = []
  bpm = 0
  update(now: number, onset: number) {
    const last = this.events.at(-1)
    if (last && now - last.at > 3) {
      this.events = []
      this.bpm = 0
    }
    if (onset < 0.28) return
    if (last && now - last.at < 0.18) {
      last.weight = Math.max(last.weight, onset)
      return
    }
    this.events.push({ at: now, weight: onset })
    while (this.events[0].at < now - 10) this.events.shift()
    if (this.events.length < 5) return
    const scores = new Float32Array(181)
    for (let j = 1; j < this.events.length; j++) {
      const b = this.events[j]
      for (let i = j - 1; i >= 0; i--) {
        const a = this.events[i],
          span = b.at - a.at
        if (span > 4) break
        for (let beats = 1; beats <= 4; beats++) {
          const bpm = (60 * beats) / span
          if (bpm < 56 || bpm > 188) continue
          const sigma = 1.2 + (0.023 * bpm) / Math.sqrt(beats)
          for (
            let k = Math.max(60, Math.floor(bpm - 3 * sigma));
            k <= Math.min(180, bpm + 3 * sigma);
            k++
          ) {
            const quality = Math.exp(-0.5 * ((k - bpm) / sigma) ** 2)
            scores[k] +=
              (quality * a.weight * b.weight * Math.exp((b.at - now) / 6)) /
              Math.sqrt(beats)
          }
        }
      }
    }
    let best = 0
    for (let i = 60; i <= 180; i++) if (scores[i] > scores[best]) best = i
    if (!best || scores[best] < 0.09 * this.events.length) return
    if (this.bpm && scores[this.bpm] > scores[best] * 0.94) return
    this.bpm = best
  }
}

export class Music {
  readonly attacks = new Attacks()
  private tempo = new Tempo()
  private now = 0
  private peak = 0.025
  private previous = [0, 0, 0]
  private short = 0
  private trend = 0
  private long = 0
  private buildTime = 0
  private armedUntil = -1
  private lastDrop = -10
  energy = 0
  buildup = 0
  drop = 0
  sustain = 0
  get bpm() {
    return this.tempo.bpm
  }
  get section() {
    if (this.drop > 0.24) return 'Drop'
    if (this.buildup > 0.35) return 'Building'
    if (this.energy < 0.19) return 'Quiet'
    if (this.sustain > 0.53) return 'High energy'
    return 'Steady'
  }
  update(input: Energy, dt: number) {
    this.attacks.update(input, dt)
    this.now += dt
    const { bass, mids, highs } = input
    const levels = [bass, mids, highs]
    const level = Math.hypot(bass, mids, highs)
    this.peak = Math.max(level, 0.012, this.peak * Math.exp(-dt / 12))
    const attack = levels.map((x, i) => {
      const rise = Math.max(0, x - this.previous[i]) / this.peak
      this.previous[i] = follow(this.previous[i], x, dt, 0.085)
      return rise
    })
    this.tempo.update(
      this.now,
      Math.max(attack[0] * 1.8, attack[1], attack[2] * 0.7),
    )
    // Preserve quiet passages while adapting to differently mastered tracks.
    const loudness = clamp(Math.sqrt(level / this.peak)) * clamp(level / 0.003)
    this.energy = follow(
      this.energy,
      loudness,
      dt,
      loudness > this.energy ? 0.1 : loudness < 0.01 ? 0.16 : 0.34,
    )
    this.short = follow(this.short, loudness, dt, 0.65)
    this.trend = follow(this.trend, this.short, dt, 0.78)
    this.long = follow(this.long, loudness, dt, 3.6)
    this.sustain = follow(
      this.sustain,
      clamp((this.short - 0.4) * 2.15),
      dt,
      1.8,
    )
    const rising =
      this.now > 2 &&
      this.now - this.lastDrop > 2 &&
      this.short - this.trend > 0.035 &&
      this.short - this.long > 0.105 &&
      this.short > 0.27
    this.buildTime = Math.min(
      2,
      Math.max(0, this.buildTime + dt * (rising ? 1 : -2)),
    )
    this.buildup = follow(
      this.buildup,
      clamp((this.buildTime - 0.35) / 1.5),
      dt,
      0.36,
    )
    if (this.buildTime > 1.1) this.armedUntil = this.now + 2
    this.drop *= Math.exp(-dt / 0.54)
    if (
      this.now < this.armedUntil &&
      this.now - this.lastDrop > 4 &&
      attack[0] > 0.53 &&
      loudness > this.short + 0.17 &&
      loudness > 0.75
    ) {
      this.lastDrop = this.now
      this.drop = 1
      this.buildTime = this.buildup = 0
      this.armedUntil = -1
    }
  }
}
