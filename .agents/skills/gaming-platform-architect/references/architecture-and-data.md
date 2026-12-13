# Architecture and data guidance

## Start from the repository

Determine the current stack and conventions before recommending architecture. Prefer existing supported libraries and patterns. Do not force a particular framework, ORM, database, hosting provider, or state-management library.

## Application boundaries

A typical logical separation:
- Presentation: routes, layouts, accessible components.
- Application: use cases and orchestration.
- Domain: game, player, session, achievement, and moderation rules.
- Infrastructure: database, cache, object storage, email, analytics, and provider adapters.

This is a conceptual guide, not a requirement to introduce layers into a small application.

## Core entities to consider

Model only what the product needs. Potential entities:
- Game: id, slug, title, description, artwork, categories, status, launch mode, launch target/provider reference, supported devices, input guidance, age/content metadata, timestamps.
- Player: id, public profile fields, private account fields, preferences, status.
- Favorite: player id, game id, created timestamp.
- PlaySession: player/guest reference, game id, start/end, duration, outcome where appropriate.
- Progress: player id, game id, version, progress payload or normalized fields, updated timestamp.
- Achievement: definition, criteria/version, visibility.
- PlayerAchievement: player id, achievement id, earned timestamp, evidence.
- Review: player id, game id, rating, text, moderation state, timestamps.
- Friendship/follow: actor, target, state, timestamps.
- Match: participants, state, authoritative result, rules/version, timestamps.
- Report/moderation action: reporter, target, reason, state, reviewer, audit data.

Use stable identifiers, constraints, indexes, and explicit ownership. Avoid storing duplicate derived values unless there is a consistency strategy.

## Data integrity

- Enforce uniqueness in the database where uniqueness matters.
- Use foreign keys or equivalent integrity controls.
- Add indexes based on observed query patterns.
- Use transactions for multi-record operations that must succeed together.
- Define deletion, retention, and anonymization behavior.
- Avoid trusting client-supplied ownership identifiers.
- Version save data and achievement criteria where backward compatibility matters.

## API design

- Use consistent resource naming, status codes, pagination, filtering, and error shapes.
- Validate request bodies, query parameters, and path identifiers.
- Enforce authentication and authorization on every protected operation.
- Rate-limit sensitive or abuse-prone endpoints.
- Avoid returning private account data in public profile responses.
- Make retries safe where possible; use idempotency for payment-like or high-impact operations.
- Document provider failures and retry behavior.

## Authentication and sessions

Use a maintained authentication solution appropriate to the stack. Prefer secure, HttpOnly, SameSite cookies for browser sessions when compatible with the architecture. Protect state-changing requests against CSRF where applicable. Provide secure password reset and account recovery flows. Never store plaintext passwords or expose session tokens in logs.

## Scalability without premature complexity

Start with a modular monolith unless requirements justify distributed services. Use caching, queues, CDN, read replicas, or service separation only when there is a measured or well-understood need. Define cache invalidation and consistency expectations. Keep third-party providers behind adapters so they can be replaced.
