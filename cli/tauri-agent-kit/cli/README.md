# tauri-agent-kit

Independent, unofficial command-line diagnostics and automation for Tauri 2 development builds on Windows x64. Requires Node 22+, WebView2, and the companion `tauri-plugin-agent-kit` Rust plugin in the target application. Requires Tauri 2.12.4 or a later 2.12 patch.

```powershell
npx --yes tauri-agent-kit@0.1.0-alpha.3 --help
npx --yes tauri-agent-kit@0.1.0-alpha.3 list-instances
```

Each command prints JSON and exits. It does not launch or install the target application. Use `--advanced` only for explicitly authorized JavaScript evaluation and IPC; the application must independently enable it.

Snapshots, real WebView pixels, interactions, exact instance targeting and bounded diagnostic metadata. No remote-debugging port, telemetry or automatic elevation. Windows input requires the correct foreground window. Observe the UI after each action.

Versions up to `0.1.0-alpha.2` were an MCP server.

[Installation and security](https://github.com/Firzus/agent-skills/blob/main/cli/tauri-agent-kit/README.md#integrate-an-application). MIT licensed. Alpha software; not an official Tauri project.
