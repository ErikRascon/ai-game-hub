import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    import.meta.env.PUBLIC_SUPABASE_URL && import.meta.env.PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      import.meta.env.PUBLIC_SUPABASE_URL,
      import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return cachedClient;
}

const LOCAL_VOTES_KEY = 'vibearcade_user_votes_v1';
const LOCAL_COUNTS_KEY = 'vibearcade_vote_counts_v1';

function readJsonMap<T>(key: string): Record<string, T> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeJsonMap<T>(key: string, map: Record<string, T>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function hasUserVoted(gameId: string): boolean {
  const votes = readJsonMap<boolean>(LOCAL_VOTES_KEY);
  return Boolean(votes[gameId]);
}

export async function fetchGameVoteCount(gameId: string): Promise<number> {
  const localCounts = readJsonMap<number>(LOCAL_COUNTS_KEY);
  const localFallback = localCounts[gameId] ?? 0;

  // 1. Primary: Cloudflare Pages Functions + D1 (/api/votes)
  try {
    const res = await fetch(`/api/votes?gameId=${encodeURIComponent(gameId)}`);
    if (res.ok) {
      const data = (await res.json()) as { votes?: number };
      if (typeof data.votes === 'number') {
        return Math.max(data.votes, localFallback);
      }
    }
  } catch {
    // Fall through to Supabase or localStorage
  }

  // 2. Optional: Supabase fallback
  const client = getSupabaseClient();
  if (!client) return localFallback;

  try {
    const { data, error } = await client
      .from('game_votes')
      .select('votes')
      .eq('game_id', gameId)
      .maybeSingle();

    if (error || !data) return localFallback;
    return typeof data.votes === 'number' ? data.votes : localFallback;
  } catch {
    return localFallback;
  }
}

export async function fetchAllVoteCounts(): Promise<Record<string, number>> {
  const localCounts = readJsonMap<number>(LOCAL_COUNTS_KEY);

  // 1. Primary: Cloudflare Pages Functions + D1 (/api/votes)
  try {
    const res = await fetch('/api/votes');
    if (res.ok) {
      const data = (await res.json()) as { votes?: Record<string, number> };
      if (data.votes && typeof data.votes === 'object') {
        return { ...localCounts, ...data.votes };
      }
    }
  } catch {
    // Fall through
  }

  // 2. Optional: Supabase fallback
  const client = getSupabaseClient();
  if (!client) return localCounts;

  try {
    const { data, error } = await client.from('game_votes').select('game_id, votes');
    if (error || !Array.isArray(data)) return localCounts;
    const merged: Record<string, number> = { ...localCounts };
    for (const row of data) {
      if (row.game_id && typeof row.votes === 'number') {
        merged[row.game_id] = row.votes;
      }
    }
    return merged;
  } catch {
    return localCounts;
  }
}

export async function upvoteGame(
  gameId: string,
  currentCount: number
): Promise<{ votes: number; voted: boolean }> {
  const userVotes = readJsonMap<boolean>(LOCAL_VOTES_KEY);
  if (userVotes[gameId]) {
    return { votes: currentCount, voted: true };
  }

  userVotes[gameId] = true;
  writeJsonMap(LOCAL_VOTES_KEY, userVotes);

  const nextLocal = currentCount + 1;
  const localCounts = readJsonMap<number>(LOCAL_COUNTS_KEY);
  localCounts[gameId] = nextLocal;
  writeJsonMap(LOCAL_COUNTS_KEY, localCounts);

  // 1. Primary: Cloudflare Pages Functions + D1 (/api/votes)
  try {
    const res = await fetch('/api/votes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId }),
    });
    if (res.ok) {
      const data = (await res.json()) as { votes?: number };
      if (typeof data.votes === 'number') {
        localCounts[gameId] = data.votes;
        writeJsonMap(LOCAL_COUNTS_KEY, localCounts);
        return { votes: data.votes, voted: true };
      }
    }
  } catch {
    // Fall through
  }

  // 2. Optional: Supabase fallback
  const client = getSupabaseClient();
  if (client) {
    try {
      const { data, error } = await client.rpc('increment_game_vote', {
        p_game_id: gameId,
      });
      if (!error && typeof data === 'number') {
        localCounts[gameId] = data;
        writeJsonMap(LOCAL_COUNTS_KEY, localCounts);
        return { votes: data, voted: true };
      }
    } catch {
      // Keep optimistic local count
    }
  }

  return { votes: nextLocal, voted: true };
}

export async function trackOutboundClick(
  gameId: string,
  targetUrl: string,
  source: string = 'game_page'
): Promise<void> {
  // 1. Primary: Cloudflare Pages Functions + D1 (/api/click) with keepalive
  try {
    await fetch('/api/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ gameId, targetUrl, source }),
    });
    return;
  } catch {
    // Fall through
  }

  // 2. Optional: Supabase fallback
  const client = getSupabaseClient();
  if (client) {
    try {
      await client.rpc('track_outbound_click', {
        p_game_id: gameId,
        p_target_url: targetUrl,
        p_source: source,
      });
    } catch {
      // Never block outbound navigation
    }
  }
}

export async function subscribeNewsletter(
  email: string,
  source: string = 'site'
): Promise<{ ok: boolean; message: string }> {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { ok: false, message: 'Please enter a valid email address.' };
  }

  // 1. Optional custom newsletter webhook (Beehiiv / Buttondown / ConvertKit)
  const webhookUrl = (import.meta.env.PUBLIC_NEWSLETTER_WEBHOOK_URL || '').trim();
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: normalized,
          source,
          subscribedAt: new Date().toISOString(),
        }),
      });
      if (res.ok) {
        return { ok: true, message: 'Subscribed! Watch your inbox on Monday.' };
      }
    } catch {
      // Fall through to D1
    }
  }

  // 2. Primary: Cloudflare Pages Functions + D1 (/api/subscribe)
  try {
    const res = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalized, source }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; message?: string };
      return {
        ok: data.ok ?? true,
        message:
          data.message || 'Subscribed! Watch your inbox on Monday.',
      };
    }
  } catch {
    // Fall through
  }

  // 3. Optional: Supabase fallback
  const client = getSupabaseClient();
  if (client) {
    try {
      const { error } = await client.from('newsletter_subscribers').insert({
        email: normalized,
        source,
      });
      if (!error) {
        return { ok: true, message: 'You are on the list for Monday drops!' };
      }
      if (error.code === '23505') {
        return { ok: true, message: 'You are already subscribed — see you Monday!' };
      }
    } catch {
      // Fall through gracefully
    }
  }

  // 4. Local dev fallback
  if (typeof window !== 'undefined') {
    const saved = readJsonMap<string>('vibearcade_newsletter_v1');
    saved[normalized] = new Date().toISOString();
    writeJsonMap('vibearcade_newsletter_v1', saved);
  }
  return {
    ok: true,
    message: 'Subscribed locally! On Cloudflare Pages, signups save directly to D1.',
  };
}
