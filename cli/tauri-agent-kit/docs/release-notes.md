# tauri-agent-kit 0.1.0-alpha.3

The npm package is now a command-line tool. This replaces the MCP server.

- Run `npx --yes tauri-agent-kit@0.1.0-alpha.3 --help`. Each former MCP tool is a command: `list_instances` becomes `list-instances`.
- Delete the `tauri-agent-kit` entry from your MCP client configuration.
- `screenshot` writes a PNG file and prints its path.
- `evaluate-js` and `invoke-command` need `--advanced` on each call, besides the application's setting.
- The Rust plugin and the instrumentation package have no functional change.

Windows x64, WebView2, Tauri 2.12 and Node 22+ only. Native input depends on foreground state; an acknowledgement is not a verified effect. APIs may change before 1.0. See the README for installation.
