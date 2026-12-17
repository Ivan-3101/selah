import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
  page.on('pageerror', console.error)
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text())
  })
  await page.goto(process.env.SELAH_URL || 'http://127.0.0.1:5173/')
  const click = (name) =>
    page.getByRole('button', { name, exact: true }).click()
  await click('Visual settings')
  await page.getByRole('slider', { name: 'Motion speed' }).press('Home')
  await click('Camera')
  await page.getByRole('slider', { name: 'Music-driven zoom' }).press('Home')
  await click('Lighting')
  // Keep the palette fixed so the final silence can match the initial frame.
  await page.getByRole('switch', { name: 'Dynamic colours' }).uncheck()
  await click('Close')
  await page.evaluate(() => {
    navigator.mediaDevices.getDisplayMedia = async () => {
      const ctx = new AudioContext()
      await ctx.resume()
      const output = ctx.createMediaStreamDestination()
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      gain.gain.value = 0
      osc.connect(gain).connect(output)
      osc.start()
      window.tone = (hz) => {
        osc.frequency.value = hz
        gain.gain.value = hz ? 0.24 : 0
      }
      return output.stream
    }
  })
  await click('Audio source')
  await click('Share screen audio')
  await page.keyboard.press('h')
  for (const mode of ['Classic', 'Precision', 'Expressive']) {
    if (mode !== 'Classic') await page.keyboard.press('r')
    const results = await page.evaluate(async () => {
      const canvas = document.querySelector('canvas')
      const buffer = document.createElement('canvas')
      buffer.width = 200
      buffer.height = 150
      const ctx = buffer.getContext('2d', { willReadFrequently: true })
      async function frame(hz) {
        window.tone(hz)
        await new Promise((r) => setTimeout(r, 1400))
        return new Promise((resolve) =>
          requestAnimationFrame(() => {
            ctx.drawImage(canvas, 0, 0, 200, 150)
            resolve(ctx.getImageData(0, 0, 200, 150).data)
          }),
        )
      }
      const samples = []
      for (const hz of [0, 70, 700, 5200, 0]) samples.push(await frame(hz))
      const delta = (a, b) =>
        a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length
      return [
        delta(samples[0], samples[1]),
        delta(samples[0], samples[2]),
        delta(samples[0], samples[3]),
        delta(samples[1], samples[2]),
        delta(samples[2], samples[3]),
        delta(samples[0], samples[4]),
      ]
    })
    console.log(
      mode,
      'Pixel differences for bass, mids, treble, bass vs. mids, mids vs. treble, restored silence',
      results,
    )
    assert.ok(results.slice(0, 5).every((v) => v > 1))
    assert.ok(results[5] < 0.6)
  }
} finally {
  await browser.close()
}
