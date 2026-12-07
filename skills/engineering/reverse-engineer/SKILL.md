---
name: reverse-engineer
description: Reverse engineer shipped software quickly with compact, cited evidence. Covers Electron/asar apps, native PE/ELF/Mach-O binaries and Node addons, Go/Rust/.NET binaries, APKs and minified JS bundles. Use to explain how a feature works, trace IPC channels and native calls, extract versions and dependencies, or decompile one function.
---

# reverse-engineer

Run the `reverse-engineer` CLI from the shell (Node.js 24.11+; nothing to install):

```sh
npx -y reverse-engineer@0.1.0-alpha.4 <command> <path> [--option value ...]
```

Below, `re` stands for `npx -y reverse-engineer@0.1.0-alpha.4`: write it out in each call. `re <command> --help` lists the options. Without Node.js or network access, use [Without the CLI](#without-the-cli).

The commands never run the target. They write only to their own cache, plus a private Ghidra work folder in the temp directory when the cache path contains a dot folder such as `~/.cache`; the third-party tools keep their own settings in the home folder. Every fact they return cites `file:line:col`, `file@0xoffset`, a symbol or a string. A long result ends with a cache file path: page it with `read` or filter it with `search` instead of running the command again.

## Rules

- Turns cost more than bytes. Plan 2 to 4 calls: one map call, one or two targeted slices, then answer. Run independent commands in one shell call. Stop as soon as every requested item has evidence: a fact a command already showed needs no second check.
- Route first: `re triage <path>` on an unknown file or folder; skip it when the prompt already names the type.
- Search, then read slices around the hits. Minified code: `re read <path> --start LINE --col COL --length 1500` around a hit.
- Answer from evidence. Mark each claim **seen** (cite file:line:col, file@offset, a symbol or a string), **inferred**, or **unknown**. Not found means unknown, not absent. Static reading is not observed execution.
- Work on the given files. Never launch the target unless the user asks.

## First move

| Target | Run | Then |
|---|---|---|
| Electron app: app dir, `resources/`, or `app.asar` | `re electron-surface <path> --focus word,synonym` | usually answer; else one `read` at a cited location |
| Unknown file or folder | `re triage <path>` | follow its `next:` line |
| JS bundle or any source tree | `re search <path> --pattern TEXT` (`--regex`, `--glob '*.js'`) | `re read <path> --start LINE --col COL` |
| Native binary or `.node` addon | `re binary-inventory <path>` | `re binary-inventory <path> --part strings --filter REGEX`; `decompile` for logic |
| Go or Rust binary | `re buildinfo <path> --filter DEP` | nothing else for versions |
| Logic inside native code | `re decompile <path> --containing STRING` | `re decompile <path> --function ADDRESS` |
| .NET assembly, APK, DEX, JAR | `re managed <path>` | `re managed <path> --type Name` or `re search <root> --pattern TEXT` |

Command notes:
- Quote values with single quotes. On Windows, run `npx`, not `npx.cmd`, which lets `cmd` interpret the arguments. When a value contains `"`, starts with `/` or is copied from the target, pass it through stdin or a file instead, because shells alter or run parts of it: `--pattern-file -`, `--filter-file -` or `--containing-file -`.

```sh
re search <path> --pattern-file - <<'EOF'
"/api/v1"
EOF
```

  In PowerShell: `'"/api/v1"' | re search <path> --pattern-file -`. Windows PowerShell 5.1 turns non-ASCII characters on stdin into `?`: there, write the value to a file (`'café' > p.txt`) and pass `--pattern-file p.txt`.
- `search` does not look inside `.asar` files of a folder; it names them, so search each one by its path. Exit code 1 means the command failed, for example on an unsupported file; `0 matches` exits 0.
- `electron-surface`: `--focus` filters IPC channels and lists matching identifiers in main and preload code, classes first with their method names. Give two or three short stems from the question and their synonyms, comma-separated (`audio,microphone,mic`). The addon section lists names that the addon contains and that JS calls: the JS to native boundary. IPC is grouped by call site, including app wrappers; the listen/send role is inferred from the callee name. Hash mismatches on unpacked `.node` files are common (signed after packaging): report them as unverified, not as tampering.
- `binary-inventory`: the summary shows imports per library (the capability map), exports, the JS-visible names of a Node addon, and notable strings with offsets.
- `decompile`: the first call runs a Ghidra analysis (about a minute for 1 MB) and caches every function. Give that first call a 10-minute shell timeout or run it in the background: a call stopped early starts the analysis again. The same applies to the first `managed` call on a large file. Later calls are instant. `--containing` maps a string to the functions that use it. Decompiled code is inferred structure: name what it calls (APIs, constants, strings).

## Without the CLI

Use the shell (batch independent probes in one call with `echo '--- name'` markers and cap output with `head`):

| Need | Windows (Git Bash or PowerShell) | macOS / Linux |
|---|---|---|
| Extract asar | `npx -y @electron/asar extract app.asar X` | same |
| Search extracted code | `rg -uu -o '.{0,150}NEEDLE.{0,150}' X --glob '!node_modules'` | same |
| Strings of a binary | `rg -a -o '[ -~]{6,}' F` | `strings -a -n 6 F` |
| Imports, exports | `dumpbin /imports /exports F` (Visual Studio) | `otool -L`, `nm -gU`, `nm -u`; `readelf -dW`, `nm -D` |
| Go build info | `go version -m F`; without Go, the `rg` line below | same |
| Decompile | Ghidra `analyzeHeadless` with a post script that exports C, such as `cli/reverse-engineer/ghidra/ExportDecompiled.java` of https://github.com/Firzus/agent-skills | same, or `r2 -qc 'aaa; pdc @ sym.X' F` |
| .NET / APK | `ilspycmd -p -o X F` / `jadx -d X a.apk`, then search | same |

```sh
rg -a -o '(path|mod|dep)\t[^\t]+\t?[^\t]*' F   # Go build info without Go
```

Tools installed per user (see below) are not on `PATH`: call them by full path, such as `<tools root>/jadx/bin/jadx` or `<tools root>/ghidra_*/support/analyzeHeadless`, with `JAVA_HOME` set to `<tools root>/jdk-*` (macOS: its `Contents/Home`).

## Missing third-party tools

`decompile` needs Ghidra and a JDK (25 for Ghidra 12.2 and later, 21 before); `managed` needs jadx and a JDK, or ilspycmd. When one of them reports a missing tool, or the shell route needs one, offer to install it with [references/install-tools.md](references/install-tools.md) (latest releases, hash-checked, per-user, no admin rights, no restart), and meanwhile keep going with `triage`, `binary-inventory` and `search`.

## Speed patterns

- Electron features: go from the native boundary inward. Addon function, then the calling class, then the IPC registration in main, then the preload that exposes it.
- A channel has a producer and a consumer; `electron-surface` lists both sides with locations.
- Imports and strings usually explain a small binary before any decompilation.
- Comparing versions: diff inventories (channels, addon names, dependencies) before code.
