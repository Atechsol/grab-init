# Roadmap

Four phases. Each one ships something usable on its own — you're never blocked waiting for the whole system before getting signal.

---

## Phase 1 — Core indexer + stdio

**Goal:** validate that the indexing itself is good, using Claude Code as the cheapest possible testbed (no tunnel, no auth, no networking to debug).

- [ ] Repo scaffold: `package.json`, TypeScript config, `bin/grab.js` entry point
- [ ] Integrate `tree-sitter-language-pack`; parse a file, walk the tree
- [ ] Symbol extraction: functions, classes, exports, with file + line range
- [ ] Tag any symbol whose subtree contains an `ERROR` node (`has_syntax_error: true`)
- [ ] Import/export statement parsing → basic cross-file graph
- [ ] SQLite storage layer (`symbols`, `imports`, `files` tables + FTS5 fallback)
- [ ] Incremental re-indexing via `chokidar` + content hashing
- [ ] MCP tool layer: `search_symbol`, `read_file`, `list_syntax_errors`
- [ ] `StdioServerTransport` entry point
- [ ] Manual registration test: `claude mcp add` against a real repo, confirm tools appear in `/mcp`

**Definition of done:** you can run the indexer against a real, messy repo (some syntax errors, multiple languages), point Claude Code at it, and get accurate symbol lookups back.

---

## Phase 2 — Streamable HTTP transport (still local)

**Goal:** prove the transport-agnostic design works before adding networking complexity.

- [ ] Express server wrapping the same `McpServer` instance from Phase 1
- [ ] Mount `StreamableHTTPServerTransport` at `/mcp`
- [ ] Test locally with the MCP Inspector or raw `curl` — no tunnel yet
- [ ] Confirm identical tool behavior across both transports (same server, same answers)

**Definition of done:** the exact same tool logic answers correctly whether called via stdio or via local HTTP.

---

## Phase 3 — Tunnel + browser clients

**Goal:** this is the actual product. Everything before this phase was preparation.

- [ ] Spawn `cloudflared tunnel --url http://localhost:<port>` as a child process
- [ ] Parse the generated `*.trycloudflare.com` URL from its output
- [ ] Generate a random bearer token; add auth middleware to the HTTP server
- [ ] Print a single paste-ready block: URL + token
- [ ] End-to-end test: paste into ChatGPT (Developer Mode → Connectors → Custom) and confirm tool calls work
- [ ] End-to-end test: same for Claude.ai web connectors
- [ ] Document the exact click-path for both, screenshots if useful

**Definition of done:** a user with no prior MCP experience can run one command and be querying their codebase from ChatGPT.com within two minutes.

---

## Phase 4 — Polish

**Goal:** remove remaining friction; make the local-client path as smooth as the browser path.

- [ ] Auto-detect Claude Code's config (`.mcp.json` / `~/.claude.json`) and write the entry automatically
- [ ] Auto-detect Claude Desktop's Chat tab config (`claude_desktop_config.json`) as a separate, optional registration
- [ ] `grab.init --check` — repo-wide syntax error report, no chat client needed
- [ ] Optional SCIP pass: integrate `scip-typescript` first, merge into the same SQLite store
- [ ] Optional named tunnel support for a stable, non-rotating URL
- [ ] `find_references` tool, once the import graph or SCIP data supports it reliably
- [ ] README badges, examples repo, basic CI (lint + a smoke test against a fixture repo)

**Definition of done:** first-run experience requires zero manual config editing for any supported client, and repeat runs only re-index what changed.

---

## Explicitly out of scope for v1

- Multi-user / team-shared indexes (single local user only)
- OAuth for the tunnel path (bearer token is enough for personal use; revisit if this ships beyond solo use)
- Full LSP-based semantic layer (SCIP is the chosen path if/when deeper semantics are needed)
- Non-Cloudflare tunnel providers (ngrok etc.) — add only if a real limitation with Cloudflare quick tunnels shows up in practice
