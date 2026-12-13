import { useState, type FormEvent } from 'react';
import { subscribeNewsletter } from '../lib/supabase';

interface Props {
  source?: string;
  compact?: boolean;
}

export default function NewsletterSignup({
  source = 'site',
  compact = false,
}: Props) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await subscribeNewsletter(email, source);
      setFeedback(result);
      if (result.ok) {
        setEmail('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className={`rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 ${
        compact ? 'p-6' : 'p-6 sm:p-8'
      }`}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <span className="inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Free Weekly Drop
          </span>
          <h2 className="mt-2.5 text-2xl font-extrabold text-white">
            3 Addictive Browser Games + 1 Build Breakdown Every Monday
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Zero spam. Hand-tested playable web games, starter build guides, and the AI dev stacks behind them.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
          noValidate
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            aria-label="Email address"
            className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="shrink-0 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {submitting ? 'Joining...' : 'Join Free'}
          </button>
        </form>
      </div>

      {feedback && (
        <p
          role="status"
          className={`mt-3 text-xs font-medium ${
            feedback.ok ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {feedback.message}
        </p>
      )}
    </section>
  );
}
