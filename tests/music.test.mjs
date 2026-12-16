import { Music } from '../src/music.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
const silence = { bass: 0, mids: 0, highs: 0 }
for (const tempo of [72, 96, 128, 165])
  test('tracks ' + tempo + ' BPM despite missing hits and offbeat hats', () => {
    const m = new Music()
    for (let i = 0; i < 720; i++) {
      const beat = (i * tempo) / 3600
      const phase = beat % 1
      m.update(
        {
          bass: phase < 0.09 && Math.floor(beat) !== 6 ? 0.09 : 0,
          mids: 0.01,
          highs: Math.abs(phase - 0.5) < 0.06 ? 0.02 : 0,
        },
        1 / 60,
      )
    }
    assert.ok(Math.abs(m.bpm - tempo) <= 2, String(m.bpm))
    for (let i = 0; i < 240; i++) m.update(silence, 1 / 60)
    assert.equal(m.bpm, 0)
    assert.equal(m.section, 'Quiet')
  })
test('gradual rise, bass drop, long loud passage and release', () => {
  const m = new Music()
  const step = (bass, mids) => m.update({ bass, mids, highs: 0 }, 0.02)
  for (let i = 0; i < 150; i++) step(0, 0.001)
  for (let i = 0; i < 250; i++) step(0, 0.001 + i * 0.000064)
  assert.equal(m.section, 'Building')
  for (let i = 0; i < 24; i++) step(0, 0.001)
  step(0.1, 0.02)
  assert.equal(m.section, 'Drop')
  for (let i = 0; i < 280; i++) step(0.08, 0.05)
  assert.equal(m.section, 'High energy')
  for (let i = 0; i < 180; i++) step(0, 0)
  assert.equal(m.section, 'Quiet')
  assert.equal(m.bpm, 0)
})
