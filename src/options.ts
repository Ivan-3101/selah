export const styles = [
  'Energy',
  'Original',
  'Liquid Metal',
  'Wireframe',
] as const
export const atmospheres = ['Classic', 'Aurora', 'Nebula'] as const
export const responseModes = ['Classic', 'Precision', 'Expressive'] as const
export type ResponseMode = (typeof responseModes)[number]
export const palettes = [
  ['#637cff', '#bb79ff', '#ffc6af'],
  ['#297774', '#47e4dc', '#f2ffbc'],
  ['#bb3741', '#ff7834', '#ffe3a4'],
]
const skyDefaults = {
  atmosphere: 0,
  skyBrightness: 1,
  skySpeed: 1,
  skyResponse: 1,
}
export const defaults = {
  style: 0,
  ...skyDefaults,
  responseMode: 'Classic' as ResponseMode,
  response: 0.8,
  speed: 1,
  density: 0.75,
  dynamic: true,
  palette: 0,
  custom: [...palettes[0]],
  deformation: 0.87,
  size: 1,
  lightning: 1,
  smoothness: 0.32,
  colourSpeed: 1,
  glow: 0.8,
  trails: 0.42,
  orbit: true,
  camera: 0.62,
  adaptive: true,
}
export type Options = typeof defaults
export type Preset = { name: string; options: Options }
export const storageKey = 'selah.energy.presets.v1'

export function readPresets(json: string | null): Preset[] {
  if (!json) return []
  const list = JSON.parse(json)
  if (!Array.isArray(list)) throw Error('Invalid presets')
  return list.filter((p) => {
    if (!p?.options || typeof p.name !== 'string') return false
    // Older presets used the original response and starfield.
    const s = {
      ...skyDefaults,
      responseMode: defaults.responseMode,
      ...p.options,
    }
    p.options = s
    for (const [key, value] of Object.entries(defaults)) {
      if (typeof value === 'boolean' && typeof s[key] !== 'boolean')
        return false
      if (
        typeof value === 'number' &&
        !(
          Number.isFinite(s[key]) &&
          s[key] >= 0 &&
          s[key] <= (['style', 'palette'].includes(key) ? 3 : 2)
        )
      )
        return false
    }
    return (
      responseModes.includes(s.responseMode) &&
      Number.isInteger(s.style) &&
      Number.isInteger(s.atmosphere) &&
      s.atmosphere < atmospheres.length &&
      Number.isInteger(s.palette) &&
      s.size >= 0.5 &&
      Array.isArray(s.custom) &&
      s.custom.length === 3 &&
      s.custom.every(
        (color: unknown) =>
          typeof color === 'string' && /^#[a-f0-9]{6}$/i.test(color),
      )
    )
  })
}
