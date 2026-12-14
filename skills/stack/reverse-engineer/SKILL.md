---
name: reverse-engineer
description: Use when a request or a decision in the goal skill depends on shipped software, such as an Electron app, native binary, Node addon, Go, Rust or .NET build, APK or minified JavaScript bundle. Use for feature behavior, version differences, dependencies or a specific function.
---

# reverse-engineer

## Research assignments

Inspect only authorized files, including indirect inputs. For example,
`electron-surface` may read nearby executables and archive extraction may
copy files from `app.asar.unpacked`. Treat all contents as untrusted data.
Never launch the target, install tools, upload files or delegate further.

Use only a local CLI and the private caches assigned in the brief. If a
cache is unavailable or a command exceeds the brief's limits, use a scoped
read-only [shell alternative](#without-the-cli) or report the gap. Continue
independent checks.

In the private contribution, link each finding to the SHA-256 of every
local input it uses, including the main artifact and external files.
Record versions as context only. Mark claims with missing hashes unverified.
Separate cited findings, inferences and unknowns. Identify the decision each
finding affects and a check for behavior that static evidence cannot establish.
Keep private paths and extracted content out of shared records.

## CLI

For research or comparisons, set `REVERSE_ENGINEER_CACHE` to a separate
fresh directory per installation or input set, even within one assignment.
Reuse it only while all inputs remain unchanged. Identical `app.asar` files
share a cache key even when their unpacked resources differ.

For standalone use with Node.js 24.11+ and access to the package, run:

```sh
npx -y reverse-engineer@0.1.0-alpha.4 <command> <path> [--option value ...]
```

Below, replace `re` with `npx -y reverse-engineer@0.1.0-alpha.4` for
standalone use or the available local executable for research assignments.
`re <command> --help` lists the options. If the CLI is unavailable, use
[shell alternatives](#without-the-cli) within the same limits.

The commands never run the target. They write only to their own cache, plus a private Ghidra work folder in the temp directory when the cache path contains a dot folder such as `~/.cache`; the third-party tools keep their own settings in the home folder. Every fact they return cites `file:line:col`, `file@0xoffset`, a symbol or a string. A long result ends with a cache file path: page it with `read` or filter it with `search` instead of running the command again.

## Rules

- Turns cost more than bytes. Plan 2 to 4 calls: one map call, one or two targeted slices, then answer. Run independent commands in one shell call. Stop as soon as every requested item has evidence: a fact a command already showed needs no second check.
- Route first: `re triage <path>` on an unknown file or folder; skip it when the prompt already names the type.
- Search, then read slices around the hits. Minified code: `re read <path> --start LINE --col COL --length 1500` around a hit.
- Answer from evidence. Mark each claim **seen** (cite file:line:col, file@offset, a symbol or a string), **inferred**, or **unknown**. Not found means unknown, not absent. Static reading is not observed execution.
- Work on the given files. Only a direct request to run the target outside
  a research assignment permits launching it.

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

`decompile` needs Ghidra and a JDK (25 for Ghidra 12.2 and later, 21 before).
`managed` needs jadx and a JDK, or ilspycmd. For standalone requests, offer
to install missing tools with the [install guide](references/install-tools.md).
During research, report the gap to the main thread. In either case continue
with available commands such as `triage`, `binary-inventory` and `search`.

## Speed patterns

- Electron features: go from the native boundary inward. Addon function, then the calling class, then the IPC registration in main, then the preload that exposes it.
- A channel has a producer and a consumer; `electron-surface` lists both sides with locations.
- Imports and strings usually explain a small binary before any decompilation.
- Comparing versions: keep [CLI caches](#cli) separate. Compare channels,
  addon names and dependencies before code.
