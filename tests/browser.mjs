import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(process.env.SELAH_URL || 'http://127.0.0.1:5173/')
  await p.waitForSelector('canvas')
  assert.equal(await p.locator('h1').innerText(), 'Energy')
  await p.waitForTimeout(1200)
  console.log(await p.locator('body').innerText(), errors)
  await p.screenshot({ path: 'test-results/desktop.png' })
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  await click('Play')
  await p.keyboard.press('h')
  for (const mode of ['Precision', 'Expressive', 'Classic']) {
    await p.keyboard.press('r')
    assert.match(await p.getByRole('status').innerText(), new RegExp(mode))
  }
  await p.keyboard.press('h')
  assert.ok(
    await p.getByRole('button', { name: 'Pause', exact: true }).isVisible(),
  )
  await p.waitForTimeout(1400)
  await p.screenshot({ path: 'test-results/playing.png' })
  await click('Pause')
  await click('Forward 10 seconds')
  assert.match(await p.locator('.timeline').innerText(), /0:1/)
  for (const style of ['Original', 'Liquid Metal', 'Wireframe', 'Energy']) {
    await click('Next style')
    assert.equal(await p.locator('h1').innerText(), style)
    await p.screenshot({ path: 'test-results/' + style + '.png' })
  }
  await click('Visual settings')
  await p.screenshot({ path: 'test-results/controls.png' })
  await click('Lighting')
  await p.screenshot({ path: 'test-results/lights.png' })
  const toggle = p.getByRole('switch', { name: 'Dynamic colours' })
  assert.equal(await toggle.getAttribute('aria-checked'), 'true')
  await toggle.click()
  assert.equal(await toggle.getAttribute('aria-checked'), 'false')
  await click('Eden')
  await click('Reset settings')
  assert.equal(await toggle.getAttribute('aria-checked'), 'true')
  await click('Close')
  await p.keyboard.press('h')
  assert.equal(await p.locator('footer').count(), 0)
  await p.keyboard.press('h')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(400)
  await p.screenshot({ path: 'test-results/mobile.png' })
  assert.equal(
    await p.locator('.player').evaluate((e) => e.scrollWidth <= e.clientWidth),
    true,
  )
  await click('Audio source')
  await p.evaluate(() => {
    navigator.mediaDevices.getDisplayMedia = async () => {
      const ctx = new AudioContext()
      const output = ctx.createMediaStreamDestination()
      const osc = ctx.createOscillator()
      osc.connect(output)
      osc.start()
      return output.stream
    }
  })
  await click('Share screen audio')
  await click('Stop sharing')
  const wav = Buffer.alloc(16044)
  wav.write('RIFF')
  wav.writeUInt32LE(16036, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24)
  wav.writeUInt32LE(16000, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(16000, 40)
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'sample.wav', mimeType: 'audio/wav', buffer: wav })
  await click('Pause')
  assert.equal(await p.locator('.track strong').innerText(), 'sample')
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
