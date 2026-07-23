# Contributing to grab.init

Thanks for looking at this. It's early — see [ROADMAP.md](./ROADMAP.md) for what actually exists vs. what's planned before you start on something.

## Getting set up

```bash
git clone https://github.com/<org>/grab-init.git
cd grab-init
npm install
npm run build
npm link   # makes `grab` runnable locally as if installed globally
```

Run against a test repo:

```bash
cd /path/to/some/other/repo
grab init --dry-run   # indexes only, doesn't register with any client or open a tunnel
```

## Where things live

```
grab-init/
├── src/
│   ├── indexer/
│   │   ├── treeSitter.ts      # parsing + symbol/error extraction
│   │   ├── importGraph.ts     # import/export resolution
│   │   ├── scip.ts            # optional semantic layer (v2)
│   │   └── store.ts           # SQLite read/write
│   ├── tools/
│   │   └── server.ts          # shared MCP tool registrations — transport-agnostic
│   ├── transports/
│   │   ├── stdio.ts
│   │   └── http.ts
│   └── cli/
│       ├── index.ts           # `grab init` entry point
│       ├── tunnel.ts          # cloudflared spawn + URL capture
│       └── registerClients.ts # writes Claude Code / Claude Desktop configs
├── bin/grab.js
└── test/
    └── fixtures/               # small repos with deliberate syntax errors, multiple languages
```

## Good first contributions

- **Add a language grammar smoke test.** Drop a small fixture file in `test/fixtures/<language>/` and confirm the indexer extracts its symbols correctly. `tree-sitter-language-pack` already covers 300+ languages — this is about verifying our extraction queries work for a given language, not adding grammar support itself.
- **Improve error-node handling.** If you find a real-world syntax error pattern that confuses the symbol extractor, add it as a fixture and fix the walker.
- **A new client target.** If you use an MCP-compatible client not yet in the registration matrix in `ARCHITECTURE.md`, adding auto-detection for its config file is a self-contained, well-scoped PR.

## Guidelines

- Keep `src/tools/server.ts` transport-blind — it should never import Express or a stdio transport directly. If a tool needs something transport-specific, that's a sign it belongs in `src/transports/` instead.
- New tools go through the same "index answers cheap questions, `read_file` is the escape hatch" principle from `ARCHITECTURE.md` — don't add a tool that dumps large raw content by default.
- One PR, one concern. Indexer changes and CLI/transport changes should be separate PRs where possible.
- Add or update a fixture test for any change to symbol extraction or error tagging — these are the easiest regressions to introduce silently.

## Branching model

- `main` is the only long-lived branch, and it's always kept releasable. No `develop`, no long-lived `release/*` branches — this project doesn't need parallel release trains yet, and adding them now would just be overhead.
- `main` is protected: no direct pushes, PRs require passing CI and at least one review before merge.
- Branches are short-lived and prefixed by type, matching [Conventional Commits](https://www.conventionalcommits.org/): `feat/…`, `fix/…`, `docs/…`, `refactor/…`, `chore/…`.
- Commit messages follow the same convention (e.g. `feat: add SCIP pass for TypeScript`) — this feeds the automated changelog.

### Recommended GitHub repo settings

These aren't files in the repo — set them once under Settings → Branches:
- Require a pull request before merging, with at least 1 approval
- Require status checks to pass (the CI workflow) before merging
- Require branches to be up to date before merging
- Restrict direct pushes to `main`

And under Settings → Secrets, add `NPM_TOKEN` — an npm **automation** token (not tied to a personal login/2FA), scoped only to publishing this package.

## Release process

This repo uses [Changesets](https://github.com/changesets/changesets) instead of manual `npm publish`.

1. Any user-facing PR includes a changeset: run `npx changeset`, pick the bump type (patch/minor/major), and write a one-line summary for the changelog.
2. On merge to `main`, the Release workflow opens or updates a "Version Packages" pull request that bundles all pending changesets into one version bump + changelog entry.
3. Merging *that* PR is what actually triggers `npm publish` (with provenance) and creates the GitHub Release + tag.
4. Nobody publishes from their own machine. The npm token lives only in CI secrets, never in a local `.npmrc`. Given this tool reads codebases and writes to people's client config files, keeping the publish path single, automated, and reviewable matters more than it would for a typical package.

## Reporting issues

Open an issue with:
- The language/framework of the repo you ran grab.init against (if relevant)
- Whether the problem is in indexing, a specific MCP tool's output, or client registration
- The exact command you ran

## Code of conduct

Be respectful, assume good faith, keep discussion focused on the technical problem. Standard open-source etiquette.
