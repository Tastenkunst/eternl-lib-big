# Contributor instructions

- This repository owns `@eternl/big`; it builds and tests without other Eternl repositories.
- Preserve existing arithmetic behavior, public exports, and upstream MIT notices.
- Project contributions use Apache-2.0. Keep LICENSE, NOTICE and THIRD_PARTY_NOTICES.md in published archives.
- Use the pinned pnpm version and Node.js 22.18 or later. Run `pnpm build`, `pnpm typecheck`, `pnpm test` and `pnpm llms:check`.
- Add a `.changeset/*.md` entry for publish-impacting changes. Keep CHANGELOG.md maintained.
- Regenerate llms.txt with `pnpm llms:generate`; do not edit it manually.
- Commit coherent validated changes with a commit message of at least two sentences.
- Publishing to npm is a human-only step. Do not publish from an agent or CI.
- Follow the existing single-quote, semicolon-free, two-space style for new code; preserve formatting in the upstream-derived implementation.
