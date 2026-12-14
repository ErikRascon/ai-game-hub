import { useEffect, useState, type FormEvent } from 'react';
import { Check, Cloud, Copy, Crown, Download, RefreshCw } from 'lucide-react';
import { readWallet, saveWallet, WALLET_EVENT } from '../lib/vibeTokens';

const SYNC_CODE_KEY = 'vibearcade_cloud_sync_code_v1';
const STREAK_KEY = 'vibearcade_gridpulse_streak_v1';

interface Props {
  vibeClubUrl?: string;
}

export default function CloudSyncPanel({ vibeClubUrl = '/sponsor' }: Props) {
  const [syncCode, setSyncCode] = useState('');
  const [restoreInput, setRestoreInput] = useState('');
  const [isSupporter, setIsSupporter] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    try {
      const existing = localStorage.getItem(SYNC_CODE_KEY) || '';
      if (existing) setSyncCode(existing);
    } catch {}
  }, []);

  async function pushToCloud(existingCode?: string) {
    setBusy(true);
    setStatus(null);
    try {
      const wallet = readWallet();
      const dailyStreak = Number(localStorage.getItem(STREAK_KEY) || 0);
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          syncCode: existingCode || syncCode || '',
          tokens: wallet.tokens,
          unlocked: wallet.unlocked,
          equippedSpriteId: wallet.equippedSpriteId || '',
          dailyStreak,
          lastDailyClaim: wallet.lastDailyClaim || '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.syncCode) {
        setStatus({ ok: false, text: data.error || 'Cloud sync failed.' });
        return;
      }
      setSyncCode(data.syncCode);
      setIsSupporter(Boolean(data.isSupporter));
      try {
        localStorage.setItem(SYNC_CODE_KEY, data.syncCode);
      } catch {}
      setStatus({
        ok: true,
        text: existingCode || syncCode
          ? 'Progress synced to Cloudflare Cloud Save.'
          : `Cloud Save enabled! Save your code: ${data.syncCode}`,
      });
    } catch {
      setStatus({ ok: false, text: 'Network error contacting Cloud Save.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleRestore(event: FormEvent) {
    event.preventDefault();
    const clean = restoreInput.trim().toUpperCase();
    if (!clean || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/profile?code=${encodeURIComponent(clean)}`, {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.profile) {
        setStatus({ ok: false, text: data.error || 'Sync code not found.' });
        return;
      }
      const p = data.profile;
      const current = readWallet();
      saveWallet({
        ...current,
        tokens: p.tokens,
        unlocked: p.unlocked || {},
        equippedSpriteId: p.equippedSpriteId || null,
        lastDailyClaim: p.lastDailyClaim || null,
      });
      try {
        localStorage.setItem(SYNC_CODE_KEY, p.syncCode);
        localStorage.setItem(STREAK_KEY, String(p.dailyStreak || 0));
      } catch {}
      setSyncCode(p.syncCode);
      setIsSupporter(Boolean(p.isSupporter));
      setRestoreInput('');
      window.dispatchEvent(new Event(WALLET_EVENT));
      setStatus({ ok: true, text: `Restored ${p.syncCode} (${p.tokens} Vibe Tokens & sprites).` });
    } catch {
      setStatus({ ok: false, text: 'Could not reach Cloud Save.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy() {
    if (!syncCode) return;
    try {
      await navigator.clipboard.writeText(syncCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <section className="mt-6 grid gap-5 lg:grid-cols-12">
      {/* Free Cross-Device Cloud Save */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#0e1422]/90 p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-white">
              Cloud Save Sync
            </h2>
            <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              Free &middot; Zero Login
            </span>
          </div>
          {isSupporter && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
              <Crown className="h-3 w-3 text-amber-300" aria-hidden="true" />
              <span>Vibe Club Gold</span>
            </span>
          )}
        </div>

        <p className="mt-1.5 text-xs text-slate-400">
          Sync your Vibe Tokens, unlocked sprites, and streaks across phone and desktop with a private 8-character Arcade Code.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {syncCode ? (
            <>
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-[#080c14] px-3 py-2 font-mono text-sm font-bold tracking-wider text-emerald-300">
                <span>{syncCode}</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-slate-400 transition hover:text-white"
                  title="Copy Sync Code"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => pushToCloud(syncCode)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Sync Now</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => pushToCloud('')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? 'Creating Code...' : 'Create Free Sync Code'}</span>
            </button>
          )}
        </div>

        <form onSubmit={handleRestore} className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
          <input
            type="text"
            value={restoreInput}
            onChange={(e) => setRestoreInput(e.target.value.toUpperCase())}
            placeholder="Restore code (e.g. K7M2-9P4Q)"
            maxLength={9}
            aria-label="Restore Cloud Save code"
            className="min-w-0 flex-1 rounded-lg border border-white/[0.09] bg-[#080c14] px-3 py-1.5 font-mono text-xs text-white placeholder-slate-500 focus:border-emerald-400/60 focus:outline-none sm:max-w-[230px]"
          />
          <button
            type="submit"
            disabled={busy || restoreInput.trim().length < 8}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#080c14] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-300 disabled:opacity-45"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Load Save</span>
          </button>
        </form>

        {status && (
          <p
            role="status"
            className={`mt-2.5 text-xs font-medium ${status.ok ? 'text-emerald-300' : 'text-rose-300'}`}
          >
            {status.text}
          </p>
        )}
      </div>

      {/* Vibe Sprite Club Membership */}
      <div className="flex flex-col justify-between rounded-2xl border border-amber-400/30 bg-[#0e1422]/95 p-5 lg:col-span-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Vibe Sprite Club</span>
            </span>
            <span className="rounded bg-amber-400/15 px-2 py-0.5 text-xs font-bold tabular-nums text-amber-200">
              $4.99/mo
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Auto-claim every Friday&apos;s Club Mythic Sprite, unlock 100-sprite Mega Sanctuaries in Sprite World, earn 2&times; Daily Tokens, and wear a Gold Crown on leaderboards.
          </p>
        </div>

        <a
          href={vibeClubUrl}
          target={vibeClubUrl.startsWith('http') ? '_blank' : '_self'}
          rel={vibeClubUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
        >
          <Crown className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Join Sprite Club</span>
        </a>
      </div>
    </section>
  );
}
