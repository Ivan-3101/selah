import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Attacks, MusicalResponse } from '../src/motion.ts'
import { bands, Response } from '../src/spectrum.ts'

const quiet = { bass: 0, mids: 0, highs: 0 }
const kick = { ...quiet, bass: 0.09 }
const hat = { ...quiet, highs: 0.012 }
const detail = new Float32Array(bands)

test('a high hit 125 ms before a kick only blocks the Classic impact', () => {
  const hits = new Attacks()
  const classic = new Response()
  for (let i = 0; i <= 15; i++) {
    const input = i === 0 ? hat : i === 15 ? kick : quiet
    hits.update(input, 1 / 120)
    classic.update(input, detail, 1 / 120)
    if (i === 0) {
      assert.equal(hits.highs.strength, 1)
      assert.equal(hits.bass.strength, 0)
    }
  }
  assert.ok(classic.age > 0.12)
  assert.equal(hits.bass.age, 0)
  assert.equal(hits.bass.strength, 1)
  assert.ok(hits.highs.age > 0.12)
})

test('simultaneous attacks are independent and a held note only triggers once', () => {
  const hits = new Attacks()
  for (let i = 0; i < 100; i++) {
    hits.update({ bass: 0.08, mids: 0.03, highs: 0.004 }, 0.016)
    for (const band of [hits.bass, hits.mids, hits.highs]) {
      assert.ok(Math.abs(band.age - i * 0.016) < 0.0001)
      assert.equal(band.strength, 1)
    }
  }
})

for (const rate of [30, 60, 144]) {
  test('two distinct kicks 125 ms apart at ' + rate + ' Hz', () => {
    const hits = new Attacks()
    const events = []
    for (let i = 0; i < rate; i++) {
      const t = i / rate
      hits.update(
        t < 0.036 || (t >= 0.125 && t < 0.161) ? kick : quiet,
        1 / rate,
      )
      if (hits.bass.age === 0) events.push(t)
    }
    assert.equal(events.length, 2)
    assert.ok(Math.abs(events[1] - 0.125) <= 1 / rate)
  })
}

test('a brief attack between frames survives until the next draw', () => {
  const hits = new Attacks()
  hits.update(kick, 0.016)
  hits.update(quiet, 0.016)
  const motion = new MusicalResponse()
  motion.update(hits, detail, 1 / 30, false)
  assert.ok(motion.impact > 0.65)
})

test('a 144 Hz display advances the pulse smoothly between audio samples', () => {
  const hits = new Attacks()
  const motion = new MusicalResponse()
  hits.update(kick, 0.016)
  let last = Infinity
  for (let i = 0; i < 6; i++) {
    if (i === 3) hits.update(kick, 0.016)
    motion.update(hits, detail, 1 / 144, false)
    assert.ok(motion.impact < last)
    last = motion.impact
  }
})

test('Precision releases sooner than Expressive and both settle in silence', () => {
  const hits = new Attacks()
  const fast = new MusicalResponse(),
    slow = new MusicalResponse()
  const tick = (input) => {
    hits.update(input, 0.01)
    fast.update(hits, detail, 0.01, false)
    slow.update(hits, detail, 0.01, true)
  }
  tick(kick)
  assert.ok(fast.bass > slow.bass)
  for (let i = 0; i < 10; i++) tick(quiet)
  assert.ok(fast.impact < 0.2 && slow.impact > 0.3)
  assert.ok(fast.bass < slow.bass)
  for (let i = 0; i < 90; i++) tick(quiet)
  assert.ok(slow.impact < 0.001 && slow.bass < 0.001)
})

test('treble stays in its own slots and never kicks the entire sphere', () => {
  const hits = new Attacks()
  const motion = new MusicalResponse()
  const notes = new Float32Array(bands)
  notes[26] = 0.01
  hits.update(hat, 0.016)
  motion.update(hits, notes, 0.016, false)
  assert.ok(motion.spectrum[26] > 0.8 && motion.highs > 0.8)
  assert.equal(motion.spectrum.filter((x) => x > 0).length, 1)
  assert.equal(motion.impact, 0)
  assert.equal(motion.bass, 0)
})
