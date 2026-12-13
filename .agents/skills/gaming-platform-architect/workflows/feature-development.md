# Workflow: develop a feature

1. Read project instructions and inspect relevant files.
2. Identify the user problem, actors, permissions, data flow, and acceptance criteria.
3. Confirm whether the feature is in scope and whether dependencies already exist.
4. Plan UI states, API contracts, data changes, validation, security, and tests.
5. Implement the smallest coherent vertical slice.
6. Add/update tests and documentation.
7. Run targeted tests, then lint/typecheck/build as appropriate.
8. Inspect the actual UI at desktop and mobile sizes when browser tools are available.
9. Report changed files, behavior, test results, limitations, and any required setup.

For schema changes, include migration and rollback considerations. For external services, document configuration and failure behavior.
