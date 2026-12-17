import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  AudioLines,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  EyeOff,
  FileMusic,
  Maximize,
  Minimize,
  MonitorSpeaker,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import '@fontsource-variable/manrope'
import './style.css'
import { Player } from './audio'
import { mount } from './engine'
import {
  atmospheres,
  defaults,
  responseModes,
  styles,
  type Options,
} from './options'
import { Settings } from './Settings'

const player = new Player()
const settings = { ...defaults }
const clock = (seconds: number) =>
  Math.floor(seconds / 60) +
  ':' +
  String(Math.floor(seconds % 60)).padStart(2, '0')

function Icon({
  name,
  children,
  onClick,
  className = '',
}: {
  name: string
  children: ReactNode
  onClick: () => void
  className?: string
}) {
  return (
    <button
      className={'icon ' + className}
      aria-label={name}
      title={name}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
function Range({
  name,
  value,
  max,
  set,
  step = 0.01,
}: {
  name: string
  value: number
  max: number
  set: (n: number) => void
  step?: number
}) {
  return (
    <input
      type="range"
      aria-label={name}
      value={value}
      max={max}
      min={0}
      step={step}
      onChange={(e) => set(e.target.valueAsNumber)}
      style={{ '--fill': (value / max) * 100 + '%' } as CSSProperties}
    />
  )
}
function Listening() {
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 300)
    return () => clearInterval(timer)
  }, [])
  const { section, bpm } = player.music
  const kind =
    player.kind === 'screen'
      ? 'Live capture'
      : player.kind === 'file'
        ? 'Local file'
        : 'Demo track'
  return (
    <small className="listening">
      {player.playing ? (
        <>
          {bpm > 0 ? bpm + ' BPM' : kind}
          <span>{section}</span>
        </>
      ) : (
        kind
      )}
    </small>
  )
}
function Timeline() {
  const [, tick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => {
      if (player.playing) tick((n) => n + 1)
    }, 200)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="timeline">
      {clock(player.position)}
      <Range
        name="Seek"
        max={player.duration}
        value={player.position}
        set={(n) => player.seek(n)}
      />
      {clock(player.duration)}
    </div>
  )
}

function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [, render] = useState(0)
  const refresh = () => render((n) => n + 1)
  const [panel, open] = useState('')
  const [hidden, hide] = useState(false)
  const [full, setFull] = useState(false)
  const [notice, message] = useState('')
  const [showResponse, setShowResponse] = useState(false)
  const [graphics, ready] = useState(true)
  const [busy, loading] = useState(false)
  const previousVolume = useRef(0.65)
  const live = player.kind === 'screen'
  function change(patch: Partial<Options>) {
    Object.assign(settings, patch)
    refresh()
  }
  function cycle(n: number) {
    change({ style: (settings.style + styles.length + n) % styles.length })
  }
  async function run(task: () => Promise<unknown>) {
    if (busy) return
    open('')
    message('')
    loading(true)
    try {
      await task()
    } catch (e) {
      if (e instanceof DOMException && e.name === 'NotAllowedError')
        message('Sharing was cancelled or blocked.')
      else
        message(e instanceof Error ? e.message : 'Could not load this source.')
    } finally {
      loading(false)
    }
  }
  const toggle = () => run(() => player.toggle())
  const fullscreen = () =>
    run(() =>
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen(),
    )

  useEffect(() => {
    if (!showResponse) return
    const timer = window.setTimeout(() => setShowResponse(false), 1350)
    return () => window.clearTimeout(timer)
  }, [showResponse, settings.responseMode])

  useEffect(() => {
    player.changed = refresh
    try {
      return mount(
        canvas.current!,
        () => player.energy(),
        player.detail,
        () => player.music,
        settings,
      )
    } catch {
      ready(false)
    }
  }, [])
  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement)
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return
      if (e.key === 'Escape') {
        open('')
        hide(false)
        message('')
        return
      }
      if (e.target instanceof HTMLInputElement && e.target.type === 'text')
        return
      if (e.key.toLowerCase() === 'r' && !e.repeat) {
        const next =
          (responseModes.indexOf(settings.responseMode) + 1) %
          responseModes.length
        change({ responseMode: responseModes[next] })
        setShowResponse(true)
        return
      }
      if (e.key.toLowerCase() === 'a' && !e.repeat) {
        change({ atmosphere: (settings.atmosphere + 1) % atmospheres.length })
        return
      }
      if (e.key.toLowerCase() === 'h') {
        open('')
        hide(!hidden)
        return
      }
      if (e.key.toLowerCase() === 'f') {
        fullscreen()
        return
      }
      if (e.target instanceof HTMLInputElement) return
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        toggle()
      }
      if (e.key === 'ArrowRight') cycle(1)
      if (e.key === 'ArrowLeft') cycle(-1)
    }
    document.addEventListener('fullscreenchange', onFull)
    window.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('fullscreenchange', onFull)
      window.removeEventListener('keydown', key)
    }
  })
  return (
    <main>
      <canvas
        tabIndex={-1}
        ref={canvas}
        data-immersive={hidden}
        aria-label={
          styles[settings.style] +
          ' visualizer. Drag to orbit and scroll to zoom.'
        }
        onClick={() => {
          if (canvas.current?.dataset.dragged === 'true') return
          open('')
          hide(false)
          canvas.current?.focus()
        }}
      />
      {!graphics && (
        <p className="fallback">
          WebGL 2 is unavailable. Enable graphics acceleration and reload to see
          the visualizer.
        </p>
      )}
      {!hidden && (
        <>
          <header>
            <div className="brand">
              <svg viewBox="0 0 44 40" aria-hidden="true">
                {[6, 15, 26, 36, 22, 30, 17, 8].map((h, i) => (
                  <path key={i} d={`M${4 + i * 5} ${20 - h / 2}v${h}`} />
                ))}
              </svg>
              SELAH
            </div>
            <nav>
              <button
                aria-label="Audio source"
                className="source glass"
                aria-expanded={panel === 'audio'}
                onClick={() => open(panel === 'audio' ? '' : 'audio')}
              >
                <AudioLines />
                Audio source
                <ChevronDown size={15} />
              </button>
              <Icon
                name="Visual settings"
                className="glass"
                onClick={() => open(panel === 'visual' ? '' : 'visual')}
              >
                <SlidersHorizontal />
              </Icon>
              <Icon
                name={full ? 'Exit fullscreen' : 'Fullscreen'}
                className="glass"
                onClick={fullscreen}
              >
                {full ? <Minimize /> : <Maximize />}
              </Icon>
            </nav>
          </header>
          {panel && (
            <aside className="glass">
              <div className="row">
                <strong>
                  {panel === 'visual' ? 'Visual settings' : 'Audio source'}
                </strong>
                <Icon name="Close" onClick={() => open('')}>
                  <X size={17} />
                </Icon>
              </div>
              {panel === 'audio' ? (
                <>
                  <button onClick={() => run(() => player.select())}>
                    <AudioLines />
                    Play demo{player.kind === 'demo' && <Check />}
                  </button>
                  <button onClick={() => file.current?.click()}>
                    <FileMusic />
                    Open audio file{player.kind === 'file' && <Check />}
                  </button>
                  <button onClick={() => run(() => player.capture())}>
                    <MonitorSpeaker />
                    Share screen audio{live && <Check />}
                  </button>
                  <p>
                    For Spotify on Windows, choose Entire Screen in Chrome or
                    Edge and enable audio sharing. For YouTube, share its tab.
                    SELAH processes audio locally.
                  </p>
                </>
              ) : (
                <Settings
                  settings={settings}
                  change={change}
                  recenter={() =>
                    canvas.current?.dispatchEvent(new Event('recenter'))
                  }
                />
              )}
            </aside>
          )}
          <footer>
            <section className="scene" aria-label="Sphere style">
              <Icon
                className="glass"
                name="Previous style"
                onClick={() => cycle(-1)}
              >
                <ChevronLeft />
              </Icon>
              <div>
                <h1 aria-live="polite">{styles[settings.style]}</h1>
                <div className="dots">
                  {styles.map((s, i) => (
                    <button
                      key={s}
                      title={s}
                      aria-label={'Show ' + s}
                      aria-pressed={i === settings.style}
                      onClick={() => change({ style: i })}
                    />
                  ))}
                </div>
              </div>
              <Icon
                className="glass"
                name="Next style"
                onClick={() => cycle(1)}
              >
                <ChevronRight />
              </Icon>
            </section>
            <section className="player glass" aria-label="Audio player">
              <div className="track">
                <div className="art">
                  <b />
                </div>
                <div>
                  <strong>{busy ? 'Loading...' : player.title}</strong>
                  <Listening />
                </div>
              </div>
              <div className="transport">
                {live ? (
                  <button className="stop" onClick={toggle}>
                    <Square size={15} fill="currentColor" />
                    Stop sharing
                  </button>
                ) : (
                  <>
                    <div className="controls">
                      <Icon
                        name="Back 10 seconds"
                        className="skip"
                        onClick={() => player.seek(player.position - 10)}
                      >
                        <RotateCcw />
                        <span>10</span>
                      </Icon>
                      <Icon
                        name={player.playing ? 'Pause' : 'Play'}
                        className="play"
                        onClick={toggle}
                      >
                        {player.playing ? (
                          <Pause fill="currentColor" />
                        ) : (
                          <Play fill="currentColor" />
                        )}
                      </Icon>
                      <Icon
                        name="Forward 10 seconds"
                        className="skip"
                        onClick={() => player.seek(player.position + 10)}
                      >
                        <RotateCw />
                        <span>10</span>
                      </Icon>
                    </div>
                    <Timeline />
                  </>
                )}
              </div>
              <div className="volume">
                {!live && (
                  <>
                    <Icon
                      name={player.volume ? 'Mute' : 'Unmute'}
                      onClick={() => {
                        if (player.volume)
                          previousVolume.current = player.volume
                        player.setVolume(
                          player.volume ? 0 : previousVolume.current,
                        )
                      }}
                    >
                      {player.volume ? <Volume2 /> : <VolumeX />}
                    </Icon>
                    <Range
                      name="Volume"
                      value={player.volume}
                      max={1}
                      set={(n) => player.setVolume(n)}
                    />
                  </>
                )}
                <Icon
                  name="Hide controls (H). Click the sphere to restore."
                  onClick={() => {
                    open('')
                    hide(true)
                  }}
                >
                  <EyeOff />
                </Icon>
              </div>
            </section>
          </footer>
        </>
      )}
      <input
        ref={file}
        hidden
        type="file"
        accept="audio/*"
        onChange={(e) => {
          const selected = e.target.files?.[0]
          if (selected) run(() => player.select(selected))
          e.target.value = ''
        }}
      />
      {showResponse && !notice && (
        <div className="response-toast glass" role="status">
          <kbd>R</kbd> {settings.responseMode}
        </div>
      )}
      {notice && (
        <div className="notice glass" role="alert">
          {notice}
          <Icon name="Dismiss" onClick={() => message('')}>
            <X />
          </Icon>
        </div>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
