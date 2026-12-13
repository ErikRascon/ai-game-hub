const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  const email = String(body?.email || '').trim().toLowerCase().slice(0, 180);
  const source = String(body?.source || 'site').trim().slice(0, 60);

  if (!EMAIL_RE.test(email)) {
    return json({ ok: false, message: 'Please enter a valid email address.' }, 400);
  }

  const result = await env.DB.prepare(
    `INSERT OR IGNORE INTO newsletter_subscribers (email, source, created_at)
     VALUES (?, ?, datetime('now'))`
  )
    .bind(email, source)
    .run();

  const changes = Number(result?.meta?.changes || 0);
  if (changes === 0) {
    return json({
      ok: true,
      alreadySubscribed: true,
      message: 'You are already subscribed — watch your inbox on Monday!',
    });
  }

  return json({
    ok: true,
    alreadySubscribed: false,
    message: 'Subscribed! Watch your inbox on Monday for 3 hand-picked browser games.',
  });
}
