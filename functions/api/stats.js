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
      subscriberCount: 0,
      submissionCount: 0,
    });
  }

  const [votesRow, clicksRow, subsRow, submissionsRow] = await Promise.all([
    env.DB.prepare('SELECT COALESCE(SUM(votes), 0) AS total FROM game_votes').first(),
    env.DB.prepare('SELECT COUNT(*) AS total FROM outbound_clicks').first(),
    env.DB.prepare('SELECT COUNT(*) AS total FROM newsletter_subscribers').first(),
    env.DB.prepare('SELECT COUNT(*) AS total FROM community_submissions').first(),
  ]);

  return json({
    totalVotes: Number(votesRow?.total || 0),
    totalOutboundClicks: Number(clicksRow?.total || 0),
    subscriberCount: Number(subsRow?.total || 0),
    submissionCount: Number(submissionsRow?.total || 0),
  });
}
