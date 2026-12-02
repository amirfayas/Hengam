export type SoundEffectType = 'nav' | 'add' | 'notify' | 'update' | 'toggle';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine'
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, gainPeak), now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playMinimalSound(
  type: SoundEffectType,
  enabled: boolean,
  volume = 0.45,
  focusMode = false
): void {
  if (!enabled) return;
  if (focusMode && type === 'notify') return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const v = Math.min(1, Math.max(0, volume));
  const base = 0.08 * v;

  switch (type) {
    case 'nav':
      playTone(ctx, 520, 0, 0.06, base * 0.65, 'sine');
      break;
    case 'toggle':
      playTone(ctx, 640, 0, 0.045, base * 0.55, 'triangle');
      break;
    case 'add':
      playTone(ctx, 523.25, 0, 0.11, base * 0.8, 'sine');
      playTone(ctx, 659.25, 0.055, 0.14, base * 0.75, 'sine');
      break;
    case 'notify':
      playTone(ctx, 587.33, 0, 0.16, base * 0.85, 'sine');
      playTone(ctx, 880, 0.09, 0.22, base * 0.7, 'sine');
      break;
    case 'update':
      playTone(ctx, 440, 0, 0.14, base * 0.7, 'sine');
      playTone(ctx, 554.37, 0.07, 0.14, base * 0.7, 'sine');
      playTone(ctx, 659.25, 0.14, 0.24, base * 0.8, 'sine');
      break;
  }
}
