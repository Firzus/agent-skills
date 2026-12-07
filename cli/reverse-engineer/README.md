# reverse-engineer CLI

The read-only command-line tool behind the [reverse-engineer](../../skills/engineering/reverse-engineer/SKILL.md) skill. The skill is the agent-facing entry point; this CLI replaces the commands that are missing or fragile on a given platform (`otool`, `strings`, `jq`, `go version -m`, asar extraction) with TypeScript parsers, and answers in at most 8 KB with citable locations. The skill runs it with `npx`: nothing to register with the agent.

## Commands

| Command            | What it returns                                                                                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `triage`           | Format by magic bytes, architecture, size, SHA-256, markers (Go, Rust, Electron fuses, N-API, packers) and the next command                                                                                |
| `electron-surface` | Cached asar extraction, `main`, preloads and `exposeInMainWorld` keys, `.node` addons and the addon names called from JS, IPC channels grouped by call site (app wrappers included), fuses, asar integrity |
| `search`           | Bounded search in a tree, a `.asar` or one file (hidden folders included), with `file:line:col` or `file@offset` and a short excerpt                                                                       |
| `read`             | Line ranges, a column window for minified code (instead of reformatting it), hexdumps                                                                                                                      |
| `binary-inventory` | PE, ELF and Mach-O sections, libraries and imports, exports, Node addon names, ASCII and UTF-16 strings, PE resources                                                                                      |
| `buildinfo`        | Go build info (toolchain, main package, module, settings, dependencies) and Rust cargo-auditable packages                                                                                                  |
| `decompile`        | Ghidra headless, cached per file: list functions, map a string to the functions that use it, return one function's C                                                                                       |
| `managed`          | .NET (via `ilspycmd`) and APK/DEX/JAR (via `jadx`): decompile once, summarize, return one type                                                                                                             |

`reverse-engineer <command> --help` documents each option. Results go to stdout, errors to stderr; exit code 0 means done, 1 a failed command, 2 wrong usage. `--pattern-file`, `--filter-file` and `--containing-file` read a value from a file, or from stdin with `-`, which avoids shell quoting.

Design rules:

- **Compact by default.** Each answer stays under `REVERSE_ENGINEER_MAX_BYTES` (8192). Longer output is written to the cache, and the answer ends with its path, so `read` and `search` can page through it.
- **Cited facts.** Every location is `file:line:col`, `file@0xoffset`, a symbol or a string.
- **No blocking on common cases.** A `.node` file signed after packaging shows up as an unverified hash, not as an error. Malformed or hostile binaries degrade to partial results instead of hanging.
- **Read-only.** The commands never run the target. They write only to their cache: `%LOCALAPPDATA%\reverse-engineer\cache`, `~/Library/Caches/reverse-engineer`, or `$XDG_CACHE_HOME/reverse-engineer` (override with `REVERSE_ENGINEER_CACHE`). Exceptions: Ghidra refuses project paths with a dot folder, so with such a cache path (the Linux default `~/.cache`) its projects go to a private per-user folder in the temp directory; when the cache path contains a space, Ghidra keeps its settings in the home folder; jadx and the .NET SDK may write their own settings there on first use.
- **Cache by SHA-256.** An extraction or an analysis is reused. Commands that need the same one at the same time wait for the first instead of repeating it.

## Use

Requirements: Node.js 24.11 or later. Optional: Ghidra 11+ for `decompile`, with JDK 25 (JDK 21 is enough before Ghidra 12.2), `ilspycmd` (.NET 10 SDK) and `jadx` (JDK 21+) for `managed`. The agent can install them with the skill's [install guide](../../skills/engineering/reverse-engineer/references/install-tools.md): official releases go into a per-user tools root (`%LOCALAPPDATA%\reverse-engineer\tools`, `~/Library/Application Support/reverse-engineer/tools`, or `$XDG_DATA_HOME/reverse-engineer/tools`; override with `REVERSE_ENGINEER_TOOLS`), without admin rights or a `PATH` change. The commands look there first, then on `PATH`, `GHIDRA_INSTALL_DIR` and the usual install folders.

The package is published to npm as an alpha prerelease, [`reverse-engineer`](https://www.npmjs.com/package/reverse-engineer). Pin the exact version:

```sh
npx -y reverse-engineer@0.1.0-alpha.4 triage ./some.exe
npx -y reverse-engineer@0.1.0-alpha.4 electron-surface "C:\Program Files\App" --focus audio,microphone
```

To run an unreleased build from a clone, run the [Develop](#develop) commands, then `node <checkout>/cli/reverse-engineer/dist/cli.mjs <command> <path>`.

Versions up to `0.1.0-alpha.2` also contained an MCP server (`reverse-engineer mcp`). It was removed in `0.1.0-alpha.3`: delete the `reverse-engineer` entry from the agent's MCP configuration when you update.

Install the skill with `npx skills add Firzus/agent-skills --skill reverse-engineer`.

## Develop

The toolchain is [Vite+](https://viteplus.dev) (`vite-plus`, local dev dependency). `.github/workflows/reverse-engineer-check.yml` runs the same checks on Windows, macOS and Linux:

```sh
npm install
npx vp check    # format, lint, type check
npx vp test     # unit tests on synthetic and hostile fixtures
npx vp pack     # bundle dist/cli.mjs, a single file with no runtime dependency
```

Tests against real targets are opt-in: set `RE_TARGETS` (a folder with `app.asar`, `app.asar.unpacked/` and `gh.exe`), `RE_NOTION_DIR` (an installed Notion app), `RE_GHIDRA=1`, `RE_DOTNET_DLL`, or `RE_APK`.

## Release

`.github/workflows/reverse-engineer-publish.yml` publishes to npm. Merging a version change to `main` publishes it, so treat the merge as the release decision. In the release pull request:

1. Set the same version in `package.json`, `package-lock.json`, the pinned commands above and in the skill's `SKILL.md`; a unit test checks them. When `vp pack` reports a new bundled dependency, add its license to `THIRD_PARTY_NOTICES.md`.
2. Run the [Develop](#develop) checks, then `npm pack` (it rebuilds `dist/`) and inspect the tarball: `LICENSE`, `README.md`, `THIRD_PARTY_NOTICES.md`, `dist/cli.mjs`, `ghidra/ExportDecompiled.java`, `package.json`.

The workflow stops when the version is already on npm. Otherwise it runs the check workflow, builds the tarball in a job without publishing rights, then publishes in the `release` environment, from a job that runs no project or dependency code. npm uses trusted publishing, with a prerelease published under its own dist-tag (`alpha`), never `latest`. A last job runs the published `--version`. When a run fails, fix the cause and use **Re-run all jobs** on that run: the publication step rechecks npm and skips a version that already exists. Never overwrite or unpublish a version to hide a failed release; publish a new one.

npm must trust the workflow before the first automated release: in the `reverse-engineer` package settings, add a GitHub Actions trusted publisher with user `Firzus`, repository `agent-skills`, workflow `reverse-engineer-publish.yml` and environment `release`.

## Benchmark

`bench/` adapts the harness from [leanrea](https://github.com/aicodeking/leanrea) to Windows and compares four arms: no skill, leanrea, REA (MCP and skill), and this tool. See [bench/BENCHMARK.md](bench/BENCHMARK.md) for the method, the results and their limits.

## License

MIT. The benchmark tasks and harness are adapted from leanrea, MIT-licensed; its notice is in [bench/LICENSE-leanrea](bench/LICENSE-leanrea). Fuse names and the Go build-info layout follow the public formats documented by Electron and the Go toolchain; no code is copied from REA.
