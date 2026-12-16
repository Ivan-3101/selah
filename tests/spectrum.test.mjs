import test from 'node:test'
import assert from 'node:assert/strict'
import { bands, Response, measure } from '../src/spectrum.ts'

test('silence produces zero energy', () => {
  assert.deepEqual(
    measure(new Float32Array(1024).fill(-Infinity), 48000, 2048),
    {
      bass: 0,
      mids: 0,
      highs: 0,
    },
  )
})

for (const rate of [44100, 48000]) {
  test('routes tones at ' + rate + ' Hz into the right band', () => {
    for (const [band, hz] of Object.entries({
      bass: 70,
      mids: 440,
      highs: 5500,
    })) {
      const bins = new Float32Array(1024).fill(-Infinity)
      bins[Math.round((hz * 2048) / rate)] = -20
      const values = measure(bins, rate, 2048)
      assert.ok(values[band] > 0 && values[band] <= 1)
      assert.equal(Object.values(values).filter(Boolean).length, 1)
    }
  })
}

const quiet = { bass: 0, mids: 0, highs: 0 }
for (const fps of [30, 60, 144]) {
  test('two hits with a sustained tone and a gap at ' + fps + ' fps', () => {
    const r = new Response()
    const detail = new Float32Array(bands)
    const tick = (bass) => r.update({ ...quiet, bass }, detail, 1 / fps)
    tick(0.05)
    assert.equal(r.impact, 1)
    for (let i = 0; i < fps; i++) tick(0.05)
    assert.ok(r.impact < 0.01 && r.age > 0.95)
    for (let i = 0; i < fps; i++) tick(0)
    assert.ok(tick(0).bass < 0.005)
    tick(0.035)
    assert.ok(r.impact > 0.9)
  })
}
test('two narrow notes excite separate regions of the spectrum', () => {
  const bins = new Float32Array(1024).fill(-Infinity)
  const slots = new Float32Array(bands)
  bins[3] = -24
  bins[250] = -40
  const e = measure(bins, 48000, 2048, slots)
  assert.ok(e.bass > 0.06 && e.highs > 0.009)
  assert.equal(slots.filter((n) => n > 0).length, 2)
})
