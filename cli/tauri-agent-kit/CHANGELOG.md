# Changelog

## 0.1.0-alpha.3

- **Breaking:** the npm package is now a command-line tool. Each MCP tool is a command (`list_instances` becomes `list-instances`), and the MCP server is removed.
- `screenshot` writes a PNG file and prints its path.
- `--text-file`, `--expression-file` and `--args-file` read values from a file or stdin.
- `evaluate-js` and `invoke-command` need `--advanced` on each call, besides the application's setting.
- No longer published to the MCP Registry. Source moved from `mcp/` to `cli/` in `Firzus/agent-skills`.

The Rust plugin and the instrumentation package have no functional change.

## 0.1.0-alpha.2 — 2026-10-23

- Source moved from `tools/` to `mcp/` in `Firzus/agent-skills`; package links point to the new location.
- Published automatically by GitHub Actions with npm and crates.io trusted publishing.

No functional change.

## 0.1.0-alpha.1 — 2026-10-15

- MCP v2 stdio server and authenticated debug-only Windows named-pipe plugin.
- Exact instance and WebView targeting, DOM snapshots and native viewport screenshots.
- WebView actions, explicit Windows input, zoom and bounded readiness diagnostics.
- Payload-free optional IPC instrumentation and bounded Rust/console metadata.
- Generic fixture, live MCP tests and cancellation/authentication regression checks.

Windows x64 and Tauri 2.12 only. APIs may change before 1.0. No cross-platform or stable-release claim.
