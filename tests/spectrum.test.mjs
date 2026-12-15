import test from 'node:test'
import assert from 'node:assert/strict'
import { measure } from '../src/spectrum.ts'

test('silence produces zero energy', () => {
  assert.deepEqual(measure(new Uint8Array(1024), 48000, 2048), {
    bass: 0,
    mids: 0,
    highs: 0,
  })
})

for (const rate of [44100, 48000]) {
  test('routes tones at ' + rate + ' Hz into the right band', () => {
    for (const [band, hz] of Object.entries({
      bass: 70,
      mids: 440,
      highs: 5500,
    })) {
      const bins = new Uint8Array(1024)
      bins[Math.round((hz * 2048) / rate)] = 255
      const values = measure(bins, rate, 2048)
      assert.ok(values[band] > 0 && values[band] <= 1)
      assert.equal(Object.values(values).filter(Boolean).length, 1)
    }
  })
}
