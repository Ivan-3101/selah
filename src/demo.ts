// Original 80 BPM loop. Render the voices once, then let the audio clock play them.
export function compose(ctx: AudioContext) {
  const rate = 24000
  const beat = 0.75
  const song = ctx.createBuffer(2, 128 * beat * rate, rate)
  const left = song.getChannelData(0)
  const right = song.getChannelData(1)
  const chords = [
    [38, 45, 53, 57, 64],
    [34, 41, 53, 57, 60],
    [41, 48, 52, 57, 60],
    [36, 43, 52, 55, 62],
  ]
  function voice(
    start: number,
    length: number,
    note: number,
    volume: number,
    attack: number,
    pan: number,
    kick = false,
  ) {
    const hz = 440 * 2 ** ((note - 69) / 12)
    const phase = 2 * Math.PI * hz
    for (let i = 0; i < length * rate; i++) {
      const t = i / rate
      const j = (i + Math.round(start * rate)) % left.length
      const env = volume * Math.min(1, t / attack) * (1 - t / length) ** 3
      const angle = t * phase + (kick ? 6 * (1 - Math.exp(-45 * t)) : 0)
      const wave =
        Math.sin(angle) +
        0.17 * Math.sin(2.003 * angle) +
        0.06 * Math.sin(4 * angle)
      left[j] += env * wave * (1 - pan)
      right[j] += env * wave * (1 + pan)
    }
  }
  // Short filtered noise for hats and a lower, longer snare tail.
  let seed = 53
  function percussion(start: number, snare: boolean, volume: number) {
    const length = snare ? 0.19 : 0.065
    let previous = 0
    for (let i = 0; i < length * rate; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const noise = seed / 2147483648 - 1
      const signal = snare ? noise : noise - previous
      previous = noise
      const j = Math.floor(start * rate) + i
      const sample = signal * volume * Math.exp((-6 * i) / (length * rate))
      left[j] += sample
      right[j] += sample * 0.85
    }
  }
  for (let bar = 0; bar < 16; bar++) {
    const at = bar * 8 * beat
    const chord = chords[bar % 4]
    chord.forEach((note, i) =>
      voice(at, 10, note, i === 0 ? 0.22 : 0.09, 1.4, 0.18 * ((i % 3) - 1)),
    )
    for (let step = 0; step < 16; step++) {
      const time = at + (step * beat) / 2
      const key = [2, 3, 4, 3, 1, 4, 3, 2][(step + Math.floor(bar / 4)) % 8]
      if (step % 2 === 0 || (bar >= 4 && bar < 12)) {
        const pitch = chord[key] + 12
        voice(time, 1.8, pitch, 0.09, 0.012, (step % 3) * 0.35 - 0.35)
        voice(time + 0.5625, 1.6, pitch, 0.035, 0.04, 0.42)
      }
      if (bar < 15 && step % 2 === 1) percussion(time, false, 0.04)
      if (bar < 15 && step % 4 === 2) {
        percussion(time, true, 0.13)
        voice(time, 0.23, 54, 0.14, 0.002, 0)
      }
      if (bar < 15 && (step % 4 === 0 || (step === 11 && bar % 2 === 1)))
        voice(time, 0.52, 31, 0.43, 0.004, 0, true)
    }
  }
  return song
}
