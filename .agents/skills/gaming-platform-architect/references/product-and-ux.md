# Product and UX standards

## Product framing

Before implementation, identify the product category and its core loop. Examples include:
- Browser arcade: browse → select → launch → play → replay/share.
- Community platform: discover → follow/friend → play → discuss → return.
- Game marketplace: discover → evaluate → purchase/claim → install/launch.
- Hybrid platform: combine loops without overwhelming the primary experience.

Do not assume the product needs every feature. Prioritize the core loop and validate scope with the requester or project evidence.

## Information architecture

A common starting point—not a mandatory sitemap:
- Home / featured discovery
- Browse games / categories / search
- Game detail and launch page
- Player profile and settings
- Favorites and recently played
- Community, friends, reviews, or leaderboards (only if in scope)
- Help, safety, privacy, terms, and reporting
- Admin/content operations (protected)

Keep global navigation small. Use clear labels rather than novelty names that obscure meaning. Preserve browser history and deep links.

## Game cards and detail pages

Cards should communicate enough to choose: title, recognizable artwork, concise category or descriptor, and useful metadata only when reliable. Do not fabricate ratings, active-player counts, or editorial labels.

Detail pages should answer:
- What is this game?
- How is it played and controlled?
- Is it playable here, embedded, external, or unavailable?
- What device/input does it support?
- Is progress saved? If so, how?
- What content, privacy, or account requirements apply?

The play action should have a clear state: ready, loading, playing, blocked, failed, or unavailable.

## Visual system

Prefer a coherent visual language over a pile of effects:
- Define color, typography, spacing, radius, elevation, and motion tokens.
- Use a small number of accent colors with accessible contrast.
- Reserve strong visual emphasis for primary actions and important states.
- Use consistent image ratios and predictable card behavior.
- Avoid excessive glow, gradients, glass effects, tiny text, and decorative motion.
- Use skeletons only when they communicate a real loading layout; otherwise use concise progress feedback.
- Ensure empty states explain what happened and offer a useful next action.

## Responsive behavior

Design for narrow screens from the beginning:
- Navigation must remain usable without hover.
- Game controls and close/fullscreen actions must be touch-friendly.
- Avoid horizontal overflow and tiny hit targets.
- Preserve readable game metadata and clear hierarchy.
- Test portrait and landscape where the game experience requires it.

## Accessibility

Target WCAG 2.2 AA where feasible:
- Semantic landmarks and headings.
- Keyboard-operable controls and visible focus.
- Sufficient text and UI contrast.
- Labels and accessible names for controls.
- Captions/transcripts for meaningful audio/video where applicable.
- No color-only status communication.
- Reduced-motion support.
- Dialog focus management and escape behavior.
- Accessible validation and error messaging.

Do not claim conformance without an audit.

## Ethical engagement

Do not introduce manipulative dark patterns. Make notifications controllable, explain monetization, avoid misleading countdowns, and provide clear privacy/account controls. If minors may use the platform, treat age-appropriate design, data minimization, moderation, and applicable legal review as explicit requirements.
