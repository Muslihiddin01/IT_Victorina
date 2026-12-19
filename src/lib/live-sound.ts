// Музыка и звуки игры на доске. Всё собирается прямо в браузере (Web Audio API) — файлов нет.
// Мелодии написаны для этого сайта, поэтому ни у кого нет на них авторских прав.
//
// Две петли: «lobby» — бодрая (ожидание игроков и рейтинг), «question» — напряжённая (время на ответ).
// Звуки: тиканье в последние секунды, сигнал «время вышло», фанфары на пьедестале.
// Браузер разрешает звук только после нажатия на странице, поэтому unlock() вызывается из кнопок.

export type Track = "lobby" | "question";

const STORAGE = "live:sound";

const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

// ---- Лобби: фа мажор, 116 ударов в минуту. Аккорды F – Dm – B♭ – C, по такту на каждый.
const LOBBY_BPM = 116;
const LOBBY_BASS = [41, 38, 34, 36]; // корень аккорда в каждом такте
const LOBBY_CHORDS = [
  [65, 69, 72],
  [62, 65, 69],
  [58, 62, 65],
  [60, 64, 67],
];
// Мелодия: 4 такта по 16 шестнадцатых, null — пауза
const _ = null;
const LOBBY_LEAD: (number | null)[] = [
  72, _, 77, _, 76, _, 72, _, 69, _, 72, _, 74, _, _, _,
  74, _, 77, _, 81, _, 77, _, 76, _, 74, _, 72, _, _, _,
  70, _, 74, _, 77, _, 74, _, 72, _, 70, _, 69, _, 70, _,
  72, _, _, 76, _, _, 79, _, 77, _, 76, _, 74, _, 72, _,
];
// Вторая половина петли — мелодия чуть выше, чтобы музыка не надоедала
const LOBBY_LEAD_B: (number | null)[] = [
  77, _, 76, _, 77, _, 81, _, 79, _, 77, _, 76, _, _, _,
  74, _, 76, _, 77, _, 76, _, 74, _, 72, _, 69, _, _, _,
  70, _, 72, _, 74, _, 77, _, 76, _, 74, _, 72, _, 74, _,
  76, _, 79, _, 76, _, 72, _, 74, _, _, _, 72, _, _, _,
];
const LOBBY_BASS_STEPS: Record<number, number> = { 0: 0, 3: 0, 6: 12, 8: 0, 11: 0, 14: 12 };
const LOBBY_STABS = new Set([2, 7, 10, 14]);

// ---- Вопрос: ля минор, 132 удара. Am – Am – F – E: напряжение держится до конца такта.
const QUESTION_BPM = 132;
const QUESTION_BASS = [45, 45, 41, 40];
const QUESTION_ARP = [
  [69, 72, 76, 81],
  [69, 72, 76, 79],
  [65, 69, 72, 77],
  [64, 68, 71, 76],
];

export class LiveSound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private track: Track | null = null;
  private step = 0;
  private loop = 0;
  private nextTime = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  muted = false;

  constructor() {
    if (typeof window !== "undefined") this.muted = localStorage.getItem(STORAGE) === "off";
  }

  get ready() {
    return this.ctx?.state === "running";
  }

  // Вызывать из нажатия кнопки: браузер включает звук только так
  async unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.connect(ctx.destination);
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.6;
      master.connect(compressor);
      const music = ctx.createGain();
      music.gain.value = 0.55;
      music.connect(master);
      const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      Object.assign(this, { ctx, master, music, noise });
    }
    if (this.ctx!.state !== "running") await this.ctx!.resume().catch(() => {});
    if (this.track && !this.timer) this.startTimer();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    localStorage.setItem(STORAGE, muted ? "off" : "on");
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 0.6, this.ctx.currentTime, 0.05);
  }

  // Включить петлю (или выключить: null). Та же петля — ничего не делаем, она играет дальше.
  play(track: Track | null) {
    if (track === this.track) return;
    this.track = track;
    this.step = 0;
    this.loop = 0;
    if (!track) {
      this.stopTimer();
      return;
    }
    if (this.ctx) {
      this.nextTime = this.ctx.currentTime + 0.06;
      this.startTimer();
    }
  }

  dispose() {
    this.stopTimer();
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }

  // ---- Звуки
  tick(urgent: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.ready) return;
    const t = ctx.currentTime;
    this.tone(urgent ? 1568 : 1046, t, 0.07, "square", urgent ? 0.13 : 0.07, this.master!);
  }

  // Время вышло: короткий удар и два звонких тона вниз
  timeUp() {
    const ctx = this.ctx;
    if (!ctx || !this.ready) return;
    const t = ctx.currentTime + 0.02;
    this.kick(t, 0.9, this.master!);
    this.bell(freq(84), t, 0.5, this.master!);
    this.bell(freq(79), t + 0.14, 0.45, this.master!);
    this.bell(freq(72), t + 0.28, 0.6, this.master!);
  }

  // Новый игрок в лобби — тихий «пик»
  pop() {
    const ctx = this.ctx;
    if (!ctx || !this.ready) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, t);
    osc.frequency.exponentialRampToValueAtTime(1320, t + 0.08);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  // Пьедестал: барабанная дробь и фанфары (C – E – G – C, потом аккорд)
  fanfare() {
    const ctx = this.ctx;
    if (!ctx || !this.ready) return;
    const out = this.master!;
    const t = ctx.currentTime + 0.05;
    for (let i = 0; i < 16; i++) this.snare(t + i * 0.07, 0.12 + i * 0.015, out);
    const start = t + 16 * 0.07;
    const notes = [60, 64, 67, 72];
    notes.forEach((note, i) => this.brass(freq(note), start + i * 0.16, 0.15, 0.2, out));
    for (const note of [60, 64, 67, 72, 76]) this.brass(freq(note), start + 0.7, 1.4, 0.13, out);
    this.kick(start + 0.7, 1, out);
  }

  // ---- Петли
  private startTimer() {
    if (this.timer) return;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.track) return;
    // Вкладка долго спала — не играем пропущенное разом, начинаем с текущего момента
    if (this.nextTime < ctx.currentTime - 0.2) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + 0.12) {
      if (this.track === "lobby") this.lobbyStep(this.step, this.nextTime);
      else this.questionStep(this.step, this.nextTime);
      this.nextTime += 60 / (this.track === "lobby" ? LOBBY_BPM : QUESTION_BPM) / 4;
      this.step = (this.step + 1) % 64;
      if (this.step === 0) this.loop++;
    }
  }

  private lobbyStep(step: number, t: number) {
    const out = this.music!;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    if (s === 0 || s === 8) this.kick(t, 0.7, out);
    if (s === 4 || s === 12) this.snare(t, 0.28, out);
    if (s % 4 === 2) this.hat(t, 0.08, out);
    const bass = LOBBY_BASS_STEPS[s];
    if (bass !== undefined) this.bassNote(freq(LOBBY_BASS[bar] + bass), t, 0.2, out);
    if (LOBBY_STABS.has(s)) for (const note of LOBBY_CHORDS[bar]) this.pluck(freq(note), t, 0.16, 0.05, out);
    const lead = (this.loop % 2 === 0 ? LOBBY_LEAD : LOBBY_LEAD_B)[step];
    if (lead !== null) this.leadNote(freq(lead), t, 0.24, out);
  }

  private questionStep(step: number, t: number) {
    const out = this.music!;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    if (s % 4 === 0) this.kick(t, 0.8, out);
    if (s === 4 || s === 12) this.snare(t, 0.2, out);
    this.hat(t, s % 2 === 0 ? 0.06 : 0.03, out);
    if (s % 2 === 0) this.bassNote(freq(QUESTION_BASS[bar] + (s % 4 === 2 ? 12 : 0)), t, 0.13, out);
    const arp = QUESTION_ARP[bar];
    if (s % 2 === 0) this.pluck(freq(arp[(s / 2) % arp.length] + 12), t, 0.12, 0.045, out, 1200 + this.loop * 300);
  }

  // ---- Инструменты
  private tone(f: number, t: number, dur: number, type: OscillatorType, volume: number, out: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = f;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private kick(t: number, volume: number, out: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  private noiseHit(t: number, volume: number, dur: number, filter: BiquadFilterType, f: number, out: AudioNode) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter;
    biquad.frequency.value = f;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(biquad).connect(gain).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  private snare(t: number, volume: number, out: AudioNode) {
    this.noiseHit(t, volume, 0.13, "bandpass", 1900, out);
    this.tone(190, t, 0.08, "triangle", volume * 0.6, out);
  }

  private hat(t: number, volume: number, out: AudioNode) {
    this.noiseHit(t, volume, 0.04, "highpass", 7500, out);
  }

  private bassNote(f: number, t: number, dur: number, out: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = f;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(220, t + dur);
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter).connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private pluck(f: number, t: number, dur: number, volume: number, out: AudioNode, cutoff = 2200) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = f;
    filter.type = "lowpass";
    filter.frequency.value = Math.min(cutoff, 5000);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter).connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private leadNote(f: number, t: number, dur: number, out: AudioNode) {
    const ctx = this.ctx!;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    gain.connect(out);
    for (const [type, mult, level] of [
      ["triangle", 1, 1],
      ["sine", 2, 0.35],
    ] as const) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f * mult;
      g.gain.value = level;
      osc.connect(g).connect(gain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  private bell(f: number, t: number, dur: number, out: AudioNode) {
    const ctx = this.ctx!;
    for (const [mult, level] of [
      [1, 0.22],
      [2.76, 0.07],
      [5.4, 0.03],
    ]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f * mult;
      gain.gain.setValueAtTime(level, t);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  private brass(f: number, t: number, dur: number, volume: number, out: AudioNode) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = f;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(600, t);
    filter.frequency.linearRampToValueAtTime(2600, t + 0.06);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.03);
    gain.gain.setValueAtTime(volume, t + dur * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter).connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}
