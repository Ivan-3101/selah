import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1000, height: 740 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(process.env.SELAH_URL || 'http://127.0.0.1:5173/')
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  const slider = (name) => p.getByRole('slider', { name, exact: true })
  await click('Play')
  for (let i = 0; i < 6; i++) {
    await p.waitForTimeout(2000)
    console.log(await p.locator('.listening').innerText())
  }
  const bpm = parseInt(await p.locator('.listening').innerText())
  assert.ok(Math.abs(bpm - 80) <= 2, 'Demo BPM estimate: ' + bpm)
  await p.screenshot({ path: 'test-results/tempo.png' })
  await click('Pause')
  await click('Visual settings')
  const mode = (name) =>
    p
      .getByRole('group', { name: 'Musical response' })
      .getByRole('button', { name })
  await mode('Precision').click()
  await slider('Motion speed').press('Home')
  await slider('Deformation').press('Home')
  await slider('Sphere size').press('ArrowLeft')
  await click('Lighting')
  await slider('Lightning intensity').press('End')
  await slider('Light trails').press('Home')
  await p.getByRole('switch', { name: 'Dynamic colours' }).uncheck()
  await p.getByLabel('Midtone colour').fill('#fc2a78')
  assert.equal(
    await p
      .getByRole('button', { name: 'Custom', exact: true })
      .getAttribute('aria-pressed'),
    'true',
  )
  await click('Camera')
  await p.getByRole('switch', { name: 'Auto orbit' }).uncheck()
  await click('Presets')
  await p.getByLabel('Preset name').pressSequentially('Fresh hue')
  await click('Save')
  await p.screenshot({ path: 'test-results/presets.png' })
  await p.reload()
  await click('Visual settings')
  await click('Presets')
  await p.locator('.preset button').first().click()
  await click('Sphere')
  assert.equal(await mode('Precision').getAttribute('aria-pressed'), 'true')
  assert.equal(await slider('Deformation').inputValue(), '0')
  assert.equal(await slider('Sphere size').inputValue(), '0.99')
  await click('Lighting')
  assert.equal(await slider('Lightning intensity').inputValue(), '2')
  assert.equal(await p.getByLabel('Midtone colour').inputValue(), '#fc2a78')
  await click('Camera')
  assert.equal(
    await p.getByRole('switch', { name: 'Auto orbit' }).isChecked(),
    false,
  )
  await click('Close')
  await p.waitForTimeout(1000)
  const before = await p.screenshot()
  await p.mouse.move(450, 280)
  await p.mouse.down()
  await p.mouse.move(525, 340, { steps: 5 })
  await p.mouse.up()
  await p.mouse.wheel(0, 180)
  await p.waitForTimeout(1400)
  const after = await p.screenshot({ path: 'test-results/moved.png' })
  assert.ok(!before.equals(after))
  await click('Visual settings')
  await click('Presets')
  await click('Delete Fresh hue')
  assert.equal(await p.locator('.preset').count(), 0)
  await click('Reset settings')
  await click('Sphere')
  assert.equal(await mode('Classic').getAttribute('aria-pressed'), 'true')
  assert.equal(await slider('Deformation').inputValue(), '0.87')
  await p.setViewportSize({ width: 390, height: 720 })
  await mode('Expressive').click()
  assert.equal(await mode('Expressive').getAttribute('aria-pressed'), 'true')
  await p.screenshot({ path: 'test-results/response-mobile.png' })
  await click('Lighting')
  await p.screenshot({ path: 'test-results/mobile-settings.png' })
  assert.ok(
    await p.locator('aside').evaluate((e) => e.scrollWidth <= e.clientWidth),
  )
  assert.deepEqual(errors, [])
  console.log('Presets and controls passed')
} finally {
  await browser.close()
}
