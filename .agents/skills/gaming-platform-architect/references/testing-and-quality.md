# Testing and quality strategy

## Test pyramid

Use the project's existing test tools. Aim for:
- Unit tests for domain rules and pure functions.
- Integration tests for APIs, persistence, auth, and provider adapters.
- Component tests for complex interactive UI.
- End-to-end tests for critical player journeys.
- Manual exploratory testing for game behavior and device-specific issues.

## Critical journeys

Select those that exist in the product:
- Browse, search, filter, and open a game.
- Launch an approved game and exit safely.
- Register, sign in, sign out, and recover an account.
- Favorite/unfavorite and view recent games.
- Save and restore progress.
- Submit/edit/report a review.
- Add/remove/block a friend.
- Join, play, disconnect, and reconnect to a multiplayer match.
- Administer catalog content with correct permissions.

## State coverage

For each important route/component, verify:
- Initial/loading.
- Success/populated.
- Empty.
- Validation error.
- Server/network error.
- Unauthorized/forbidden.
- Disabled/unavailable.
- Narrow viewport and keyboard-only operation.

## Security tests

Where relevant, test:
- Authorization and object ownership.
- Input validation and output encoding.
- CSRF and session handling.
- Rate limiting.
- Embed allowlists and URL validation.
- Privileged secrets absent from client output.
- Score/progress tampering.
- Upload validation.
- Abuse/report permissions.

## Release gate

Do not report “all tests pass” unless the commands ran and passed. State skipped checks and why. A successful build does not prove the feature works. A passing test suite does not prove the game provider or production environment is available.
