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
    return json({ error: 'D1 database binding missing' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const gameId = String(body?.gameId || '').trim().slice(0, 80);
  const targetUrl = String(body?.targetUrl || '').trim().slice(0, 500);
  const source = String(body?.source || 'game_page').trim().slice(0, 60);

  if (!gameId || !targetUrl) {
    return json({ error: 'gameId and targetUrl are required' }, 400);
  }

  await env.DB.prepare(
    `INSERT INTO outbound_clicks (game_id, target_url, source, clicked_at)
     VALUES (?, ?, ?, datetime('now'))`
  )
    .bind(gameId, targetUrl, source)
    .run();

  return json({ ok: true });
}
