/** Synthesised sound and music, so the game ships with no audio files. */
const BEAT = 60 / 84
/** Am9, Fmaj7, C(add9), G6 as MIDI notes: bass root first, then the chord tones the arpeggio walks. */
const PROGRESSION = [
  [45, 64, 67, 71, 72, 76],
  [41, 64, 65, 69, 72, 76],
  [48, 62, 64, 67, 72, 74],
  [43, 62, 64, 67, 71, 74],
] as const
const ARP_ORDER = [1, 3, 2, 4, 3, 5, 4, 2]

const midi = (note: number) => 440 * 2 ** ((note - 69) / 12)

export class Sound {
  enabled = true
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private scrape: { gain: GainNode; filter: BiquadFilterNode } | null = null
  private musicBus: GainNode | null = null
  private musicOn = true
  private nextEighth = 0
  private eighth = 0
  /** 0 calm, 1 adds a high sparkle layer while a loop streak is running. */
  intensity = 0
  /** Reasons to stay silent regardless of settings: an ad is playing, the portal asks for silence. */
  private silencedBy = new Set<string>()

  silence(reason: string, on: boolean): void {
    if (on) this.silencedBy.add(reason)
    else this.silencedBy.delete(reason)
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.silencedBy.size ? 0 : 0.55, this.ctx.currentTime, 0.03)
  }

  /** Must be called from a user gesture. */
  unlock(): void {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    this.ctx = new AudioContext()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.silencedBy.size ? 0 : 0.55
    const comp = this.ctx.createDynamicsCompressor()
    this.master.connect(comp).connect(this.ctx.destination)
    this.startScrape()
    this.musicBus = this.ctx.createGain()
    this.musicBus.gain.value = this.musicOn ? 1 : 0
    const warmth = this.ctx.createBiquadFilter()
    warmth.type = 'lowpass'
    warmth.frequency.value = 3200
    this.musicBus.connect(warmth).connect(this.master)
    this.nextEighth = this.ctx.currentTime + 0.1
    // Look-ahead scheduling keeps the beat steady even when frames stutter.
    setInterval(() => this.scheduleMusic(), 60)
  }

  get music(): boolean {
    return this.musicOn
  }

  set music(on: boolean) {
    this.musicOn = on
    if (this.ctx && this.musicBus) this.musicBus.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.15)
  }

  /** Silences everything while the page is hidden; portals require it. */
  suspend(): void {
    void this.ctx?.suspend()
  }

  resume(): void {
    void this.ctx?.resume()
  }

  private scheduleMusic(): void {
    const ctx = this.ctx
    if (!ctx || ctx.state !== 'running') return
    if (this.nextEighth < ctx.currentTime) this.nextEighth = ctx.currentTime + 0.05
    while (this.nextEighth < ctx.currentTime + 0.3) {
      if (this.musicOn) this.playEighth(this.eighth, this.nextEighth)
      this.eighth += 1
      this.nextEighth += BEAT / 2
    }
  }

  private playEighth(index: number, at: number): void {
    const bar = Math.floor(index / 8) % PROGRESSION.length
    const chord = PROGRESSION[bar]
    const inBar = index % 8
    if (inBar === 0) {
      for (const note of chord.slice(1, 4)) this.musicNote(midi(note), at, BEAT * 4, 0.018, 'triangle', 0.6)
      this.musicNote(midi(chord[0]), at, BEAT * 1.8, 0.09, 'sine', 0.02)
    }
    if (inBar === 4) this.musicNote(midi(chord[0]), at, BEAT * 1.6, 0.06, 'sine', 0.02)
    this.musicNote(midi(chord[ARP_ORDER[inBar]] + 12), at, BEAT * 0.9, inBar % 2 === 0 ? 0.03 : 0.02, 'sine', 0.005)
    if (this.intensity > 0) this.musicNote(midi(chord[ARP_ORDER[(inBar + 3) % 8]] + 24), at + BEAT / 4, BEAT * 0.5, 0.012, 'triangle', 0.005)
  }

  private musicNote(freq: number, start: number, length: number, volume: number, type: OscillatorType, attack: number): void {
    const ctx = this.ctx
    if (!ctx || !this.musicBus) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(gain).connect(this.musicBus)
    osc.start(start)
    osc.stop(start + length + 0.05)
  }

  private startScrape(): void {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 2400
    filter.Q.value = 0.8
    const gain = ctx.createGain()
    gain.gain.value = 0
    source.connect(filter).connect(gain).connect(this.master)
    source.start()
    this.scrape = { gain, filter }
  }

  /** Continuous blade scrape: louder and brighter while carving. */
  skate(active: boolean, turning: boolean): void {
    if (!this.ctx || !this.scrape) return
    const now = this.ctx.currentTime
    const level = !this.enabled || !active ? 0 : turning ? 0.09 : 0.035
    this.scrape.gain.gain.setTargetAtTime(level, now, 0.06)
    this.scrape.filter.frequency.setTargetAtTime(turning ? 3600 : 2200, now, 0.08)
  }

  private tone(freq: number, at: number, length: number, volume: number, type: OscillatorType = 'sine'): void {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.enabled) return
    const start = ctx.currentTime + at
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, start)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(gain).connect(this.master)
    osc.start(start)
    osc.stop(start + length + 0.02)
  }

  private noise(at: number, length: number, volume: number, freq: number, q = 1): void {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.enabled) return
    const start = ctx.currentTime + at
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    const gain = ctx.createGain()
    gain.gain.value = volume
    source.connect(filter).connect(gain).connect(this.master)
    source.start(start)
  }

  /** Rising chimes, one per collected item, on a pentatonic scale. */
  collect(count: number, multiplier: number): void {
    const scale = [0, 2, 4, 7, 9]
    for (let i = 0; i < Math.min(count, 14); i++) {
      const semis = scale[i % 5] + 12 * Math.floor(i / 5)
      const freq = 880 * 2 ** (semis / 12)
      this.tone(freq, 0.09 + i * 0.035, 0.32, 0.14, 'triangle')
      this.tone(freq * 2, 0.09 + i * 0.035, 0.18, 0.04, 'sine')
    }
    // Loop close "whoomp" scaled by the multiplier.
    this.tone(220, 0, 0.35, 0.18 + multiplier * 0.03, 'sine')
    this.tone(330, 0, 0.28, 0.08, 'triangle')
    if (multiplier >= 3) {
      const chord = [523.25, 659.25, 783.99, 1046.5]
      chord.forEach((f, i) => this.tone(f, 0.12 + Math.min(count, 14) * 0.035 + i * 0.03, 0.7, 0.07, 'triangle'))
    }
  }

  emptyLoop(): void {
    this.tone(392, 0, 0.18, 0.06, 'triangle')
  }

  shatter(): void {
    this.noise(0, 0.35, 0.5, 5200, 0.7)
    for (let i = 0; i < 6; i++) this.tone(2400 + Math.random() * 2600, i * 0.03, 0.12, 0.05, 'square')
  }

  collapse(): void {
    this.noise(0, 0.6, 0.7, 380, 0.6)
    this.tone(110, 0, 0.5, 0.25, 'sine')
    this.tone(82, 0.08, 0.6, 0.2, 'sine')
  }

  fall(): void {
    this.noise(0, 0.25, 0.6, 900, 0.5)
    this.tone(160, 0, 0.3, 0.2, 'sine')
  }

  nearMiss(): void {
    this.noise(0, 0.18, 0.25, 1800, 2)
  }

  tap(): void {
    this.tone(1200, 0, 0.06, 0.05, 'sine')
  }

  buy(): void {
    ;[659.25, 880, 1318.5].forEach((f, i) => this.tone(f, i * 0.06, 0.3, 0.1, 'triangle'))
  }

  end(): void {
    ;[783.99, 659.25, 523.25].forEach((f, i) => this.tone(f, i * 0.09, 0.4, 0.09, 'triangle'))
  }

  tick(): void {
    this.tone(1760, 0, 0.05, 0.05, 'square')
  }

  /** A relic surfaces somewhere on the lake: a soft bell so the player looks for it. */
  relicIn(): void {
    ;[1567.98, 2093].forEach((f, i) => this.tone(f, i * 0.12, 0.9, 0.05, 'sine'))
  }

  relicCaught(): void {
    ;[783.99, 987.77, 1174.66, 1567.98, 1975.53].forEach((f, i) => this.tone(f, 0.15 + i * 0.07, 0.8, 0.07, 'triangle'))
  }

  gust(): void {
    this.noise(0, 1.4, 0.35, 600, 0.4)
  }

  /** Coach nudge: a soft rising two-note "this way", quieter than any catch. */
  nudge(): void {
    ;[659.25, 987.77].forEach((f, i) => this.tone(f, i * 0.11, 0.35, 0.06, 'sine'))
  }

  mission(): void {
    ;[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, i * 0.08, 0.6, 0.08, 'triangle'))
  }
}
