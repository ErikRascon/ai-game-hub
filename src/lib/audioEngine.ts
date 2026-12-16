import { Howl, Howler } from 'howler';

export type SfxId =
  | 'ui_click'
  | 'ui_equip'
  | 'ui_tab'
  | 'loot_charge'
  | 'loot_open'
  | 'chirp'
  | 'campfire'
  | 'portal'
  | 'shot'
  | 'turret_fire'
  | 'hit'
  | 'barricade_hit'
  | 'build'
  | 'rescue'
  | 'night_siren'
  | 'boss_alert'
  | 'boss_roar'
  | 'dawn_fanfare'
  | 'select_ring'
  | 'daily_claim'
  | 'dash'
  | 'explosion'
  | 'grenade'
  | 'bounce'
  | 'pod_crack'
  | 'forge_crate'
  | 'crypt_slash'
  | 'boon_pick'
  | 'kick_shot'
  | 'goal_horn'
  | 'whistle';

export type AmbientSceneId = 'park' | 'starship' | 'outpost' | 'vault' | 'crypt' | 'arena';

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

const howlRegistry = new Map<string, Howl>();
let webAudioCtx: AudioContext | null = null;

// Layered Howler.js ambient state
let activeAmbientScene: AmbientSceneId | null = null;
let desiredAmbientScene: AmbientSceneId | null = null;
let weatherBedActive = false;
let gestureArmed = false;
let ambientBlobUrls: string[] = [];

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
      syncAmbientPlayback(next);
      window.dispatchEvent(new CustomEvent(AUDIO_EVENT, { detail: next }));
    } catch {}
  }
  return next;
}

export function toggleSfxEnabled(): AudioPrefs {
  const cur = readAudioPrefs();
  return saveAudioPrefs({ ...cur, sfxEnabled: !cur.sfxEnabled });
}

export function toggleMusicEnabled(): AudioPrefs {
  const cur = readAudioPrefs();
  const next = saveAudioPrefs({ ...cur, musicEnabled: !cur.musicEnabled });
  if (next.musicEnabled && desiredAmbientScene) {
    startAmbientScene(desiredAmbientScene);
  }
  return next;
}

export function registerAudioTrack(
  key: string,
  src: string[],
  options?: { loop?: boolean; volume?: number; format?: string[] }
): Howl | null {
  if (typeof window === 'undefined') return null;
  const existing = howlRegistry.get(key);
  if (existing) return existing;
  const howl = new Howl({
    src,
    format: options?.format,
    loop: options?.loop ?? false,
    volume: options?.volume ?? 0.65,
    preload: true,
  });
  howlRegistry.set(key, howl);
  return howl;
}

// =========================================================================
// PROCEDURAL LOOP-SEAMLESS WAV SYNTHESIS -> HOWLER.JS AMBIENT & WEATHER BEDS
// Zero external URLs, 100% CSP blob: safe, silky crossfading via Howl.fade()
// =========================================================================
function encodeMonoWavBlobUrl(samples: Float32Array, sampleRate: number): string {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  const url = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
  ambientBlobUrls.push(url);
  return url;
}

function buildAmbientHowl(kind: 'park' | 'starship' | 'outpost' | 'vault' | 'crypt' | 'arena' | 'weather'): Howl | null {
  if (typeof window === 'undefined' || typeof URL === 'undefined') return null;
  const key = `ambient_${kind}`;
  const existing = howlRegistry.get(key);
  if (existing) return existing;

  const sr = 16000;
  const dur = 4.0; // Exact integer-cycle seamless loop
  const n = Math.floor(sr * dur);
  const buf = new Float32Array(n);

  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const phase = (i / n) * Math.PI * 2;
    const swell = 0.72 + 0.28 * Math.sin(phase);

    if (kind === 'park') {
      // Warm twilight sci-fi sanctuary pad (D2 + A2 + F#3 + soft breeze)
      const f1 = Math.sin(2 * Math.PI * 73.5 * t) * 0.24;
      const f2 = Math.sin(2 * Math.PI * 110.25 * t + 0.6) * 0.16;
      const f3 = Math.sin(2 * Math.PI * 184.0 * t + 1.2) * 0.08 * (0.6 + 0.4 * Math.sin(phase * 2));
      const f4 = Math.sin(2 * Math.PI * 294.0 * t) * 0.04 * (0.5 + 0.5 * Math.cos(phase));
      const noise = (Math.random() * 2 - 1) * 0.025;
      lp = lp * 0.94 + noise * 0.06;
      buf[i] = (f1 + f2 + f3 + f4) * swell + lp;
    } else if (kind === 'starship') {
      // Deep Starship Odyssey bridge reactor hum + subtle orbital telemetry pulse
      const sub = Math.sin(2 * Math.PI * 55.0 * t) * 0.28;
      const hum = Math.sin(2 * Math.PI * 110.0 * t + 0.3) * 0.14;
      const fifth = Math.sin(2 * Math.PI * 165.0 * t) * 0.07 * (0.5 + 0.5 * Math.sin(phase * 2));
      const shimmer = Math.sin(2 * Math.PI * 330.0 * t) * 0.03 * Math.max(0, Math.sin(phase * 3));
      const air = (Math.random() * 2 - 1) * 0.032;
      lp = lp * 0.96 + air * 0.04;
      buf[i] = (sub + hum + fifth + shimmer) * (0.82 + 0.18 * Math.cos(phase)) + lp;
    } else if (kind === 'outpost') {
      // Tense dark sci-fi outpost perimeter wind + deep radar sub-pulse
      const sub = Math.sin(2 * Math.PI * 48.0 * t) * 0.25 * (0.65 + 0.35 * Math.sin(phase * 2));
      const drone = Math.sin(2 * Math.PI * 96.0 * t + 0.5) * 0.1;
      const wind = (Math.random() * 2 - 1) * 0.08;
      lp = lp * 0.92 + wind * 0.08;
      buf[i] = (sub + drone) * swell + lp * (0.75 + 0.25 * Math.cos(phase));
    } else if (kind === 'vault') {
      // Crystalline 3D Holographic Vault harmonic shimmer pad
      const sub = Math.sin(2 * Math.PI * 65.41 * t) * 0.22;
      const fifth = Math.sin(2 * Math.PI * 196.0 * t + 0.4) * 0.11 * (0.7 + 0.3 * Math.sin(phase));
      const bell = Math.sin(2 * Math.PI * 392.0 * t) * 0.045 * (0.5 + 0.5 * Math.cos(phase * 2));
      const glass = Math.sin(2 * Math.PI * 523.25 * t) * 0.025 * Math.max(0, Math.sin(phase * 3));
      const air = (Math.random() * 2 - 1) * 0.02;
      lp = lp * 0.96 + air * 0.04;
      buf[i] = (sub + fifth + bell + glass) * swell + lp;
    } else if (kind === 'crypt') {
      // Deep Reactor Crypt arcane bass pulse + metallic echo shimmer
      const sub = Math.sin(2 * Math.PI * 44.0 * t) * 0.28;
      const minor = Math.sin(2 * Math.PI * 130.81 * t + 0.5) * 0.11 * (0.6 + 0.4 * Math.sin(phase * 2));
      const spark = Math.sin(2 * Math.PI * 311.13 * t) * 0.04 * Math.max(0, Math.cos(phase * 3));
      const air = (Math.random() * 2 - 1) * 0.04;
      lp = lp * 0.93 + air * 0.07;
      buf[i] = (sub + minor + spark) * swell + lp;
    } else if (kind === 'arena') {
      // High-energy Cyber-Stadium synth bassline hum + crowd wash
      const beat = 0.72 + 0.28 * Math.sin(phase * 4);
      const sub = Math.sin(2 * Math.PI * 82.41 * t) * 0.22 * beat;
      const chord = Math.sin(2 * Math.PI * 246.94 * t) * 0.09 + Math.sin(2 * Math.PI * 329.63 * t) * 0.06;
      const crowd = (Math.random() * 2 - 1) * 0.045;
      lp = lp * 0.9 + crowd * 0.1;
      buf[i] = (sub + chord * beat) * 0.85 + lp;
    } else {
      // Soft filtered rain / wind noise bed
      const white = Math.random() * 2 - 1;
      lp = lp * 0.86 + white * 0.14;
      buf[i] = lp * 0.36 * (0.85 + 0.15 * Math.sin(phase * 2));
    }
  }

  // Crossfade first/last 60ms so loop point is 100% click-free
  const fadeSamples = Math.floor(sr * 0.06);
  for (let i = 0; i < fadeSamples; i++) {
    const k = i / fadeSamples;
    buf[i] = buf[i] * k + buf[n - fadeSamples + i] * (1 - k);
  }

  const url = encodeMonoWavBlobUrl(buf, sr);
  return registerAudioTrack(key, [url], { loop: true, volume: 0, format: ['wav'] });
}

function syncAmbientPlayback(prefs: AudioPrefs) {
  const park = howlRegistry.get('ambient_park');
  const ship = howlRegistry.get('ambient_starship');
  const outpost = howlRegistry.get('ambient_outpost');
  const vault = howlRegistry.get('ambient_vault');
  const crypt = howlRegistry.get('ambient_crypt');
  const arena = howlRegistry.get('ambient_arena');
  const weather = howlRegistry.get('ambient_weather');
  const baseVol = Math.min(0.32, 0.22 * prefs.masterVolume);

  if (!prefs.musicEnabled || !desiredAmbientScene) {
    park?.fade(park.volume(), 0, 450);
    ship?.fade(ship.volume(), 0, 450);
    outpost?.fade(outpost.volume(), 0, 450);
    vault?.fade(vault.volume(), 0, 450);
    crypt?.fade(crypt.volume(), 0, 450);
    arena?.fade(arena.volume(), 0, 450);
    weather?.fade(weather.volume(), 0, 450);
    return;
  }

  const scenes: Array<[AmbientSceneId, Howl | undefined]> = [
    ['park', park],
    ['starship', ship],
    ['outpost', outpost],
    ['vault', vault],
    ['crypt', crypt],
    ['arena', arena],
  ];
  for (const [id, h] of scenes) {
    if (!h) continue;
    if (desiredAmbientScene === id) {
      if (!h.playing()) h.play();
      h.fade(h.volume(), baseVol, 750);
    } else {
      h.fade(h.volume(), 0, 750);
    }
  }

  if (weather) {
    const targetW =
      weatherBedActive && (desiredAmbientScene === 'park' || desiredAmbientScene === 'starship')
        ? baseVol * 0.72
        : 0;
    if (targetW > 0 && !weather.playing()) weather.play();
    weather.fade(weather.volume(), targetW, 750);
  }
}

export function startAmbientScene(scene: AmbientSceneId): void {
  if (typeof window === 'undefined') return;
  desiredAmbientScene = scene;
  const prefs = readAudioPrefs();
  if (!prefs.musicEnabled) return;

  const activate = () => {
    const p = readAudioPrefs();
    if (!p.musicEnabled || !desiredAmbientScene) return;
    buildAmbientHowl(desiredAmbientScene);
    buildAmbientHowl('weather');
    activeAmbientScene = desiredAmbientScene;
    syncAmbientPlayback(p);
  };

  if (gestureArmed) {
    if (activeAmbientScene !== scene || !howlRegistry.get(`ambient_${scene}`)?.playing()) {
      activate();
    }
    return;
  }

  const onFirstGesture = () => {
    gestureArmed = true;
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
    activate();
  };
  window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
  window.addEventListener('keydown', onFirstGesture, { once: true, passive: true });
}

export function setAmbientWeather(active: boolean): void {
  weatherBedActive = active;
  if (!gestureArmed || typeof window === 'undefined') return;
  const prefs = readAudioPrefs();
  if (active) buildAmbientHowl('weather');
  syncAmbientPlayback(prefs);
}

export function stopAmbientAudio(): void {
  desiredAmbientScene = null;
  activeAmbientScene = null;
  weatherBedActive = false;
  for (const key of ['ambient_park', 'ambient_starship', 'ambient_outpost', 'ambient_vault', 'ambient_crypt', 'ambient_arena', 'ambient_weather']) {
    const h = howlRegistry.get(key);
    if (h) {
      h.fade(h.volume(), 0, 350);
      window.setTimeout(() => {
        if (!desiredAmbientScene) h.pause();
      }, 380);
    }
  }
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

const CHIRP_SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

/**
 * Play crisp SFX via registered Howler audio if available, falling back smoothly
 * to layered Web Audio synthesis with subtle pitch randomization (0.93–1.07).
 */
export function playSfx(id: SfxId, volumeScale = 1): void {
  if (typeof window === 'undefined') return;
  gestureArmed = true;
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
  const vol = Math.min(0.28, 0.15 * prefs.masterVolume * volumeScale);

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
    case 'chirp': {
      const f = CHIRP_SCALE[Math.floor(Math.random() * CHIRP_SCALE.length)] * pitchJitter;
      playSynthTone(ctx, f, f * 1.24, 0.11, 'sine', vol * 0.45);
      break;
    }
    case 'campfire':
      playSynthTone(ctx, 190 * pitchJitter, 340 * pitchJitter, 0.14, 'triangle', vol * 0.7);
      playSynthTone(ctx, 360 * pitchJitter, 640 * pitchJitter, 0.16, 'sine', vol * 0.55, 0.05);
      break;
    case 'portal':
      playSynthTone(ctx, 240, 680, 0.24, 'triangle', vol * 0.85);
      playSynthTone(ctx, 480, 960, 0.26, 'sine', vol * 0.65, 0.06);
      break;
    case 'loot_charge':
      playSynthTone(ctx, 220 * pitchJitter, 620 * pitchJitter, 0.2, 'sawtooth', vol * 0.45);
      break;
    case 'loot_open':
      playSynthTone(ctx, 170, 68, 0.24, 'sawtooth', vol);
      playSynthTone(ctx, 523.25, 1046.5, 0.26, 'triangle', vol * 0.85, 0.055);
      playSynthTone(ctx, 783.99, 1318.5, 0.34, 'sine', vol * 0.82, 0.13);
      break;
    case 'shot':
      playSynthTone(ctx, 560 * pitchJitter, 180 * pitchJitter, 0.08, 'sawtooth', vol * 0.6);
      break;
    case 'turret_fire':
      playSynthTone(ctx, 780 * pitchJitter, 310 * pitchJitter, 0.065, 'triangle', vol * 0.48);
      break;
    case 'hit':
      playSynthTone(ctx, 240 * pitchJitter, 95 * pitchJitter, 0.07, 'square', vol * 0.55);
      break;
    case 'barricade_hit':
      playSynthTone(ctx, 165 * pitchJitter, 72 * pitchJitter, 0.11, 'square', vol * 0.62);
      break;
    case 'build':
      playSynthTone(ctx, 320 * pitchJitter, 520 * pitchJitter, 0.1, 'triangle', vol * 0.8);
      playSynthTone(ctx, 520 * pitchJitter, 780 * pitchJitter, 0.11, 'triangle', vol * 0.7, 0.07);
      break;
    case 'rescue':
      playSynthTone(ctx, 523.25, 659.25, 0.11, 'triangle', vol * 0.85);
      playSynthTone(ctx, 659.25, 1046.5, 0.18, 'sine', vol * 0.85, 0.09);
      break;
    case 'night_siren':
      playSynthTone(ctx, 260, 420, 0.28, 'sawtooth', vol * 0.65);
      playSynthTone(ctx, 420, 190, 0.36, 'sawtooth', vol * 0.6, 0.26);
      break;
    case 'boss_alert':
    case 'boss_roar':
      playSynthTone(ctx, 140, 88, 0.32, 'sawtooth', vol * 0.95);
      playSynthTone(ctx, 105, 58, 0.44, 'sawtooth', vol * 0.95, 0.18);
      break;
    case 'dawn_fanfare':
      playSynthTone(ctx, 523.25, 659.25, 0.16, 'triangle', vol * 0.78);
      playSynthTone(ctx, 659.25, 783.99, 0.18, 'triangle', vol * 0.78, 0.11);
      playSynthTone(ctx, 783.99, 1046.5, 0.32, 'sine', vol * 0.82, 0.22);
      break;
    case 'select_ring':
      playSynthTone(ctx, 620 * pitchJitter, 940 * pitchJitter, 0.095, 'sine', vol * 0.52);
      break;
    case 'daily_claim':
      playSynthTone(ctx, 523.25, 783.99, 0.14, 'triangle', vol * 0.85);
      playSynthTone(ctx, 659.25, 1046.5, 0.18, 'triangle', vol * 0.85, 0.09);
      playSynthTone(ctx, 1046.5, 1318.5, 0.28, 'sine', vol * 0.82, 0.18);
      break;
    case 'dash':
      playSynthTone(ctx, 260 * pitchJitter, 860 * pitchJitter, 0.12, 'triangle', vol * 0.75);
      playSynthTone(ctx, 740 * pitchJitter, 310 * pitchJitter, 0.1, 'sine', vol * 0.5, 0.05);
      break;
    case 'grenade':
      playSynthTone(ctx, 420 * pitchJitter, 180 * pitchJitter, 0.14, 'triangle', vol * 0.72);
      break;
    case 'explosion':
      playSynthTone(ctx, 165 * pitchJitter, 42, 0.34, 'sawtooth', vol * 1.15);
      playSynthTone(ctx, 110 * pitchJitter, 38, 0.42, 'square', vol * 0.85, 0.04);
      break;
    case 'bounce':
      playSynthTone(ctx, 220 * pitchJitter, 780 * pitchJitter, 0.16, 'sine', vol * 0.72);
      break;
    case 'pod_crack':
      playSynthTone(ctx, 195, 92, 0.18, 'sawtooth', vol * 0.85);
      playSynthTone(ctx, 587.33, 1174.66, 0.22, 'triangle', vol * 0.8, 0.06);
      break;
    case 'forge_crate':
      playSynthTone(ctx, 310, 620, 0.16, 'triangle', vol * 0.85);
      playSynthTone(ctx, 620, 1240, 0.24, 'sine', vol * 0.82, 0.1);
      break;
    case 'crypt_slash':
      playSynthTone(ctx, 420 * pitchJitter, 980 * pitchJitter, 0.09, 'sawtooth', vol * 0.65);
      playSynthTone(ctx, 680 * pitchJitter, 240 * pitchJitter, 0.08, 'triangle', vol * 0.45, 0.03);
      break;
    case 'boon_pick':
      playSynthTone(ctx, 523.25, 783.99, 0.13, 'triangle', vol * 0.8);
      playSynthTone(ctx, 783.99, 1174.66, 0.22, 'sine', vol * 0.85, 0.08);
      break;
    case 'kick_shot':
      playSynthTone(ctx, 210 * pitchJitter, 78 * pitchJitter, 0.11, 'triangle', vol * 0.92);
      playSynthTone(ctx, 520 * pitchJitter, 280 * pitchJitter, 0.07, 'sine', vol * 0.55, 0.015);
      break;
    case 'goal_horn':
      playSynthTone(ctx, 261.63, 392.0, 0.22, 'sawtooth', vol * 0.85);
      playSynthTone(ctx, 392.0, 523.25, 0.34, 'triangle', vol * 0.9, 0.1);
      playSynthTone(ctx, 523.25, 1046.5, 0.36, 'sine', vol * 0.75, 0.22);
      break;
    case 'whistle':
      playSynthTone(ctx, 1850 * pitchJitter, 2100 * pitchJitter, 0.14, 'sine', vol * 0.55);
      playSynthTone(ctx, 2100 * pitchJitter, 1780 * pitchJitter, 0.16, 'sine', vol * 0.5, 0.12);
      break;
  }
}
