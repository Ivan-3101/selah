import { Music } from './music'
import { compose } from './demo'
import { bands, measure } from './spectrum'

export type Kind = 'demo' | 'file' | 'screen'
const silence = { bass: 0, mids: 0, highs: 0 }

export class Player {
  kind: Kind = 'demo'
  title = 'Celestial Drift'
  playing = false
  volume = 0.65
  music = new Music()
  private timer?: number
  private lastSample = 0
  private current: typeof silence = silence
  private context?: AudioContext
  private analyser?: AnalyserNode
  private gain?: GainNode
  private bins = new Float32Array(1024)
  readonly detail = new Float32Array(bands)
  private demo?: AudioBuffer
  private buffer?: AudioBuffer
  private source?: AudioBufferSourceNode
  private stream?: MediaStream
  private input?: MediaStreamAudioSourceNode
  private offset = 0
  private started = 0
  changed = () => {}

  get duration() {
    return this.buffer?.duration ?? 96
  }
  get position() {
    const elapsed =
      this.playing && this.context ? this.context.currentTime - this.started : 0
    return (this.offset + elapsed) % this.duration
  }

  private async ready() {
    if (!this.context) {
      const ctx = (this.context = new AudioContext())
      this.analyser = ctx.createAnalyser()
      this.analyser.fftSize = 2048
      this.analyser.smoothingTimeConstant = 0.08
      this.gain = ctx.createGain()
      this.gain.gain.value = this.volume
      this.gain.connect(ctx.destination)
    }
    await this.context.resume()
    return this.context
  }

  private clear() {
    window.clearInterval(this.timer)
    this.music = new Music()
    this.current = silence
    this.detail.fill(0)
    this.source?.stop()
    this.source?.disconnect()
    this.source = undefined
    this.input?.disconnect()
    this.input = undefined
    this.stream?.getTracks().forEach((track) => track.stop())
    this.stream = undefined
    this.playing = false
  }

  private play() {
    const ctx = this.context!
    if (this.kind === 'demo') this.buffer = this.demo ??= compose(ctx)
    const node = (this.source = ctx.createBufferSource())
    node.buffer = this.buffer!
    node.loop = true
    node.connect(this.analyser!)
    node.connect(this.gain!)
    this.started = ctx.currentTime
    node.start(0, this.offset)
    this.startAnalysis()
    this.changed()
  }

  async select(file?: File) {
    const ctx = await this.ready()
    const decoded = file
      ? await ctx.decodeAudioData(await file.arrayBuffer())
      : undefined
    this.clear()
    this.kind = file ? 'file' : 'demo'
    this.title = file ? file.name.replace(/\.[^.]+$/, '') : 'Celestial Drift'
    this.buffer = decoded
    this.offset = 0
    this.play()
  }

  async capture() {
    if (!navigator.mediaDevices?.getDisplayMedia)
      throw Error(
        'Use desktop Chrome or Edge on HTTPS or localhost to share audio.',
      )
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true,
      systemAudio: 'include',
    } as DisplayMediaStreamOptions)
    try {
      if (!stream.getAudioTracks().length)
        throw Error(
          'No audio shared. Choose a tab or Entire Screen and enable audio sharing.',
        )
      const ctx = await this.ready()
      const input = ctx.createMediaStreamSource(stream)
      this.clear()
      this.stream = stream
      this.input = input
      // Keep capture out of the speakers to prevent feedback. Never read video frames.
      input.connect(this.analyser!)
      this.kind = 'screen'
      this.title = 'Shared audio'
      this.startAnalysis()
      stream.getTracks().forEach(
        (track) =>
          (track.onended = () => {
            if (stream === this.stream) this.stopCapture()
          }),
      )
      this.changed()
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop())
      throw error
    }
  }

  stopCapture() {
    this.clear()
    this.offset = 0
    this.kind = 'demo'
    this.title = 'Celestial Drift'
    this.buffer = this.demo
    this.changed()
  }

  async toggle() {
    if (this.kind === 'screen') return this.stopCapture()
    if (this.playing) {
      this.offset = this.position
      this.clear()
      this.changed()
    } else {
      await this.ready()
      this.play()
    }
  }

  seek(time: number) {
    this.offset = Math.max(0, Math.min(time, this.duration - 0.001))
    if (this.playing) {
      this.clear()
      this.play()
    }
    this.changed()
  }

  setVolume(value: number) {
    this.volume = value
    if (this.gain)
      this.gain.gain.setTargetAtTime(value, this.context!.currentTime, 0.02)
    this.changed()
  }

  // Use the audio clock so BPM and section timing are independent of render FPS.
  private startAnalysis() {
    this.playing = true
    const ctx = this.context!,
      analyser = this.analyser!
    this.lastSample = ctx.currentTime
    this.timer = window.setInterval(() => {
      const dt = ctx.currentTime - this.lastSample
      if (dt <= 0) return
      this.lastSample = ctx.currentTime
      if (dt > 0.5) this.music = new Music()
      analyser.getFloatFrequencyData(this.bins)
      this.current = measure(
        this.bins,
        ctx.sampleRate,
        analyser.fftSize,
        this.detail,
      )
      this.music.update(this.current, Math.min(dt, 0.25))
    }, 16)
  }
  energy() {
    return this.current
  }
}
