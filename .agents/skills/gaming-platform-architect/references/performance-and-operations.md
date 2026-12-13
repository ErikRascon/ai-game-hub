# Performance and operations

## Performance goals

Set measurable budgets with the project owner. Do not invent universal targets. Track:
- Core Web Vitals and real-user experience.
- Initial route and game-detail load.
- Largest image and font payloads.
- JavaScript bundle size.
- API latency and error rates.
- Game launch success and time-to-interactive where measurable.

## Frontend performance

- Serve appropriately sized modern images with dimensions to prevent layout shift.
- Lazy-load below-the-fold media and noncritical features.
- Avoid loading game runtimes until the player requests a game.
- Split code at route/feature boundaries where beneficial.
- Minimize third-party scripts and measure their impact.
- Use caching headers and CDN delivery appropriately.
- Avoid expensive re-renders and large client-side data payloads.

## Backend and database

- Inspect query plans for slow or high-volume queries.
- Paginate large catalog, activity, and leaderboard results.
- Avoid N+1 query patterns.
- Add indexes based on query evidence.
- Use caching with documented freshness and invalidation behavior.
- Use queues for work that should not block player requests.
- Apply connection pooling and sensible timeouts.

## Reliability

- Set timeouts for external services.
- Use bounded retries with backoff and jitter for transient failures.
- Avoid retrying non-idempotent operations without an idempotency strategy.
- Provide graceful degradation for optional services.
- Monitor game launch errors separately from general application errors.
- Define health checks that test meaningful dependencies without exposing internals.

## Observability

Use structured logs, metrics, and traces where the project supports them. Include correlation/request IDs. Avoid logging passwords, tokens, private messages, or unnecessary personal data. Monitor:
- Request rate, latency, and error rate.
- Database saturation and slow queries.
- Authentication failures and abuse signals.
- Game launch success/failure by launch mode/provider.
- Real-time connection counts and disconnect rates.
- Queue depth and job failures.

## Deployment and recovery

- Separate development, staging, and production configuration.
- Validate required environment variables at startup.
- Use repeatable builds and migrations.
- Back up data and test restoration.
- Document rollback steps for risky releases.
- Use feature flags for high-risk changes where useful.
- Never run destructive production migrations without an explicit, reviewed plan.
