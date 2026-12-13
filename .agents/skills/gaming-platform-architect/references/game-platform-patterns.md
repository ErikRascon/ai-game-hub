# Game platform implementation patterns

## Game catalog lifecycle

A game should have an explicit lifecycle, for example:
`draft → review → published → paused/disabled → archived`.

Only authorized operators can publish or change launch targets. Keep a record of who changed sensitive metadata and when. Distinguish editorial availability from technical launch health.

## Launch modes

Represent launch behavior explicitly:
- `first_party`: game is hosted and maintained by the platform.
- `approved_embed`: game runs in a sandboxed iframe from an approved origin.
- `external`: user is sent to a trusted external destination.
- `download`: game requires a supported client/download flow.
- `unavailable`: metadata may remain visible, but launch is disabled with an explanation.

The actual enum and implementation should match the product. Never infer a launch mode from a URL alone.

## Game player lifecycle

A robust player experience may include:
1. Validate game publication and player eligibility.
2. Resolve the launch configuration server-side.
3. Display loading and failure states.
4. Initialize the game in the correct isolation boundary.
5. Track only necessary session events.
6. Handle pause, resume, exit, fullscreen, and orientation where supported.
7. Persist progress through an authenticated, validated endpoint if supported.
8. Recover gracefully from network loss or provider failure.

Do not assume every game supports pause, fullscreen, cloud saves, keyboard controls, or mobile input.

## Search and discovery

- Search title, description, and curated tags using the capabilities of the existing data store.
- Normalize tags and categories; avoid uncontrolled taxonomy duplication.
- Define sort semantics and stable tie-breaking.
- Paginate large result sets.
- Debounce interactive search where useful and cancel stale requests.
- Keep filter state in the URL when it improves shareability and navigation.
- Do not expose internal or unpublished catalog entries.

## Ratings and reviews

- Define one rating scale and its meaning.
- Prevent duplicate active reviews if that is the product rule.
- Explain moderation and edit behavior.
- Calculate aggregate ratings consistently and guard against manipulation.
- Show rating counts and timestamps only when real.

## Progress and achievements

- Define what constitutes authoritative progress.
- Version save formats and validate migrations.
- Resolve concurrent saves deliberately (revision numbers, optimistic concurrency, or merge rules).
- Make achievement criteria deterministic and auditable.
- Avoid granting rewards from client-only events.

## Leaderboards

Document:
- Metric and scoring formula.
- Time window and reset schedule.
- Tie-breaking.
- Eligibility and moderation rules.
- Whether scores are provisional or verified.
- Anti-cheat controls and appeal process.

Use server-generated or server-verified results for competitive rankings.

## Multiplayer

Before selecting a real-time architecture, clarify concurrency, latency, room size, authoritative simulation needs, persistence, reconnect behavior, and cost. Use authenticated connections, room authorization, schema validation, rate limits, heartbeat/timeouts, and server-side match transitions. Plan disconnect/reconnect and abandoned-room cleanup.

## Third-party provider adapters

Wrap provider-specific calls behind an adapter. Handle timeouts, retries, rate limits, schema drift, outages, and attribution/licensing requirements. Cache only where permitted. Keep provider credentials server-side.
