const SLUG_RE = /^[a-z0-9-]{1,80}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestGet({ env, request }) {
  if (!env.DB) {
    return json({ error: 'D1 database binding missing' }, 503);
  }

  const url = new URL(request.url);
  const gameId = (url.searchParams.get('gameId') || '').trim();

  if (gameId) {
    if (!SLUG_RE.test(gameId)) {
      return json({ error: 'Invalid gameId' }, 400);
    }
    const row = await env.DB.prepare(
      'SELECT votes FROM game_votes WHERE game_id = ?'
    )
      .bind(gameId)
      .first();
    return json({ gameId, votes: row?.votes ?? 0 });
  }

  const { results } = await env.DB.prepare(
    'SELECT game_id, votes FROM game_votes'
  ).all();

  const votes = {};
  for (const row of results || []) {
    if (row.game_id) {
      votes[row.game_id] = Number(row.votes) || 0;
    }
  }
  return json({ votes });
}

export async function onRequestPost({ env, request }) {
  if (!env.DB) {
    return json({ error: 'D1 database binding missing' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const gameId = String(body?.gameId || '').trim();
  if (!SLUG_RE.test(gameId)) {
    return json({ error: 'Invalid gameId' }, 400);
  }

  const row = await env.DB.prepare(
    `INSERT INTO game_votes (game_id, votes, updated_at)
     VALUES (?, 1, datetime('now'))
     ON CONFLICT(game_id) DO UPDATE SET
       votes = votes + 1,
       updated_at = datetime('now')
     RETURNING votes`
  )
    .bind(gameId)
    .first();

  return json({ ok: true, gameId, votes: Number(row?.votes) || 1 });
}
