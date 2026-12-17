import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(process.env.SELAH_URL || 'http://127.0.0.1:5173/')
  const button = (name) => p.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const slider = (name) => p.getByRole('slider', { name, exact: true })
  const selected = async (name) =>
    assert.equal(await button(name).getAttribute('aria-pressed'), 'true')

  // Freeze the scene and disable post-processing to isolate the sky pixels.
  await click('Visual settings')
  await slider('Motion speed').press('Home')
  await click('Lighting')
  await slider('Glow intensity').press('Home')
  await slider('Light trails').press('Home')
  await click('Atmosphere')
  await selected('Classic')
  await click('Close')
  await p.keyboard.press('h')
  await p.waitForTimeout(1500)
  const frame = () =>
    p.evaluate(async () => {
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      const buf = document.createElement('canvas')
      buf.width = 96
      buf.height = 60
      const ctx = buf.getContext('2d')
      ctx.drawImage(document.querySelector('canvas'), 0, 0, 96, 60)
      return {
        sky: [...ctx.getImageData(0, 0, 20, 60).data],
        core: [...ctx.getImageData(44, 26, 8, 8).data],
      }
    })
  const classic = await frame()
  await p.keyboard.press('a')
  const aurora = await frame()
  await p.keyboard.press('a')
  const nebula = await frame()
  const diff = (a, b) =>
    a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length
  for (const look of [aurora, nebula]) {
    assert.ok(diff(look.sky, classic.sky) > 3)
    assert.ok(diff(look.core, classic.core) < 1)
  }
  assert.ok(diff(aurora.sky, nebula.sky) > 3)
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('h')
  assert.equal(await p.locator('h1').innerText(), 'Original')
  await click('Visual settings')
  await click('Atmosphere')
  await selected('Nebula')
  await slider('Drift speed').press('Home')
  await slider('Atmosphere brightness').press('End')
  await slider('Music response').press('ArrowLeft')
  await click('Presets')
  await p.getByLabel('Preset name').pressSequentially('Deep space')
  await click('Save')
  await p.reload()
  await click('Visual settings')
  await click('Presets')
  await p.locator('.preset button').first().click()
  await click('Atmosphere')
  await selected('Nebula')
  assert.equal(await slider('Drift speed').inputValue(), '0')
  assert.equal(await slider('Atmosphere brightness').inputValue(), '2')
  assert.equal(await slider('Music response').inputValue(), '0.99')
  await p.setViewportSize({ width: 320, height: 700 })
  await click('Aurora')
  await selected('Aurora')
  await p.screenshot({ path: 'test-results/atmosphere-mobile.png' })
  assert.ok(
    await p.locator('aside').evaluate((el) => el.scrollWidth <= el.clientWidth),
  )
  await click('Reset settings')
  await selected('Classic')
  await click('Lighting')
  assert.ok(
    await p.getByRole('switch', { name: 'Dynamic colours' }).isChecked(),
  )
  assert.deepEqual(errors, [])
  console.log(
    'Atmosphere rendering, shortcuts, presets and mobile layout passed',
  )
} finally {
  await browser.close()
}
