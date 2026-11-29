export type SoundKind = "burp" | "squeak" | "boo" | "pop" | "chime";

let audioEnabled = false;
let ctx: AudioContext | null = null;

function audioContextConstructor(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  const extended = window as Window & { webkitAudioContext?: typeof AudioContext };
  return window.AudioContext ?? extended.webkitAudioContext ?? null;
}

export function unlockAudio(): void {
  audioEnabled = true;
  const Context = audioContextConstructor();
  if (!Context) return;
  if (!ctx) ctx = new Context();
  if (ctx.state !== "running") {
    void ctx.resume();
  }
}

export function muteAudio(): void {
  audioEnabled = false;
}

function tone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  slideTo?: number,
) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function noise(duration: number, gainValue: number) {
  if (!ctx) return;
  const count = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, count, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < count; index += 1) {
    data[index] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

export function playSound(kind: SoundKind): void {
  if (!audioEnabled || !ctx) return;
  if (kind === "burp") {
    noise(0.28, 0.05);
    tone(160, 0.34, "sawtooth", 0.06, 55);
    return;
  }
  if (kind === "squeak") {
    tone(880, 0.12, "square", 0.04, 1500);
    tone(1320, 0.08, "square", 0.03, 700);
    return;
  }
  if (kind === "boo") {
    tone(320, 0.28, "triangle", 0.06, 90);
    return;
  }
  if (kind === "pop") {
    tone(520, 0.1, "sine", 0.05, 760);
    return;
  }
  tone(660, 0.12, "sine", 0.04);
  tone(880, 0.16, "sine", 0.03);
}
