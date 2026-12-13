const ALLOWED_GENRES = new Set([
  'Bullet Heaven',
  'Incremental & Idle',
  'Roguelike Deckbuilder',
  'Browser MMO & .io',
  'Retro & RPG',
  'Strategy & Simulation',
  'Puzzle & Daily',
]);

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestPost({ env, request }) {
  if (!env.DB) {
    return json({ ok: false, message: 'Submission database unavailable.' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, message: 'Invalid JSON payload.' }, 400);
  }

  const gameTitle = String(body?.gameTitle || '').trim().slice(0, 120);
  const playUrl = String(body?.playUrl || '').trim().slice(0, 500);
  const genre = String(body?.genre || '').trim();
  const requiresWebGPU = body?.requiresWebGPU ? 1 : 0;
  const aiStack = String(body?.aiStack || '').trim().slice(0, 240);
  const notes = String(body?.notes || '').trim().slice(0, 2000);
  const withGuide = body?.withGuide === false ? 0 : 1;

  if (!gameTitle || !playUrl || !notes) {
    return json(
      { ok: false, message: 'Game title, playable URL, and notes are required.' },
      400
    );
  }

  if (!ALLOWED_GENRES.has(genre)) {
    return json({ ok: false, message: 'Please choose a valid genre.' }, 400);
  }

  try {
    const parsed = new URL(playUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Bad protocol');
    }
  } catch {
    return json(
      { ok: false, message: 'Playable URL must be a valid https:// or http:// link.' },
      400
    );
  }

  const result = await env.DB.prepare(
    `INSERT INTO community_submissions
       (game_title, play_url, genre, requires_webgpu, ai_stack, notes, with_guide, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', datetime('now'))`
  )
    .bind(gameTitle, playUrl, genre, requiresWebGPU, aiStack, notes, withGuide)
    .run();

  return json({
    ok: true,
    submissionId: result?.meta?.last_row_id ?? null,
    message: 'Submission received! Our team will review and publish it to VibeArcade.gg.',
  });
}
