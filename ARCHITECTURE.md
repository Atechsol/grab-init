# Architecture

## Overview

grab.init has four components. Three are commodity problems with good existing solutions; one — the CLI orchestrator — is the actual product.

```mermaid
flowchart TD
    A[Codebase] --> B[Tree-sitter pass\nsymbols, errors, imports]
    A --> C[SCIP pass\noptional, v2 semantic layer]
    B --> D[Index store\nSQLite: symbols + graph]
    C --> D
    D --> E[MCP tool layer\nshared business logic]
    E --> F[stdio transport]
    E --> G[Streamable HTTP transport]
    F --> H[Claude Code / Claude Desktop]
    G --> I[Tunnel\nCloudflare quick tunnel]
    I --> J[Browser & ChatGPT\nChatGPT, Claude.ai web]
```

Everything above the tunnel runs entirely on the user's machine. Nothing leaves it unless the HTTP path is explicitly opened.

---

## Component 1: Indexer

**Goal:** turn a directory of source files into a compact, queryable structure — not a raw text dump.

### Parsing layer — tree-sitter

- Uses `tree-sitter-language-pack` (300+ language grammars, downloaded on demand — keeps the base install small).
- Chosen over regex/ctags-style indexers (too inaccurate on symbol boundaries) and over LSP servers (accurate, but each language needs its own persistent process — too heavy for a lightweight CLI).
- **Error tolerance is a first-class feature, not a workaround.** Tree-sitter isolates malformed syntax into `ERROR` nodes without abandoning the rest of the file. The indexer should:
  - Extract every well-formed symbol even in a file with syntax errors elsewhere.
  - Tag any symbol whose subtree contains an `ERROR` node with `has_syntax_error: true`.
  - Never throw/crash on a broken file — skip the bad span, keep everything else.
- Fallback for languages with no available grammar: plain-text chunking (line-range blocks) indexed via SQLite FTS5, so nothing is silently unindexed — just lower fidelity.

### Structural layer — import/export graph

- Parse `import` / `require` / `export` statements via tree-sitter queries.
- Resolve module specifiers to file paths.
- Build a "who imports what from where" graph — enables cross-file "find usages" for exported symbols without a type checker.

### Semantic layer — SCIP (optional, v2)

- Not part of v1. Adds real semantic precision (type-aware go-to-definition, find-all-references) on top of the structural layer.
- Prefer **SCIP over LSP** for this: LSP is built for live editor sessions (a persistent process per language); SCIP is a batch indexer that emits a static `.scip` file once per run, which fits grab.init's "index, then query" model far better.
- Start with `scip-typescript` (TS/JS is the most common target for this project's early users). Add other language SCIP indexers opportunistically.
- Output stored as an additional table in the same SQLite database, keyed to the same symbol IDs from the tree-sitter pass.

### Storage

- SQLite, single file, lives in the repo (e.g. `.grabinit/index.db`, gitignored).
- Tables: `symbols` (name, kind, file, line range, error flag), `imports` (from, to, symbol), `files` (path, content hash, last indexed), plus an FTS5 virtual table over raw text for fallback search.
- Incremental updates: watch the tree with `chokidar`, hash file contents, re-parse only what changed.

---

## Component 2: MCP tool layer

Transport-agnostic. This is the shared business logic — it never imports Express or a stdio transport directly.

Planned tools:

| Tool | Purpose |
|---|---|
| `search_symbol` | Find a function/class/export by name, return location + signature |
| `read_file` | Return raw content of a specific file, scoped to the indexed directory |
| `list_syntax_errors` | Repo-wide list of files/symbols with tree-sitter `ERROR` nodes |
| `find_references` (v2) | Cross-file usages, from the import graph or SCIP data |
| `get_file_map` | High-level directory/module structure, for orientation on first query |

Design rule: most queries should be answered from the index alone (cheap, no file I/O). `read_file` is the deliberate escape hatch for when an agent genuinely needs to see real source — the index isn't meant to hide the codebase, just avoid dumping it by default.

---

## Component 3: Transport layer

Two thin entry files, same underlying `McpServer` instance:

```ts
// stdio — for Claude Code / Claude Desktop
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
await server.connect(new StdioServerTransport());
```

```ts
// Streamable HTTP — for browser-based clients
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
app.post('/mcp', (req, res) => transport.handleRequest(req, res, req.body));
```

Streamable HTTP is used instead of the older SSE transport — it's the current recommended transport for remote MCP servers, and it's compatible with Cloudflare's free quick tunnels (SSE is not).

---

## Component 4: CLI orchestrator (`grab.init`)

The actual product. Sequence on each run:

1. Run the indexer (incremental).
2. Start the local HTTP MCP server.
3. Register with local stdio-capable clients, if present:
   - Claude Code (CLI + Desktop Code tab): writes to `.mcp.json` / `~/.claude.json`. These two share one registry — one write covers both surfaces.
   - Claude Desktop's Chat tab: **separate registry** (`claude_desktop_config.json`), written independently. These do not share config even though they can live in the same app window.
4. If a browser/remote target is requested: spawn `cloudflared tunnel --url http://localhost:<port>`, capture the generated `*.trycloudflare.com` URL, generate a bearer token, print both as a paste-ready block.

### Client registration matrix

| Client | Config location | Transport | Shared with |
|---|---|---|---|
| Claude Code (CLI) | `~/.claude.json`, `.mcp.json` | stdio | Claude Code Desktop (Code tab) |
| Claude Desktop (Code tab) | `~/.claude.json`, `.mcp.json` | stdio | Claude Code CLI |
| Claude Desktop (Chat tab) | `claude_desktop_config.json` | stdio | Nothing else — separate registry |
| ChatGPT (Developer Mode) | Connectors UI | Streamable HTTP (remote only) | N/A |
| Claude.ai web | Connectors UI | Streamable HTTP (remote only) | N/A |

---

## Design principles

- **Lightweight over accurate-at-all-costs.** Tree-sitter over LSP for the default path; SCIP is opt-in, not required.
- **Error-tolerant by default.** A single broken file should never break indexing for the rest of the repo.
- **Language-agnostic with a graceful fallback.** Full symbol-level support where a tree-sitter grammar exists; plain-text search everywhere else.
- **Index-first, raw-on-demand.** The index answers cheap questions; `read_file` is there for when the model actually needs to see real code.
- **Local-first.** Nothing leaves the machine except through the explicit, user-initiated tunnel step. The index, the SQLite file, and the codebase itself never go anywhere else.

## Security notes

- The tunnel path is the only part of the system exposed to the internet. It must require a bearer token — MCP servers reached this way are third-party as far as the client is concerned, and nothing should assume the connection is trusted by default.
- Free Cloudflare quick tunnel URLs rotate on every run. A stable hostname requires a named tunnel with your own domain — a v2 nicety, not a v1 requirement.
- Never log or persist the bearer token outside the terminal session that generated it.

## Why this exists

The differentiated use case is narrower than "connect any codebase to any LLM." IDE-native agents (Claude Code, Cursor) already have local file access — grab.init is a nice efficiency layer there, not solving a hard problem, and tools like SymDex and lean-ctx already do this well. The part with no real substitute today is **browser-based chat clients** (ChatGPT.com, Claude.ai web) reaching a real local codebase without manual copy-paste — as of mid-2026 there is still no general "mount this local folder" feature in ChatGPT's own product. That's the actual reason to build and ship this; the stdio/IDE-agent path is worth having but is not the pitch.
