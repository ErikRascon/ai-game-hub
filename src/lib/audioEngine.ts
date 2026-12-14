import { Howl, Howler } from 'howler';

export type SfxId =
  | 'ui_click'
  | 'ui_equip'
  | 'ui_tab'
  | 'loot_charge'
  | 'loot_open'
  | 'shot'
  | 'hit'
  | 'build'
  | 'rescue'
  | 'boss_alert';

export interface AudioPrefs {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  masterVolume: number; // 0..1
}

const AUDIO_PREFS_KEY = 'vibearcade_audio_v1';
export const AUDIO_EVENT = 'vibearcade:audio-updated';

const DEFAULT_PREFS: AudioPrefs = {
  sfxEnabled: true,
  musicEnabled: true,
  masterVolume: 0.72,
};

// Optional pre-registered Howler tracks (populated in Phases 2–4 when .ogg/.mp3 packs land)
const howlRegistry = new Map<string, Howl>();
let webAudioCtx: AudioContext | null = null;

export function readAudioPrefs(): AudioPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      masterVolume:
        typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)
          ? Math.max(0, Math.min(1, parsed.masterVolume))
          : DEFAULT_PREFS.masterVolume,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveAudioPrefs(next: AudioPrefs): AudioPrefs {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(next));
      Howler.volume(next.masterVolume);
      Howler.mute(!next.sfxEnabled && !next.musicEnabled);
      window.dispatchEvent(new CustomEvent(AUDIO_EVENT, { detail: next }));
    } catch {}
  }
  return next;
}

export function toggleSfxEnabled(): AudioPrefs {
  const cur = readAudioPrefs();
  const next = { ...cur, sfxEnabled: !cur.sfxEnabled };
  return saveAudioPrefs(next);
}

export function toggleMusicEnabled(): AudioPrefs {
  const cur = readAudioPrefs();
  const next = { ...cur, musicEnabled: !cur.musicEnabled };
  return saveAudioPrefs(next);
}

/** Register real sampled Howler audio sprites/files for any SfxId or ambient bed */
export function registerAudioTrack(
  key: string,
  src: string[],
  options?: { loop?: boolean; volume?: number }
): Howl | null {
  if (typeof window === 'undefined') return null;
  const existing = howlRegistry.get(key);
  if (existing) return existing;
  const howl = new Howl({
    src,
    loop: options?.loop ?? false,
    volume: options?.volume ?? 0.65,
    preload: true,
  });
  howlRegistry.set(key, howl);
  return howl;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!webAudioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      webAudioCtx = new Ctor();
    }
    if (webAudioCtx.state === 'suspended') {
      void webAudioCtx.resume();
    }
    return webAudioCtx;
  } catch {
    return null;
  }
}

function playSynthTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0
) {
  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

/**
 * Play a crisp SFX using registered Howler audio if available, falling back
 * smoothly to layered Web Audio synthesis with subtle pitch randomization (0.93–1.07)
 * so repeated triggers never sound robotic.
 */
export function playSfx(id: SfxId, volumeScale = 1): void {
  if (typeof window === 'undefined') return;
  const prefs = readAudioPrefs();
  if (!prefs.sfxEnabled || prefs.masterVolume <= 0.01) return;

  const pitchJitter = 0.93 + Math.random() * 0.14;
  const sampled = howlRegistry.get(id);
  if (sampled) {
    const soundId = sampled.play();
    sampled.rate(pitchJitter, soundId);
    sampled.volume(Math.min(1, prefs.masterVolume * volumeScale), soundId);
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;
  const vol = Math.min(0.28, 0.16 * prefs.masterVolume * volumeScale);

  switch (id) {
    case 'ui_click':
      playSynthTone(ctx, 540 * pitchJitter, 760 * pitchJitter, 0.065, 'triangle', vol * 0.65);
      break;
    case 'ui_tab':
      playSynthTone(ctx, 380 * pitchJitter, 580 * pitchJitter, 0.08, 'sine', vol * 0.6);
      break;
    case 'ui_equip':
      playSynthTone(ctx, 440 * pitchJitter, 660 * pitchJitter, 0.09, 'triangle', vol * 0.8);
      playSynthTone(ctx, 660 * pitchJitter, 990 * pitchJitter, 0.13, 'sine', vol * 0.7, 0.055);
      break;
    case 'loot_charge':
      playSynthTone(ctx, 220 * pitchJitter, 620 * pitchJitter, 0.22, 'sawtooth', vol * 0.55);
      break;
    case 'loot_open':
      playSynthTone(ctx, 180, 72, 0.24, 'sawtooth', vol);
      playSynthTone(ctx, 523.25, 1046.5, 0.28, 'triangle', vol * 0.9, 0.06);
      playSynthTone(ctx, 783.99, 1318.5, 0.34, 'sine', vol * 0.85, 0.14);
      break;
    case 'shot':
      playSynthTone(ctx, 620 * pitchJitter, 160 * pitchJitter, 0.085, 'sawtooth', vol * 0.7);
      break;
    case 'hit':
      playSynthTone(ctx, 240 * pitchJitter, 95 * pitchJitter, 0.07, 'square', vol * 0.65);
      break;
    case 'build':
      playSynthTone(ctx, 320 * pitchJitter, 520 * pitchJitter, 0.1, 'triangle', vol * 0.8);
      playSynthTone(ctx, 520 * pitchJitter, 780 * pitchJitter, 0.11, 'triangle', vol * 0.7, 0.07);
      break;
    case 'rescue':
      playSynthTone(ctx, 523.25, 659.25, 0.11, 'triangle', vol * 0.85);
      playSynthTone(ctx, 659.25, 1046.5, 0.18, 'sine', vol * 0.85, 0.09);
      break;
    case 'boss_alert':
      playSynthTone(ctx, 140, 110, 0.28, 'sawtooth', vol);
      playSynthTone(ctx, 110, 72, 0.36, 'sawtooth', vol, 0.22);
      break;
  }
}
