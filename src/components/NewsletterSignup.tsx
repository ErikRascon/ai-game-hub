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
      className={`rounded-2xl border border-white/[0.08] bg-[#0e1422]/90 ${
        compact ? 'p-5' : 'p-6'
      }`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Weekly Game Drop
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            3 free browser games every Monday. No spam.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
          noValidate
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            aria-label="Email address"
            className="min-w-0 flex-1 rounded-lg border border-white/[0.1] bg-[#080c14] px-3.5 py-2 text-sm text-white placeholder-slate-500 transition focus:border-emerald-400/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="shrink-0 rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {submitting ? 'Joining...' : 'Join Free'}
          </button>
        </form>
      </div>

      {feedback && (
        <p
          role="status"
          className={`mt-2.5 text-xs font-medium ${
            feedback.ok ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {feedback.message}
        </p>
      )}
    </section>
  );
}
