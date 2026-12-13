# Security review checklist

- [ ] Server enforces authentication and authorization.
- [ ] Ownership is derived from trusted session context.
- [ ] Inputs are validated and outputs contextually encoded.
- [ ] Secrets are not committed or exposed to the client.
- [ ] Sessions/cookies and CSRF protections are appropriate.
- [ ] Rate limits protect abuse-prone operations.
- [ ] Embed origins and launch URLs are allowlisted.
- [ ] Iframes use least-privilege sandbox and permissions.
- [ ] Scores, achievements, and multiplayer outcomes are server-verified.
- [ ] User-generated content is moderated/encoded safely.
- [ ] Logs avoid credentials and unnecessary personal data.
- [ ] Data retention and deletion behavior are documented.
