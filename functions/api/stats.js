function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
    },
  });
}

export async function onRequestGet({ env }) {
  if (!env.DB) {
    return json({
      totalVotes: 0,
      totalOutboundClicks: 0,
      totalScores: 0,
      subscriberCount: 0,
      submissionCount: 0,
      trendingGameIds: [],
    });
  }

  const [votesRow, clicksRow, subsRow, submissionsRow, scoresRow, trendingRows] =
    await Promise.all([
      env.DB.prepare('SELECT COALESCE(SUM(votes), 0) AS total FROM game_votes').first(),
      env.DB.prepare('SELECT COUNT(*) AS total FROM outbound_clicks').first(),
      env.DB.prepare('SELECT COUNT(*) AS total FROM newsletter_subscribers').first(),
      env.DB.prepare('SELECT COUNT(*) AS total FROM community_submissions').first(),
      env.DB.prepare('SELECT COUNT(*) AS total FROM game_scores')
        .first()
        .catch(() => ({ total: 0 })),
      env.DB.prepare(
        `SELECT game_id, SUM(weight) AS heat
         FROM (
           SELECT game_id, votes * 3 AS weight FROM game_votes
           UNION ALL
           SELECT game_id, COUNT(*) AS weight FROM outbound_clicks GROUP BY game_id
           UNION ALL
           SELECT game_id, COUNT(*) * 2 AS weight FROM game_scores GROUP BY game_id
         )
         GROUP BY game_id
         ORDER BY heat DESC
         LIMIT 8`
      )
        .all()
        .catch(() => ({ results: [] })),
    ]);

  return json({
    totalVotes: Number(votesRow?.total || 0),
    totalOutboundClicks: Number(clicksRow?.total || 0),
    totalScores: Number(scoresRow?.total || 0),
    subscriberCount: Number(subsRow?.total || 0),
    submissionCount: Number(submissionsRow?.total || 0),
    trendingGameIds: (trendingRows?.results || [])
      .map((r) => String(r.game_id || ''))
      .filter(Boolean),
  });
}
