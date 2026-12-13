const ALLOWED_CHANNELS = new Set([
  'anime-pulse',
  'arcade-news',
  'ai-tech-wire',
  'internet-culture',
  'science-future',
]);
const SLUG_RE = /^[a-z0-9-]{1,100}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return json({ metrics: {}, topics: [] });
  }

  const [metricsRes, topicsRes] = await Promise.all([
    env.DB.prepare('SELECT episode_id, views, likes FROM tv_episode_metrics').all(),
    env.DB.prepare(
      'SELECT id, channel_slug, topic_title, votes FROM tv_topic_votes ORDER BY votes DESC, id ASC LIMIT 40'
    ).all(),
  ]);

  const metrics = {};
  for (const row of metricsRes.results || []) {
    if (row.episode_id) {
      metrics[row.episode_id] = {
        views: Number(row.views) || 0,
        likes: Number(row.likes) || 0,
      };
    }
  }

  return json({
    metrics,
    topics: (topicsRes.results || []).map((row) => ({
      id: Number(row.id),
      channelSlug: row.channel_slug,
      topicTitle: row.topic_title,
      votes: Number(row.votes) || 0,
    })),
  });
}

export async function onRequestPost({ env, request }) {
  if (!env.DB) {
    return json({ ok: false, error: 'D1 database unavailable' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Invalid JSON body' }, 400);
  }

  const action = String(body?.action || '').trim();

  if (action === 'view' || action === 'like') {
    const episodeId = String(body?.episodeId || '').trim();
    if (!SLUG_RE.test(episodeId)) {
      return json({ ok: false, error: 'Invalid episodeId' }, 400);
    }

    const col = action === 'view' ? 'views' : 'likes';
    const row = await env.DB.prepare(
      `INSERT INTO tv_episode_metrics (episode_id, ${col}, updated_at)
       VALUES (?, 1, datetime('now'))
       ON CONFLICT(episode_id) DO UPDATE SET
         ${col} = ${col} + 1,
         updated_at = datetime('now')
       RETURNING views, likes`
    )
      .bind(episodeId)
      .first();

    return json({
      ok: true,
      episodeId,
      views: Number(row?.views) || 0,
      likes: Number(row?.likes) || 0,
    });
  }

  if (action === 'vote_topic') {
    const topicId = Number(body?.topicId);
    if (!Number.isInteger(topicId) || topicId <= 0) {
      return json({ ok: false, error: 'Invalid topicId' }, 400);
    }

    const row = await env.DB.prepare(
      `UPDATE tv_topic_votes
       SET votes = votes + 1
       WHERE id = ?
       RETURNING id, channel_slug, topic_title, votes`
    )
      .bind(topicId)
      .first();

    if (!row) {
      return json({ ok: false, error: 'Topic not found' }, 404);
    }

    return json({
      ok: true,
      topic: {
        id: Number(row.id),
        channelSlug: row.channel_slug,
        topicTitle: row.topic_title,
        votes: Number(row.votes) || 0,
      },
    });
  }

  if (action === 'pitch_topic') {
    const channelSlug = String(body?.channelSlug || '').trim();
    const topicTitle = String(body?.topicTitle || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 110);

    if (!ALLOWED_CHANNELS.has(channelSlug)) {
      return json({ ok: false, error: 'Invalid channelSlug' }, 400);
    }
    if (topicTitle.length < 6) {
      return json({ ok: false, error: 'Topic must be at least 6 characters.' }, 400);
    }

    const row = await env.DB.prepare(
      `INSERT INTO tv_topic_votes (channel_slug, topic_title, votes, created_at)
       VALUES (?, ?, 1, datetime('now'))
       ON CONFLICT(channel_slug, topic_title) DO UPDATE SET
         votes = votes + 1
       RETURNING id, channel_slug, topic_title, votes`
    )
      .bind(channelSlug, topicTitle)
      .first();

    return json({
      ok: true,
      topic: {
        id: Number(row.id),
        channelSlug: row.channel_slug,
        topicTitle: row.topic_title,
        votes: Number(row.votes) || 1,
      },
    });
  }

  return json({ ok: false, error: 'Unknown action' }, 400);
}
