# grab.init

**One command to index your codebase and connect it to any LLM chat — ChatGPT, Claude, or any MCP-compatible client, not just IDE-native coding agents.**

> Status: early design / pre-release. See [ROADMAP.md](./ROADMAP.md) for what's built vs. planned.

## The problem

- Browser-based chat clients (ChatGPT.com, Claude.ai web) have no built-in way to see a local codebase. Today the only options are manually pasting files, connecting a read-only GitHub mirror, or not doing it at all.
- IDE-native agents (Claude Code, Cursor) *do* have local file access, but they burn a lot of context re-reading whole files to find one function.
- Every existing indexing tool picks one audience — an IDE agent, or a hosted cloud platform. Nothing gives you one local index that's usable from *any* MCP-compatible chat client, browser or desktop, with a single command.

## What grab.init does

Run one command in a repo:

```bash
npx grab.init
```

It will:
1. **Index** the codebase with [tree-sitter](https://tree-sitter.github.io/tree-sitter/) — real syntax-tree parsing across 300+ languages, tolerant of syntax errors, updated incrementally as files change.
2. **Serve** that index as an MCP server, over both `stdio` (for Claude Code / Claude Desktop) and Streamable HTTP (for everything else).
3. **Connect** it to whatever you want to use:
   - Auto-registers with Claude Code / Claude Desktop's Code tab — no config editing.
   - Opens a Cloudflare quick tunnel and prints a ready-to-paste connector URL for ChatGPT, Claude.ai web, or any other browser-based MCP client.

Full technical breakdown: [ARCHITECTURE.md](./ARCHITECTURE.md).

## Supported clients

| Client | Transport | Setup |
|---|---|---|
| Claude Code (CLI + Desktop Code tab) | stdio | Automatic — `grab.init` writes `.mcp.json` / `~/.claude.json` |
| Claude Desktop (Chat tab) | stdio | Automatic — separate config, also handled |
| ChatGPT (Developer Mode, Plus/Pro/Team/Enterprise/Edu) | Streamable HTTP + tunnel | Paste the printed connector URL + token |
| Claude.ai web | Streamable HTTP + tunnel | Paste the printed connector URL + token |
| Any other MCP-compatible client | stdio or HTTP | Use whichever config the printed output gives you |

## Quickstart

```bash
# In your repo
npx grab.init

# Or scope it explicitly to a client
npx grab.init --target claude-code
npx grab.init --target browser
```

On first run you'll see something like:

```
✔ Indexed 1,204 files (312 symbols/sec, 2 syntax errors found)
✔ Registered with Claude Code (.mcp.json updated)
✔ Tunnel open: https://random-words-1234.trycloudflare.com/mcp
  Token: 8f2a1c9e...  (paste both into ChatGPT → Settings → Connectors → Custom)
```

## Why this exists / why not just paste files into ChatGPT?

See the [use-case notes in ARCHITECTURE.md](./ARCHITECTURE.md#why-this-exists) — short version: browser-based chat clients still have no native "point me at a local folder" feature, and that gap is the actual reason this project is worth shipping, more so than the IDE-agent integration.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Adding support for a new language grammar or a new client target are both good first PRs.

## License

MIT — see [LICENSE](./LICENSE).
