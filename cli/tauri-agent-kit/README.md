# tauri-agent-kit

Independent, unofficial command-line diagnostics and automation for Tauri 2 on Windows.

This application is maintained inside [Firzus/agent-skills](https://github.com/Firzus/agent-skills)
at `cli/tauri-agent-kit/`. It is not an installable agent skill. Run the build,
test, and packaging commands below from this directory.

Each CLI command connects to the running application, prints JSON and exits. The Rust plugin addresses the application's own WebView2 controllers over authenticated local named pipes. No Chrome instance, remote-debugging port, or frontend framework is required.

## Requirements

- Windows x64 with WebView2 Evergreen.
- Tauri 2.12.4 or a later 2.12 patch. The current implementation uses Tauri's `unstable` feature for child-WebView inventory.
- Node 22 or newer, pnpm 10.33.2, and Vite+ 0.3.2.
- Rust/Cargo and the Windows C++ build tools.

Version 0.1.0-alpha.3 is a public alpha published on npm and crates.io. APIs may change before 1.0.

## Build and test

```powershell
vp install
vp pack
vp check
vp test
cargo test -p tauri-plugin-agent-kit --lib --locked
cargo clippy --workspace --all-targets --locked -- -D warnings
cargo build -p agent-kit-fixture --locked
vp run test:live
vp run test:security
```

`vp pack` packages the CLI and instrumentation libraries. The fixture uses static HTML rather than a frontend build tool. Set `AGENT_KIT_SKIP_NATIVE=1` to leave out the native-input phase of `test:live` when the desktop is in use. `test:live` launches only its own fixture process, exercises it through the packed CLI, writes evidence under `artifacts/`, and stops that process in `finally`. It never starts a game or launcher.

## Integrate an application

Add the plugin dependency to the application's Cargo manifest:

```toml
[dependencies]
tauri-plugin-agent-kit = "=0.1.0-alpha.3"
```

Register the plugin before the application runs:

```rust
.plugin(tauri_plugin_agent_kit::init(tauri_plugin_agent_kit::Config {
    enabled: std::env::var_os("TAURI_AGENT_KIT").is_some(),
    advanced: std::env::var_os("TAURI_AGENT_KIT_ADVANCED").is_some(),
}))
```

Start the application using its normal launch command with `TAURI_AGENT_KIT=1`. Release builds do not start the bridge even when enabled. Preserve existing application launch/elevation rules.

Run the CLI from any shell. It needs no agent or client configuration, and 0.1.0-alpha.3 also works with the alpha.1 and alpha.2 plugins:

```powershell
npx --yes tauri-agent-kit@0.1.0-alpha.3 list-instances
npx --yes tauri-agent-kit@0.1.0-alpha.3 snapshot --instance-id <uuid> --webview-id main
npx --yes tauri-agent-kit@0.1.0-alpha.3 click --instance-id <uuid> --webview-id main --reference <reference>
```

`--help` lists the commands and `<command> --help` their options. Results are JSON on stdout and errors go to stderr. Exit code 0 means done, 1 a failed command, 2 wrong usage. `--text-file`, `--expression-file` and `--args-file` read a value from a file, or from stdin with `-`, which avoids shell quoting and keeps the value out of the process list.

The shell must inherit `LOCALAPPDATA`. Advanced commands additionally require `--advanced` on each call and the application's `advanced: true` setting. Treat this as privileged code execution inside the selected WebView, not a sandbox.

Versions up to `0.1.0-alpha.2` were an MCP server. When you update, delete the `tauri-agent-kit` entry from the MCP client configuration.

## Workflow

1. `list-instances`: choose the intended process and instance UUID.
2. `list-targets`: choose a `webviewId` or `windowId`; never select by title.
3. `diagnose`: inspect native visibility and bounded JavaScript readiness.
4. `snapshot`: obtain element references from the top-level document.
5. Perform one action, then take a fresh snapshot and verify the result.
6. `screenshot`: open the PNG at the printed `path` to inspect actual WebView pixels, not a DOM reconstruction.

Each new snapshot invalidates earlier references. Detached elements, changed semantics, moved or resized targets and occlusion are rejected before dispatch; unrelated DOM animations do not invalidate all controls. Actions do not automatically assert their own success. `type-text` inserts literal single-line text without pressing Enter. Use `press-key` separately to submit.

## Commands

| Commands                                    | Purpose                                                                      |
| ------------------------------------------- | ---------------------------------------------------------------------------- |
| `list-instances`, `list-targets`            | Authenticated discovery and exact target identity                            |
| `diagnose`                                  | Rust responsiveness, native visibility/focus/DPI, bounded document readiness |
| `snapshot`, `screenshot`                    | DOM controls/text and native WebView viewport pixels                         |
| `click`, `type-text`, `press-key`, `scroll` | WebView interactions; explicit Windows mode for click/text/key               |
| `set-zoom`, `focus-window`                  | Explicit controller zoom and native focus requests                           |
| `get-logs`, `get-ipc-calls`                 | Bounded metadata records with source and cursor                              |
| `evaluate-js`, `invoke-command`             | Optional privileged commands, disabled by default                            |

## Optional IPC instrumentation

Grant `agent-kit:allow-record-ipc` only to the WebViews that will report IPC diagnostics. Install `tauri-agent-kit-instrumentation@0.1.0-alpha.3` and import `instrumentInvoke` from `tauri-agent-kit-instrumentation` and wrap the application's existing `invoke` function. The wrapper preserves arguments, results and failures; reporting failures do not change the application result.

Only command name, duration, outcome and WebView identity are recorded. Payloads and results are not collected. This does not intercept calls made through other wrappers and is not a complete command registry.

Rust consumers can feed the managed `Arc<Diagnostics>` using `push`, or attach `Diagnostics` as a `tracing::Layer` in their own subscriber. The plugin never installs a global logger. The built-in console observer records event metadata, not console argument values; the tracing layer similarly omits event fields. Explicit `push` callers are responsible for redacting their data.

## Limits

- Windows is the only implemented backend. No promise of Tauri 2.0.x or other OS compatibility.
- DOM snapshots cover the top-level document; iframe traversal, shadow roots, storage, cookies, drag-and-drop and navigation tools are not implemented.
- Screenshots show the WebView viewport, including its transparency, not the final Windows desktop composition.
- Windows input requires the target already in the foreground. Focus stealing, UIPI, transparency and occlusion can cause a safe rejection. No automatic elevation is attempted.
- A timeout or cancellation may follow an already dispatched action. Never automatically retry a write.
- A force-killed app can leave a stale manifest. Discovery probes and ignores unavailable endpoints; it does not delete someone else's files.

See [security](docs/security.md), [competitor audit](docs/competitor-audit.md), and [validation](docs/validation.md).

See [contributing](CONTRIBUTING.md), [troubleshooting](docs/troubleshooting.md), [release procedure](docs/releasing.md), and [fixture demonstration](docs/demo.md).
