# Security, privacy, and trust

Security must be implemented in code and configuration, not treated as a visual or documentation task. Use current platform and framework security guidance.

## Trust boundaries

Treat all of the following as untrusted:
- Browser requests and local storage.
- Game scores and progress submitted by clients.
- User-generated text, images, names, and links.
- Third-party game pages, scripts, embeds, and provider metadata.
- Webhooks and external API responses.
- Uploaded files and imported content.

Validate at server boundaries and encode output for its context.

## Authentication and authorization

- Enforce authorization server-side on every protected read/write.
- Apply least privilege to users, admins, service accounts, and database roles.
- Prevent insecure direct object reference by deriving ownership from the authenticated session.
- Protect login, registration, password reset, and verification endpoints against abuse.
- Use secure cookies and appropriate CSRF protections.
- Add MFA for privileged/admin accounts when supported and appropriate.
- Log security-relevant events without logging credentials, tokens, or sensitive personal data.

## Game embeds and external launch

- Maintain an explicit allowlist of trusted origins and URL schemes.
- Reject `javascript:`, `data:`, unexpected custom schemes, malformed URLs, and unapproved hosts.
- Use restrictive iframe sandbox attributes; add only the permissions required by the game.
- Set an appropriate `allow` attribute and Permissions Policy.
- Apply a restrictive Content Security Policy, including `frame-src`, `script-src`, and `connect-src` appropriate to the product.
- Use `referrerpolicy` deliberately.
- Do not disable browser security controls to make an embed work.
- Avoid arbitrary HTML injection and third-party scripts in the main application context.
- Provide a safe fallback when an embed is blocked or unavailable.

## Multiplayer integrity and anti-cheat

- Server-authoritatively validate match state, scoring, rewards, inventory, and rankings.
- Do not accept client claims as proof of a win or achievement.
- Validate message size, schema, frequency, identity, and match membership.
- Rate-limit actions and detect impossible transitions.
- Use server-side timestamps for authoritative events.
- Design replay/audit data proportionate to the risk and privacy impact.
- Do not promise cheat-proof gameplay.

## User-generated content and community safety

- Sanitize and contextually encode content.
- Prevent stored/reflected XSS and unsafe link handling.
- Add report, block, mute, and moderation workflows where community features exist.
- Define moderation states, escalation, audit trails, and appeals as appropriate.
- Rate-limit comments, messages, reviews, and friend requests.
- Avoid exposing private presence, email, or account metadata by default.
- Provide clear privacy settings and retention policies.

## Privacy and compliance

- Collect only data needed for a stated purpose.
- Explain analytics, cookies, third-party embeds, and data sharing.
- Provide account/data deletion and export pathways where required.
- Establish retention limits for logs, sessions, messages, and telemetry.
- Consider age restrictions and child-safety obligations if minors may use the platform.
- Flag legal/privacy questions for qualified review; do not make unsupported compliance claims.

## Operational security

- Keep secrets in the deployment secret manager or environment configuration.
- Never commit credentials or put privileged keys in client bundles.
- Rotate exposed credentials and document the response.
- Patch dependencies and monitor vulnerabilities.
- Use secure headers, TLS, backups, least-privilege database access, and tested restore procedures.
