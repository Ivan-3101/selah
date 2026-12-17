import { useState, type CSSProperties } from 'react'
import {
  RotateCcw,
  Trash2,
  Check,
  Plus,
  Crosshair,
  Stars,
  Waves,
  CloudMoon,
} from 'lucide-react'
import {
  atmospheres,
  responseModes,
  styles,
  defaults,
  palettes,
  storageKey,
  readPresets,
  type Options,
  type Preset,
} from './options'

const tabs = ['Sphere', 'Lighting', 'Atmosphere', 'Camera', 'Presets'] as const
const skyIcons = [Stars, Waves, CloudMoon]
const responseHints = {
  Classic: 'Original motion with a shared pulse across all frequencies.',
  Precision: 'Quick bass hits, fine treble detail and a fast return to rest.',
  Expressive: 'Distinct hits with longer, flowing movements between beats.',
}
type SliderKey = {
  [K in keyof Options]: Options[K] extends number ? K : never
}[keyof Options]
type Props = {
  settings: Options
  change: (patch: Partial<Options>) => void
  recenter: () => void
}

export function Settings({ settings: s, change, recenter }: Props) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Sphere')
  const [name, setName] = useState('')
  const [status, report] = useState('')
  const [presets, setPresets] = useState<Preset[]>(() => {
    try {
      return readPresets(localStorage.getItem(storageKey))
    } catch {
      return []
    }
  })
  function save(list: Preset[], info: string) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(list))
      setPresets(list)
      report(info)
      setName('')
    } catch {
      report(
        'Browser storage is unavailable. Allow site storage to save presets.',
      )
    }
  }
  function range(key: SliderKey, label: string, max = 2, min = 0) {
    const value = s[key]
    return (
      <label className="control">
        <span className="row">
          {label}
          <span>{Math.round(value * 100)}%</span>
        </span>
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step=".01"
          value={value}
          style={
            {
              '--fill': ((value - min) / (max - min)) * 100 + '%',
            } as CSSProperties
          }
          onChange={(e) => change({ [key]: e.currentTarget.valueAsNumber })}
        />
      </label>
    )
  }
  function toggle(key: 'dynamic' | 'orbit' | 'adaptive', label: string) {
    return (
      <button
        role="switch"
        className="effect"
        aria-checked={s[key]}
        onClick={() => change({ [key]: !s[key] })}
      >
        {label}
        <span />
      </button>
    )
  }
  const selected = palettes[s.palette] ?? s.custom
  const exists = presets.some((p) => p.name === name.trim())
  return (
    <div className="settings">
      <div className="tabs">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              setTab(t)
              report('')
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 'Sphere' && (
        <>
          <div className="row">
            <strong>Musical response</strong>
            <kbd>R</kbd>
          </div>
          <div
            className="tabs responses"
            role="group"
            aria-label="Musical response"
          >
            {responseModes.map((mode) => (
              <button
                key={mode}
                aria-pressed={s.responseMode === mode}
                onClick={() => change({ responseMode: mode })}
              >
                {mode}
              </button>
            ))}
          </div>
          <p className="response-hint">{responseHints[s.responseMode]}</p>
          {range('response', 'Audio sensitivity')}
          {range('deformation', 'Deformation', 1.5)}
          {range('smoothness', 'Surface smoothness', 1)}
          {range('size', 'Sphere size', 1.45, 0.5)}
          {range('speed', 'Motion speed')}
          {toggle('adaptive', 'Adaptive response')}
        </>
      )}
      {tab === 'Lighting' && (
        <>
          <div className="row">
            Palette
            <div className="swatches">
              {[...palettes, s.custom].map((colors, i) => (
                <button
                  key={i}
                  aria-label={['Celestial', 'Eden', 'Glory', 'Custom'][i]}
                  aria-pressed={s.palette === i}
                  style={{
                    background:
                      'linear-gradient(135deg,' + colors.join(',') + ')',
                  }}
                  onClick={() => change({ palette: i })}
                />
              ))}
            </div>
          </div>
          <div className="row">
            Edit colours
            <div className="paint">
              {selected.map((color, i) => (
                <input
                  type="color"
                  key={i}
                  aria-label={
                    ['Shadow colour', 'Midtone colour', 'Highlight colour'][i]
                  }
                  value={color}
                  onChange={(e) => {
                    const custom = [...selected]
                    custom[i] = e.currentTarget.value
                    change({ palette: 3, custom })
                  }}
                />
              ))}
            </div>
          </div>
          {toggle('dynamic', 'Dynamic colours')}
          {s.dynamic && range('colourSpeed', 'Colour speed')}
          {s.style === 0 && range('lightning', 'Lightning intensity')}
          {range('glow', 'Glow intensity')}
          {range('trails', 'Light trails', 1)}
        </>
      )}
      {tab === 'Atmosphere' && (
        <>
          <div className="skies" role="group" aria-label="Atmosphere">
            {atmospheres.map((sky, i) => {
              const Icon = skyIcons[i]
              return (
                <button
                  key={sky}
                  aria-pressed={s.atmosphere === i}
                  onClick={() => change({ atmosphere: i })}
                >
                  <Icon />
                  {sky}
                </button>
              )
            })}
          </div>
          {s.atmosphere !== 0 && (
            <>
              {range('skyBrightness', 'Atmosphere brightness')}
              {range('skySpeed', 'Drift speed')}
              {range('skyResponse', 'Music response')}
            </>
          )}
          {range('density', 'Star density', 1)}
          <p>
            Press <kbd>A</kbd> to cycle backgrounds, even with controls hidden.
          </p>
        </>
      )}
      {tab === 'Camera' && (
        <>
          {toggle('orbit', 'Auto orbit')}
          {range('camera', 'Music-driven zoom', 1)}
          <p>
            Drag in any direction to orbit the sphere. Scroll over it to zoom.
            Double-click to return to the opening view.
          </p>
          <button className="subbutton" onClick={recenter}>
            <Crosshair /> Recenter camera
          </button>
        </>
      )}
      {tab === 'Presets' && (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const title = name.trim()
              if (!title) return
              const entry = { name: title, options: structuredClone(s) }
              save(
                [...presets.filter((p) => p.name !== title), entry],
                'Saved ' + title,
              )
            }}
          >
            <input
              type="text"
              placeholder="Preset name"
              aria-label="Preset name"
              maxLength={48}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                report('')
              }}
            />
            <button className="save" disabled={!name.trim()}>
              {exists ? <Check /> : <Plus />}
              {exists ? 'Update' : 'Save'}
            </button>
          </form>
          <p role="status">
            {status ||
              'Save this style, palette and controls in this browser. Select a preset to apply it.'}
          </p>
          {presets.map((p) => (
            <div className="preset" key={p.name}>
              <button
                onClick={() => {
                  change(structuredClone(p.options))
                  setName(p.name)
                  report('Applied ' + p.name)
                }}
              >
                <i
                  style={{
                    background:
                      'linear-gradient(135deg,' +
                      (palettes[p.options.palette] ?? p.options.custom).join(
                        ',',
                      ) +
                      ')',
                  }}
                />
                <span>
                  {p.name}
                  <small>
                    {styles[p.options.style]} ·{' '}
                    {atmospheres[p.options.atmosphere]}
                    {' · '}
                    {p.options.responseMode}
                  </small>
                </span>
              </button>
              <button
                aria-label={'Delete ' + p.name}
                onClick={() =>
                  save(
                    presets.filter((x) => x.name !== p.name),
                    'Deleted ' + p.name,
                  )
                }
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </>
      )}
      <button
        className="subbutton reset"
        onClick={() => {
          change({ ...defaults, style: s.style })
          recenter()
          report('')
          setName('')
        }}
      >
        <RotateCcw /> Reset settings
      </button>
      <div className="license">
        <div>© 2026 Ivan Dsouza · No warranty</div>
        <a
          href={import.meta.env.DEV ? './LICENSE' : './LICENSE.txt'}
          target="_blank"
          rel="noreferrer"
        >
          GPLv3 only
        </a>
        <a href={import.meta.env.SOURCE_ARCHIVE}>Source code (ZIP)</a>
        {import.meta.env.PROD && (
          <a href="./THIRD-PARTY-NOTICES.txt" target="_blank" rel="noreferrer">
            Third-party notices
          </a>
        )}
      </div>
    </div>
  )
}
