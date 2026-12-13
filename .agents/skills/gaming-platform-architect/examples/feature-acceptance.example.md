# Example: favorites feature acceptance criteria

- Signed-in players can add and remove a game from favorites.
- A player can only modify their own favorites.
- Duplicate favorites are prevented by a database constraint or equivalent.
- The UI reflects persisted state after refresh.
- Loading, empty, offline, and server-error states are clear.
- Guests receive a clear sign-in prompt without losing their place.
- API validation and authorization are tested.
- The feature works by keyboard and at narrow viewport widths.
- Tests cover add, remove, duplicate, unauthorized, and persistence behavior.
