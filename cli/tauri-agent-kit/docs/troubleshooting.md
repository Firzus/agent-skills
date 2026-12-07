# Troubleshooting

| Symptom                            | Check                                                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No instances                       | Start the target in debug mode with the plugin enabled. Both processes must use the same Windows account and `LOCALAPPDATA`.                            |
| CLI cannot start                   | Verify Node 22+ and the package version, which must be 0.1.0-alpha.3 or later. Run `--help`.                                                            |
| IPC reporting denied               | Grant `agent-kit:allow-record-ipc` to the reporting WebView. Reporting is optional and does not intercept every invoke.                                 |
| Stale reference                    | Take a new snapshot. Do not reuse references after a snapshot, navigation or relevant element changes.                                                  |
| Native action rejected             | Reserve the desktop; focus the intended window. Check occlusion and process integrity levels. The CLI never elevates automatically.                     |
| Rust responds, JavaScript does not | Inspect partial `diagnose` readiness. The page may be blocked; do not automatically retry a write.                                                      |
| Screenshot differs from desktop    | CapturePreview returns WebView pixels, not native decorations or the final desktop composition.                                                         |
| Tauri dependency conflict          | This alpha requires Rust Tauri 2.12.4 or a later 2.12 patch. Align the application's Tauri stack or defer integration; other versions are not promised. |

Default diagnostics omit console arguments and IPC payloads. This is intentional. Advanced commands require `--advanced` and the application's setting and are privileged operations.
