// Procedural WebAudio sound effects for Duskwild. No audio files: every
// sound is an oscillator or filtered noise burst built at play time.
// The context is created on the first user gesture, so autoplay rules
// never block the game; M mutes everything.

export class SoundFX {
  constructor() {
    this.context = null;
    this.muted = false;
    this._crackleTimer = 0;
  }

  /** Create (or resume) the audio context after a user gesture. */
  ensure() {
    if (typeof window === 'undefined' || !window.AudioContext) return;
    if (!this.context) this.context = new window.AudioContext();
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, seconds, type, volume, slideTo) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  _noise(seconds, volume, filterFreq) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(now);
  }

  /** Axe swing whoosh. */
  swing() { this._noise(0.12, 0.12, 1800); }

  /** Axe thunk into wood. */
  chop() {
    this._tone(110, 0.12, 'sine', 0.35, 55);
    this._noise(0.08, 0.2, 700);
  }

  /** Rock pick strike. */
  mine() {
    this._tone(320, 0.08, 'square', 0.12, 180);
    this._noise(0.06, 0.18, 2400);
  }

  /** Berry picked up. */
  pickup() { this._tone(660, 0.12, 'sine', 0.2, 990); }

  /** Eating a berry. */
  eat() {
    this._tone(440, 0.1, 'sine', 0.2, 520);
    setTimeout(() => this._tone(580, 0.12, 'sine', 0.18, 720), 90);
  }

  /** Wolf growl: low sawtooth wobble. */
  growl() { this._tone(70, 0.7, 'sawtooth', 0.16, 55); }

  /** Player hurt thud. */
  hurt() {
    this._tone(160, 0.18, 'square', 0.25, 70);
    this._noise(0.12, 0.2, 500);
  }

  /** Wolf driven off yelp. */
  yelp() { this._tone(520, 0.25, 'sine', 0.2, 880); }

  /** Dawn chime: two bright notes. */
  dawn() {
    this._tone(523, 0.4, 'sine', 0.16);
    setTimeout(() => this._tone(784, 0.6, 'sine', 0.16), 160);
  }

  /** Building placed: wooden knock + thud. */
  build() {
    this._tone(220, 0.1, 'triangle', 0.25, 180);
    setTimeout(() => this._tone(180, 0.14, 'triangle', 0.22, 140), 110);
  }

  /** Campfire crackle pops while the player stands near a lit fire. */
  updateCrackle(dt, nearFire) {
    if (!this.context || this.muted || !nearFire) return;
    this._crackleTimer -= dt;
    if (this._crackleTimer <= 0) {
      this._crackleTimer = 0.15 + Math.random() * 0.5;
      this._noise(0.05, 0.05 + Math.random() * 0.05, 3000);
    }
  }
}
