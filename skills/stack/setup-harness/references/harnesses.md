# Native destinations

Read the sections of the selected harnesses, of any other harness whose file you
propose to change, and of those named under their **Also read by**. What a client is
seen to load wins over its section; otherwise its current official documentation
does.

## Codex

The app, the IDE extension, and the CLI share one destination per Codex home.

- **Destination:** `<codex-home>/AGENTS.md`, where the Codex home is `CODEX_HOME`
  or, by default, `~/.codex`.
- **Inspect:**
  - `AGENTS.override.md` in the same folder: when it is not empty, Codex reads it
    instead of `AGENTS.md`.
  - `config.toml`, the `<name>.config.toml` profiles beside it, which share this
    destination, and any launch override: `model_instructions_file` and
    `developer_instructions` can contradict the policy. `project_doc_max_bytes`
    (32 KiB by default) caps the instructions loaded; the documentation does not
    say whether the global file counts, so report a file above half of it.
- **Verify:** start `codex -c log_dir=<temporary folder>` and look for the file in
  that folder's `codex-tui.log`. Without the CLI, loading stays unverified.

Sources: [instruction discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md),
[configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference),
[environment variables](https://learn.chatgpt.com/docs/config-file/environment-variables).

## Grok Build (formerly Cursor)

The desktop app and the terminal client have separate destinations. Ask which one
the user works in.

### Desktop app

- **Destination:** User Rules, in **Customize > Rules**. They belong to the
  account, so a change reaches every machine signed in to it.
- **Inspect:** the current User Rules, through UI access or text the user
  supplies; the Team Rules shown beside them, which take precedence; and the files
  in `~/.cursor/rules`. The documentation does not say when those files load, so do
  not install the policy there.
- **Verify:** **Customize > Rules** shows that the rule is saved, not that a
  session loaded it, so loading stays unverified.

### Terminal client

- **Destination:** `<grok-home>/AGENTS.md`, where the Grok home is `GROK_HOME` or,
  by default, `~/.grok`.
- **Inspect:** the Grok home, `~/.claude`, and `~/.cursor`. It loads every
  `AGENTS.md`, `Agents.md`, `AGENT.md`, `CLAUDE.md`, `Claude.md`, and
  `CLAUDE.local.md` found there, together.
  The last two folders can be turned off by an environment variable, by `agents`
  under `[compat.claude]` or `[compat.cursor]` in `config.toml`, or remotely:
  `grok inspect` shows the resulting state.
- **Verify:** `grok inspect`, run from the shell, lists each loaded file.

Sources: [desktop rules](https://docs.grok.com/build/agents-window/rules),
[where rules are stored](https://docs.grok.com/build/agents-window/help/customization/rules),
[terminal rules](https://docs.grok.com/build/features/project-rules), and the user
guide the terminal client installs in `~/.grok/docs/user-guide/`.

## Claude Code

- **Destination:** `CLAUDE.md`, with that exact casing, in the profile's
  configuration directory: `CLAUDE_CONFIG_DIR` or, by default, `~/.claude`.
- **Inspect:**
  - `rules/` in the same directory, and the files `CLAUDE.md` imports.
  - For a profile outside `~/.claude`, `~/.claude/CLAUDE.md` too: in projects under
    the home directory, Claude Code also loads it, as a project file (observed, not
    documented).
  - Settings: `claudeMdExcludes` can skip the file, and under `pluginConfigs`,
    `instructionFiles` set to `managed-only` does. So does the environment variable
    `CLAUDE_CODE_DISABLE_CLAUDE_MDS`.
- **Also read by:** for `~/.claude/CLAUDE.md` only, the other Claude Code profiles,
  as above; OpenCode, when it has no global `AGENTS.md`; and the Grok Build terminal
  client, beside its own file.
- **Verify:** in a fresh session, `/context all` lists the file under **Memory files**.

Sources: [instruction locations and loading](https://code.claude.com/docs/en/memory),
[environment variables](https://code.claude.com/docs/en/env-vars).

## OpenCode

- **Destination:** `~/.config/opencode/AGENTS.md`. With the CLI,
  `opencode debug paths config` confirms the folder.
- **Inspect:**
  - `~/.claude/CLAUDE.md`, which OpenCode reads only while the destination does
    not exist. Creating the destination stops that, so tell the user which of its
    instructions OpenCode would lose. `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT` or
    `OPENCODE_DISABLE_CLAUDE_CODE` also stops it.
  - The `instructions` array of the global `opencode.json` or `opencode.jsonc`,
    which can load a second copy.
- **Verify:** the documentation names no list of loaded files, so loading stays
  unverified.

Sources: [instructions](https://opencode.ai/docs/instructions/),
[configuration](https://opencode.ai/docs/config/),
[CLI](https://opencode.ai/docs/cli/).

## Antigravity

The app, the IDE, and the CLI share one destination.

- **Destination:** `~/.gemini/AGENTS.md`, without frontmatter. Not
  `~/.gemini/GEMINI.md`, which Gemini CLI also reads.
- **Inspect:** `~/.gemini/GEMINI.md`, `~/.gemini/config/AGENTS.md`,
  `~/.gemini/config/GEMINI.md`, and `~/.gemini/config/rules/*.md`, which load in
  addition to the destination (the IDE skips the two standalone files in
  `config/`); the rules of plugins in `~/.gemini/config/plugins/`, for the CLI; the
  files these include with `@[label](path)`; and `~/.gemini/config/rules.json`, which
  can add or hide rules.
- **Limits:** a file is cut beyond 24,000 bytes, includes counted. All global and
  always-on rules share 20,000 tokens; beyond that, some are replaced by pointers
  to their files. Report a proposal that comes close to either limit.
- **Verify:** in the app, **Customizations > Installed > Skills & Rules**, filtered
  on **Rules**, where the **Global** badge of a `user_global` entry shows its path;
  in the IDE, **Customizations > Rules**; in the CLI, `/context` lists system files by
  path. Where the file is not listed, loading stays unverified.

Sources: [rules](https://antigravity.google/docs/rules),
[customization discovery](https://antigravity.google/docs/customization-discovery),
[`/context`](https://antigravity.google/docs/cli/commands/context/),
[Gemini CLI migration](https://antigravity.google/docs/cli/gcli-migration/).
