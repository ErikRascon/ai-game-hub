# Gaming Platform Architect

A reusable, project-agnostic agent skill for building and maintaining online gaming platforms.

## Contents

- `SKILL.md` — entry point and operating principles.
- `references/` — product, architecture, security, gaming patterns, operations, and testing guidance.
- `workflows/` — repeatable task procedures.
- `checklists/` — design, security, and release gates.
- `examples/` — illustrative game metadata and acceptance criteria.

## Installation

This package follows the common Agent Skills directory convention: a skill directory containing `SKILL.md` with YAML frontmatter.

Place the entire `gaming-platform-architect` directory in the skills location supported by your coding agent. The exact installation path, discovery mechanism, and any additional metadata are platform-specific; consult that agent's current documentation.

Do not copy only `SKILL.md`: its references and workflows are part of the skill.

## Usage

Invoke the skill for work involving:
- Online gaming websites and browser-game portals.
- Game catalogs, discovery, launch, and player experiences.
- Player accounts, profiles, progress, leaderboards, and community features.
- Multiplayer architecture and game integration.
- Security, performance, testing, and release readiness for gaming platforms.

## Adaptation

The skill intentionally does not mandate a tech stack. It instructs the agent to inspect the existing project and follow its established conventions. Add project-specific architecture decisions, approved game providers, design tokens, and deployment procedures to the project repository—not to this reusable base skill.

## Validation notes

The package uses a simple, portable `SKILL.md` plus Markdown references. It avoids platform-specific tool declarations and unsupported capabilities. The target agent's exact skill discovery and metadata rules must still be checked before installation.
