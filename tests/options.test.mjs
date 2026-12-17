import { test } from 'node:test'
import assert from 'node:assert/strict'
import { atmospheres, defaults, readPresets } from '../src/options.ts'

test('older presets keep their settings and open on Classic', () => {
  const options = { ...defaults, style: 1, density: 0, dynamic: false }
  delete options.responseMode
  for (const key of ['atmosphere', 'skyBrightness', 'skySpeed', 'skyResponse'])
    delete options[key]
  const [saved] = readPresets(JSON.stringify([{ name: 'Old', options }]))
  assert.equal(atmospheres[saved.options.atmosphere], 'Classic')
  assert.equal(saved.options.responseMode, 'Classic')
  assert.deepEqual(saved.options, { ...defaults, ...options })
})

test('invalid skies are ignored without dropping valid presets or zero settings', () => {
  const good = { ...defaults, atmosphere: 2, skySpeed: 0, skyResponse: 0 }
  const list = [
    { responseMode: 'invalid' },
    { responseMode: 1 },
    { atmosphere: -1 },
    { atmosphere: 1.5 },
    { atmosphere: atmospheres.length },
    { skyResponse: '0' },
    { skyBrightness: 3 },
    { skySpeed: null },
    good,
  ].map((options) => ({ name: 'Sky', options: { ...defaults, ...options } }))
  assert.deepEqual(readPresets(JSON.stringify(list)), [list.at(-1)])
})
