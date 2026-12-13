import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { TV_CHANNELS, getTvChannel, type TvChannelSlug } from '../lib/tvChannels';

export interface EpisodeScene {
  heading: string;
  caption: string;
  narration: string;
  statBadge?: string;
  durationSec: number;
  accentColor?: string;
}

export interface EpisodeItem {
  id: string;
  title: string;
  channel: TvChannelSlug;
  publishedDate: string;
  durationSeconds: number;
  formatStyle: string;
  hook: string;
  summary: string;
  relatedGameId?: string;
  relatedGameTitle?: string;
  coverImage: string;
  audioUrl?: string;
  sources: Array<{ label: string; url: string }>;
  scenes: EpisodeScene[];
}

interface TopicVote {
  id: number;
  channelSlug: string;
  topicTitle: string;
  votes: number;
}

interface Props {
  episodes: EpisodeItem[];
}

const LIKED_EPISODES_KEY = 'vibearcade_tv_likes_v1';
const VOTED_TOPICS_KEY = 'vibearcade_tv_topic_votes_v1';

function readBoolMap(key: string): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(key) || '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}

function writeBoolMap(key: string, value: Record<string, boolean>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export default function VibeTVPlayer({ episodes }: Props) {
  const [activeChannel, setActiveChannel] = useState<TvChannelSlug>(
    episodes[0]?.channel ?? 'anime-pulse'
  );
  const [activeEpisodeId, setActiveEpisodeId] = useState<string>(
    episodes[0]?.id ?? ''
  );
  const [sceneIdx, setSceneIdx] = useState<number>(0);
  const [sceneProgress, setSceneProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  const [metrics, setMetrics] = useState<
    Record<string, { views: number; likes: number }>
  >({});
  const [topics, setTopics] = useState<TopicVote[]>([]);
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [votedTopics, setVotedTopics] = useState<Record<string, boolean>>({});
  const [pitchInput, setPitchInput] = useState<string>('');
  const [pitchFeedback, setPitchFeedback] = useState<string>('');
  const [pitchBusy, setPitchBusy] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const countedViewsRef = useRef<Set<string>>(new Set());

  const activeEpisode = useMemo(
    () =>
      episodes.find((ep) => ep.id === activeEpisodeId) ??
      episodes.find((ep) => ep.channel === activeChannel) ??
      episodes[0],
    [episodes, activeEpisodeId, activeChannel]
  );

  const channelMeta = getTvChannel(activeEpisode?.channel ?? activeChannel);
  const activeScene = activeEpisode?.scenes[sceneIdx] ?? activeEpisode?.scenes[0];

  const channelTopics = useMemo(
    () =>
      topics
        .filter((t) => t.channelSlug === activeChannel)
        .sort((a, b) => b.votes - a.votes),
    [topics, activeChannel]
  );

  // Hydrate URL query (?ch=...&ep=...), localStorage maps, and live community metrics/topics
  useEffect(() => {
    setLikedMap(readBoolMap(LIKED_EPISODES_KEY));
    setVotedTopics(readBoolMap(VOTED_TOPICS_KEY));

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const qEp = params.get('ep');
      const qCh = params.get('ch') as TvChannelSlug | null;
      if (qEp) {
        const found = episodes.find((e) => e.id === qEp);
        if (found) {
          setActiveChannel(found.channel);
          setActiveEpisodeId(found.id);
        }
      } else if (qCh && TV_CHANNELS.some((c) => c.slug === qCh)) {
        setActiveChannel(qCh);
        const firstInCh = episodes.find((e) => e.channel === qCh);
        if (firstInCh) setActiveEpisodeId(firstInCh.id);
      }
    }

    fetch('/api/tv')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            metrics?: Record<string, { views: number; likes: number }>;
            topics?: TopicVote[];
          } | null
        ) => {
          if (!data) return;
          if (data.metrics) setMetrics(data.metrics);
          if (Array.isArray(data.topics)) setTopics(data.topics);
        }
      )
      .catch(() => {});
  }, [episodes]);

  // Clean up Web Audio on unmount
  useEffect(() => {
    return () => {
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  // Optional real studio MP3 track playback (when episode.audioUrl is provided)
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!activeEpisode?.audioUrl || !isPlaying || !musicEnabled) {
      el.pause();
      return;
    }
    el.playbackRate = playbackSpeed;
    el.play().catch(() => {});
  }, [activeEpisode?.audioUrl, isPlaying, musicEnabled, playbackSpeed]);

  // Warm Lo-Fi Ambient Pad & Gentle Scene Transition Chime (no robotic TTS!)
  useEffect(() => {
    if (typeof window === 'undefined' || !isPlaying || !musicEnabled || activeEpisode?.audioUrl) {
      return;
    }

    let ctx = audioCtxRef.current;
    if (!ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      ctx = new AudioCtor();
      audioCtxRef.current = ctx;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const playWarmChord = (freqs: number[], durationSec = 3.2) => {
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.connect(ctx.destination);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(0.042, now + 0.45);
      master.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);
      master.connect(filter);

      freqs.forEach((f, idx) => {
        const osc = ctx!.createOscillator();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime((idx - 1.5) * 4, now);
        osc.connect(master);
        osc.start(now);
        osc.stop(now + durationSec + 0.05);
      });
    };

    const chords = channelMeta.chords;
    let step = sceneIdx % chords.length;
    playWarmChord(chords[step], 3.4);

    const interval = window.setInterval(() => {
      step = (step + 1) % chords.length;
      playWarmChord(chords[step], 3.4);
    }, 3200);

    return () => window.clearInterval(interval);
  }, [isPlaying, musicEnabled, channelMeta, activeEpisode?.audioUrl, sceneIdx]);

  // Record view once per episode play
  useEffect(() => {
    if (!isPlaying || !activeEpisode) return;
    if (countedViewsRef.current.has(activeEpisode.id)) return;
    countedViewsRef.current.add(activeEpisode.id);

    fetch('/api/tv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'view', episodeId: activeEpisode.id }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { views?: number; likes?: number } | null) => {
        if (data && typeof data.views === 'number') {
          setMetrics((prev) => ({
            ...prev,
            [activeEpisode.id]: {
              views: data.views ?? 1,
              likes: data.likes ?? prev[activeEpisode.id]?.likes ?? 0,
            },
          }));
        }
      })
      .catch(() => {});
  }, [isPlaying, activeEpisode]);

  // Smooth scene timer
  useEffect(() => {
    if (!isPlaying || !activeEpisode || !activeScene) return;
    const durationMs = (activeScene.durationSec * 1000) / playbackSpeed;
    const startTs = performance.now() - sceneProgress * durationMs;

    let rafId = 0;
    const tick = (now: number) => {
      const pct = Math.min(1, (now - startTs) / durationMs);
      setSceneProgress(pct);
      if (pct >= 1) {
        if (sceneIdx + 1 < activeEpisode.scenes.length) {
          setSceneIdx((prev) => prev + 1);
          setSceneProgress(0);
        } else if (autoPlayNext) {
          const currentIndex = episodes.findIndex((e) => e.id === activeEpisode.id);
          const nextEp = episodes[(currentIndex + 1) % episodes.length];
          if (nextEp) {
            setActiveChannel(nextEp.channel);
            setActiveEpisodeId(nextEp.id);
            setSceneIdx(0);
            setSceneProgress(0);
          }
        } else {
          setIsPlaying(false);
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, sceneIdx, activeEpisode, activeScene, playbackSpeed, autoPlayNext, episodes]);

  // 60fps channel-themed HTML5 Canvas visual atmosphere
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const particles = Array.from({ length: 24 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.06,
      vy: 0.03 + Math.random() * 0.06,
      size: 2 + (i % 4) * 1.5,
      phase: Math.random() * Math.PI * 2,
    }));

    const accent = activeScene?.accentColor || channelMeta.accent;
    const theme = channelMeta.motionTheme;

    const draw = (ts: number) => {
      const w = canvas.clientWidth || 640;
      const h = canvas.clientHeight || 360;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.clearRect(0, 0, w, h);
      const t = ts / 1000;
      const speedMult = isPlaying ? 1 : 0.25;

      for (const p of particles) {
        p.x = (p.x + p.vx * 0.008 * speedMult + 1) % 1;
        p.y = (p.y + (theme === 'sakura' ? p.vy : -p.vy) * 0.007 * speedMult + 1) % 1;
        const px = p.x * w;
        const py = p.y * h;

        ctx.save();
        ctx.fillStyle = accent;
        ctx.globalAlpha = theme === 'sakura' ? 0.45 : 0.3;
        if (theme === 'sakura') {
          ctx.translate(px, py);
          ctx.rotate(t + p.phase);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.7, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Subtle equalizer bars in top-right when audio is playing
      const bars = 12;
      const barW = 3.5;
      const gap = 3;
      const startX = w - bars * (barW + gap) - 20;
      const baseY = 44;
      ctx.fillStyle = accent;
      for (let i = 0; i < bars; i++) {
        const amp =
          isPlaying && musicEnabled
            ? 5 + Math.abs(Math.sin(t * 4.5 + i * 0.75)) * 15
            : 3;
        ctx.globalAlpha = 0.7;
        ctx.fillRect(startX + i * (barW + gap), baseY - amp, barW, amp);
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [channelMeta.motionTheme, channelMeta.accent, activeScene?.accentColor, isPlaying, musicEnabled]);

  function selectChannel(slug: TvChannelSlug) {
    setActiveChannel(slug);
    const first = episodes.find((e) => e.channel === slug);
    if (first) {
      setActiveEpisodeId(first.id);
      setSceneIdx(0);
      setSceneProgress(0);
    }
  }

  function selectEpisode(ep: EpisodeItem, autoStart = true) {
    setActiveChannel(ep.channel);
    setActiveEpisodeId(ep.id);
    setSceneIdx(0);
    setSceneProgress(0);
    if (autoStart) setIsPlaying(true);
  }

  function stepScene(delta: number) {
    if (!activeEpisode) return;
    const next = Math.max(0, Math.min(activeEpisode.scenes.length - 1, sceneIdx + delta));
    setSceneIdx(next);
    setSceneProgress(0);
  }

  async function toggleFullscreen() {
    if (!stageRef.current) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await stageRef.current.requestFullscreen();
      }
    } catch {}
  }

  async function handleLikeEpisode() {
    if (!activeEpisode || likedMap[activeEpisode.id]) return;
    const nextMap = { ...likedMap, [activeEpisode.id]: true };
    setLikedMap(nextMap);
    writeBoolMap(LIKED_EPISODES_KEY, nextMap);

    setMetrics((prev) => ({
      ...prev,
      [activeEpisode.id]: {
        views: prev[activeEpisode.id]?.views ?? 0,
        likes: (prev[activeEpisode.id]?.likes ?? 0) + 1,
      },
    }));

    try {
      const res = await fetch('/api/tv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'like', episodeId: activeEpisode.id }),
      });
      if (res.ok) {
        const data = (await res.json()) as { views?: number; likes?: number };
        setMetrics((prev) => ({
          ...prev,
          [activeEpisode.id]: {
            views: data.views ?? prev[activeEpisode.id]?.views ?? 0,
            likes: data.likes ?? prev[activeEpisode.id]?.likes ?? 1,
          },
        }));
      }
    } catch {}
  }

  async function handleShareEpisode() {
    if (!activeEpisode || typeof window === 'undefined') return;
    const url = `${window.location.origin}/tv?ch=${activeEpisode.channel}&ep=${activeEpisode.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {}
  }

  async function handleVoteTopic(topicId: number) {
    const key = String(topicId);
    if (votedTopics[key]) return;
    const nextVoted = { ...votedTopics, [key]: true };
    setVotedTopics(nextVoted);
    writeBoolMap(VOTED_TOPICS_KEY, nextVoted);

    setTopics((prev) =>
      prev.map((t) => (t.id === topicId ? { ...t, votes: t.votes + 1 } : t))
    );

    try {
      const res = await fetch('/api/tv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'vote_topic', topicId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { topic?: TopicVote };
        if (data.topic) {
          setTopics((prev) =>
            prev.map((t) => (t.id === data.topic!.id ? data.topic! : t))
          );
        }
      }
    } catch {}
  }

  async function handlePitchTopic(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = pitchInput.trim();
    if (cleaned.length < 6 || pitchBusy) {
      setPitchFeedback('Please enter a topic idea of at least 6 characters.');
      return;
    }
    setPitchBusy(true);
    setPitchFeedback('');
    try {
      const res = await fetch('/api/tv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'pitch_topic',
          channelSlug: activeChannel,
          topicTitle: cleaned,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        topic?: TopicVote;
        error?: string;
      };
      if (!res.ok || !data.topic) {
        throw new Error(data.error || 'Could not submit topic');
      }
      setTopics((prev) => {
        const exists = prev.some((t) => t.id === data.topic!.id);
        return exists
          ? prev.map((t) => (t.id === data.topic!.id ? data.topic! : t))
          : [data.topic!, ...prev];
      });
      setPitchInput('');
      setPitchFeedback(`Added to ${channelMeta.name}!`);
    } catch (err) {
      setPitchFeedback(
        err instanceof Error ? err.message : 'Unable to submit idea right now.'
      );
    } finally {
      setPitchBusy(false);
    }
  }

  if (!activeEpisode || !activeScene) {
    return null;
  }

  const epMetric = metrics[activeEpisode.id] ?? { views: 0, likes: 0 };
  const isLiked = Boolean(likedMap[activeEpisode.id]);
  const accent = activeScene.accentColor || channelMeta.accent;

  return (
    <div className="space-y-8">
      {activeEpisode.audioUrl && (
        <audio ref={audioRef} src={activeEpisode.audioUrl} preload="metadata" />
      )}

      {/* Channel Switcher */}
      <div className="flex flex-wrap gap-2">
        {TV_CHANNELS.map((ch) => {
          const selected = ch.slug === activeChannel;
          return (
            <button
              key={ch.slug}
              type="button"
              onClick={() => selectChannel(ch.slug)}
              className={`group flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
                selected
                  ? 'border-emerald-400/70 bg-emerald-500/15 text-white shadow-lg shadow-emerald-950/30'
                  : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: ch.accent }}
              />
              <span className="font-mono text-[10px] text-slate-400">{ch.number}</span>
              <span>{ch.name}</span>
            </button>
          );
        })}
      </div>

      {/* Main Cinema Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Visual Story Stage & Controls */}
        <div className="lg:col-span-8">
          <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
            <div
              ref={stageRef}
              className="relative aspect-video w-full overflow-hidden bg-slate-950"
            >
              {/* Smooth Ken Burns Art Backdrop */}
              <img
                key={`${activeEpisode.id}-${sceneIdx}`}
                src={activeEpisode.coverImage || channelMeta.backdropImage}
                alt={activeEpisode.title}
                className={`absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-[8000ms] ease-linear ${
                  isPlaying ? 'scale-110' : 'scale-100'
                }`}
              />
              <div
                className={`absolute inset-0 bg-gradient-to-tr ${channelMeta.accentBg}`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/40" />

              {/* Subtle 60fps Visual Motion Overlay */}
              <canvas
                ref={canvasRef}
                className="pointer-events-none absolute inset-0 h-full w-full"
              />

              {/* Tap-to-Step Story Progress Bars */}
              <div className="absolute left-4 right-4 top-3 z-20 flex gap-1.5">
                {activeEpisode.scenes.map((sc, i) => {
                  const fillPct =
                    i < sceneIdx ? 100 : i === sceneIdx ? sceneProgress * 100 : 0;
                  return (
                    <button
                      key={`${activeEpisode.id}-seg-${i}`}
                      type="button"
                      onClick={() => {
                        setSceneIdx(i);
                        setSceneProgress(0);
                      }}
                      aria-label={`Jump to slide ${i + 1}: ${sc.heading}`}
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20"
                    >
                      <div
                        className="h-full rounded-full transition-[width] duration-75"
                        style={{
                          width: `${fillPct}%`,
                          backgroundColor: accent,
                        }}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Channel Bug */}
              <div className="absolute left-4 top-7 z-20 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-600/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                  <span className={`h-1.5 w-1.5 rounded-full bg-white ${isPlaying ? 'animate-pulse' : ''}`} />
                  {isPlaying ? 'PLAYING' : 'PAUSED'}
                </span>
                <span className="rounded-md bg-slate-950/85 px-2.5 py-0.5 text-[11px] font-bold text-slate-200 backdrop-blur">
                  {channelMeta.number} • {channelMeta.name}
                </span>
                <span className="hidden rounded-md bg-slate-950/75 px-2 py-0.5 text-[10px] font-semibold text-slate-300 backdrop-blur sm:inline">
                  {activeEpisode.formatStyle}
                </span>
              </div>

              {/* Story Beat Card */}
              <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end p-5 sm:p-8">
                {activeScene.statBadge && (
                  <div className="mb-2.5">
                    <span
                      className="inline-block rounded-md px-3 py-1 text-[11px] font-black uppercase tracking-wider text-slate-950 shadow-lg"
                      style={{ backgroundColor: accent }}
                    >
                      {activeScene.statBadge}
                    </span>
                  </div>
                )}

                <h2 className="max-w-2xl text-2xl font-black tracking-tight text-white drop-shadow sm:text-4xl">
                  {activeScene.heading}
                </h2>

                <p className="mt-2.5 max-w-2xl rounded-xl border border-white/10 bg-slate-950/85 px-4 py-3 text-sm font-medium leading-relaxed text-slate-100 backdrop-blur sm:text-base">
                  {activeScene.narration}
                </p>

                <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-400">
                  <span>
                    Part {sceneIdx + 1} of {activeEpisode.scenes.length}
                  </span>
                  <span>{channelMeta.dataSourceLabel}</span>
                </div>
              </div>

              {/* Clean Play Overlay when paused at start */}
              {!isPlaying && sceneIdx === 0 && sceneProgress === 0 && (
                <button
                  type="button"
                  onClick={() => setIsPlaying(true)}
                  aria-label={`Play ${activeEpisode.title}`}
                  className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/35 transition hover:bg-slate-950/20"
                >
                  <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-emerald-400 bg-emerald-500/90 text-3xl text-slate-950 shadow-2xl shadow-emerald-500/40 transition hover:scale-105">
                    ▶
                  </span>
                </button>
              )}
            </div>

            {/* Player Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 transition hover:bg-emerald-400"
                >
                  {isPlaying ? '⏸ Pause' : '▶ Watch'}
                </button>
                <button
                  type="button"
                  onClick={() => stepScene(-1)}
                  disabled={sceneIdx === 0}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-500/60 disabled:opacity-40"
                >
                  ⏮ Back
                </button>
                <button
                  type="button"
                  onClick={() => stepScene(1)}
                  disabled={sceneIdx >= activeEpisode.scenes.length - 1}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-emerald-500/60 disabled:opacity-40"
                >
                  Next ⏭
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMusicEnabled((v) => !v)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                    musicEnabled
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                      : 'border-slate-700 bg-slate-950 text-slate-400'
                  }`}
                >
                  {musicEnabled
                    ? activeEpisode.audioUrl
                      ? '🔊 Audio ON'
                      : '🎵 Lo-Fi Chill ON'
                    : '🔇 Muted'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPlaybackSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 1.5 : 1))
                  }
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs font-bold text-slate-200"
                >
                  {playbackSpeed}x
                </button>
                <button
                  type="button"
                  onClick={() => setAutoPlayNext((a) => !a)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                    autoPlayNext
                      ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300'
                      : 'border-slate-800 bg-slate-950 text-slate-500'
                  }`}
                >
                  Auto-Next {autoPlayNext ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-emerald-500/50"
                >
                  ⛶
                </button>
              </div>
            </div>

            {/* Episode Info, Likes, Sources & Related Game CTA */}
            <div className="border-t border-slate-800 bg-slate-950/70 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-xl">
                  <h3 className="text-xl font-extrabold text-white">
                    {activeEpisode.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-400">
                    {activeEpisode.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLikeEpisode}
                    disabled={isLiked}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition ${
                      isLiked
                        ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-rose-400 hover:text-rose-300'
                    }`}
                  >
                    {isLiked ? '♥ Liked' : '♡ Like'} ({epMetric.likes})
                  </button>
                  <span className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-400">
                    👁 {epMetric.views} views
                  </span>
                  <button
                    type="button"
                    onClick={handleShareEpisode}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-emerald-500/60 hover:text-emerald-300"
                  >
                    {copiedShare ? 'Link Copied!' : 'Share ↗'}
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold uppercase tracking-wider text-slate-500">
                    Read More:
                  </span>
                  {activeEpisode.sources.map((src) => (
                    <a
                      key={src.url}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-slate-300 transition hover:border-emerald-500/50 hover:text-emerald-300"
                    >
                      {src.label} ↗
                    </a>
                  ))}
                </div>

                {activeEpisode.relatedGameId && (
                  <a
                    href={`/games/${activeEpisode.relatedGameId}`}
                    className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400"
                  >
                    Play {activeEpisode.relatedGameTitle || activeEpisode.relatedGameId} ▶
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Channel Playlist + Community Topic Voting */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
                Up Next on VibeTV
              </h3>
              <span className="text-[11px] font-semibold text-emerald-400">
                {episodes.length} stories
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">{channelMeta.tagline}</p>

            <div className="mt-4 space-y-2.5">
              {episodes.map((ep) => {
                const ch = getTvChannel(ep.channel);
                const isCurrent = ep.id === activeEpisode.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => selectEpisode(ep, true)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                      isCurrent
                        ? 'border-emerald-500/70 bg-emerald-500/10'
                        : 'border-slate-800 bg-slate-950/80 hover:border-slate-600'
                    }`}
                  >
                    <img
                      src={ep.coverImage || ch.backdropImage}
                      alt={ep.title}
                      className="h-14 w-20 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider">
                        <span style={{ color: ch.accent }}>{ch.shortName}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-400">{ep.durationSeconds}s</span>
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-xs font-bold text-white">
                        {ep.title}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Community Topic Voting */}
          <div className="rounded-2xl border border-emerald-500/30 bg-slate-900 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                Community Poll
              </span>
              <span className="text-[11px] text-slate-500">Updated Live</span>
            </div>
            <h3 className="mt-2 text-base font-extrabold text-white">
              Vote on Tomorrow&apos;s {channelMeta.shortName} Story
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Upvote what you want to see next—or suggest your own story idea below.
            </p>

            <div className="mt-4 space-y-2">
              {channelTopics.length > 0 ? (
                channelTopics.slice(0, 5).map((topic) => {
                  const voted = Boolean(votedTopics[String(topic.id)]);
                  return (
                    <div
                      key={topic.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/90 px-3 py-2.5"
                    >
                      <span className="text-xs font-medium text-slate-200">
                        {topic.topicTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleVoteTopic(topic.id)}
                        disabled={voted}
                        className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                          voted
                            ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-500 hover:text-emerald-300'
                        }`}
                      >
                        ▲ {topic.votes}
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-slate-500">
                  Be the first to suggest a story for {channelMeta.name}!
                </p>
              )}
            </div>

            <form onSubmit={handlePitchTopic} className="mt-4 flex gap-2">
              <input
                type="text"
                value={pitchInput}
                onChange={(e) => setPitchInput(e.target.value)}
                placeholder={`Suggest a ${channelMeta.shortName} topic...`}
                maxLength={110}
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={pitchBusy}
                className="shrink-0 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                Suggest
              </button>
            </form>
            {pitchFeedback && (
              <p className="mt-2 text-xs font-semibold text-emerald-300">
                {pitchFeedback}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
