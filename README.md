# agent-skills

Start with [goal](./skills/stack/goal/SKILL.md) to turn a development
request into a result you can try. You approve the product plan. The main
thread delegates implementation, integrates the changes and shows you how
the result meets your criteria.

[![skills.sh](https://skills.sh/b/Firzus/agent-skills)](https://skills.sh/Firzus/agent-skills)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](./LICENSE)

[The stack](#the-stack) · [How it works](#how-it-works) · [Get started](#get-started) · [Choose by task](#choose-by-task) · [Requirements](#requirements) · [All skills](#all-skills) · [Contribute](#contribute)

## The stack

The [stack](./skills/stack) brings research, planning, implementation and
independent review together in the `goal` skill. In Codex CLI, select
`$goal` to start a project or `$review` for a standalone scored review.
Codex reserves `/goal` and `/review` for built-in commands. With the
Claude Code `stack` plugin, use `/stack:goal` or `/stack:review`.

```text
$goal Make saved searches open in under one second on Windows.
Keep results and sort order identical. Propose the product plan first.
```

The agent investigates existing solutions and edge cases before asking about
choices you own, such as a trade-off between speed and accuracy. It proposes
the plan in a short reply in your language. A request for a plan ends there.
Implementation requires your approval of the plan. Commits, pushes, pull
requests, merges and deployments each need your authorization.

## How it works

```mermaid
flowchart LR
    request([Your goal]) --> research[Research and product plan]
    research --> approval{Plan approved?}
    approval -->|No| wait[Wait for your decision]
    approval -->|Yes| build[Child threads implement and test]
    build --> verify[Main thread integrates and verifies]
    verify --> review{Independent review}
    review -->|Corrections| build
    review -->|Passed| show([Milestone demonstration])
    show -->|More milestones| build
```

- **Research.** When a goal depends on how shipped software works,
  [reverse-engineer](./skills/stack/reverse-engineer/SKILL.md) examines the
  relevant files without running the software. The agent records file hashes,
  cites each finding and flags what still needs testing.
- **Implementation.** The main thread assigns all implementation, including
  tests and corrections, to T3 Code child threads. Independent tasks can run
  in parallel within host limits. A child reproduces the failure or starts
  with a failing test where possible. The main thread checks the combined
  result and leaves work pending if it cannot delegate it.
- **Review.** The [review](./skills/stack/review/SKILL.md) skill covers
  significant changes, batches of small changes and every integrated milestone.
  Independent judges each score the same initial result. After corrections
  within that comparison, only judges below the threshold (8/10 by default)
  score again. Each retained score identifies the version its judge examined.
  Every judge must meet the threshold, the current result must pass all
  required checks and every blocker must be resolved.
- **Resume.** Continue across milestones in one session or start a new one
  with the `goal` skill and the project ID or checkpoint. Local records live under
  `~/.firzus/goal-loop/projects/`. There is no background scheduler.
  With your permission the agent syncs projects, milestones, documents and
  issues to Linear without posting project updates.

Replies and reports use the conversation language. Code, comments, test names,
Git text and Linear content use English. Product text keeps its intended language.

## Get started

You need Node.js and npm for the installer. Check the
[delegation and review requirements](#requirements) for your host.
Run this command in your project and choose your agent and destination.
Add `-g` to install globally.

```bash
npx skills add Firzus/agent-skills --skill goal review setup-models research reverse-engineer interview debug
```

Try the [example](#the-stack). It runs without `setup-harness`.

Optionally run [setup-models](./skills/stack/setup-models/SKILL.md) to inspect or
customize model choices across projects. You can choose one fallback to
replace an unavailable model on the affected task. The skill previews
changes to `~/.firzus/goal-loop/models.md` before saving.

If an invoked skill is not found, check the installation location and restart the
session.

<details>
<summary>Browse, update, or remove installed skills</summary>

```bash
# Browse the collection without installing it
npx skills add Firzus/agent-skills --list

# Choose skills interactively
npx skills add Firzus/agent-skills

# Manage installed skills, using code-review as an example
npx skills list
npx skills update code-review
npx skills remove code-review
```

See the [skills CLI documentation](https://github.com/vercel-labs/skills)
for supported agents, installation modes, and troubleshooting.

</details>

## Choose by task

You can also install individual skills for engineering, web and game work.
These community-maintained skills are independent of the vendors.

| I want to… | Start with | Needs the stack |
| --- | --- | --- |
| Plan, implement or resume a goal across milestones | [goal](./skills/stack/goal/SKILL.md) | Yes |
| Choose global models and one fallback | [setup-models](./skills/stack/setup-models/SKILL.md) | No |
| Ask different models to score a change against one rubric | [review](./skills/stack/review/SKILL.md) | Yes |
| Settle open decisions on a plan or feature | [interview](./skills/stack/interview/SKILL.md) | No |
| Review an existing change without modifying it | [code-review](./skills/stack/code-review/SKILL.md) | No |
| Diagnose a bug or verify an authorized fix | [debug](./skills/stack/debug/SKILL.md) | No |
| Compare interface ideas or test feasibility | [prototype](./skills/stack/prototype/SKILL.md) | No |
| Investigate a question across multiple sources | [research](./skills/stack/research/SKILL.md) | No |
| Explain how shipped software works from its files | [reverse-engineer](./skills/stack/reverse-engineer/SKILL.md) | No |
| Remove dead code and useless tests, refactor, or replace a slow system | [improve-codebase](./skills/engineering/improve-codebase/SKILL.md) | No |
| Raise a quality, such as performance, to a target score out of 10 | [score](./skills/engineering/score/SKILL.md) | No |
| Audit security boundaries in a codebase | [security-review](./skills/engineering/security-review/SKILL.md) | No |

## Requirements

Installing instructions does not install every tool they describe or authorize
every action they can perform. Check the selected skill's prerequisites first.

| Workflow | Additional requirements |
| --- | --- |
| `goal` | T3 Code child threads for implementation, a writable location for local records and Linear access for synchronization |
| `review` | `goal` and `setup-models` installed alongside `review`. A host that can run and identify at least two distinct review models in fresh contexts. Each call uses the selected model's quota. T3 Code child threads for requested corrections. Node.js 18+ for the optional local panel calculator |
| Engineering skills | The shared operating policy installed by [setup-harness](#personal-harness-instructions) |
| Independent reviews and delegated research | An agent with subagent support |
| Target scores | An agent host that can delegate to at least one of Claude Opus, GPT Sol, Gemini Neon, and Grok, ideally several, as T3 Code can; each round uses every judge's quota |
| Cloudflare operations | The `cf` CLI from the npm package `cf` (open beta) and a Cloudflare account; the skill proposes the global install and waits for approval |
| Video reports | FFmpeg and access to the application being recorded |
| Agent play in Unity | The Unity CLI with `com.unity.pipeline` in the project, the Input System active, Python 3, and a host that can run the skill's play model as a subagent; FFmpeg to film a session |
| Unity performance review | Python 3.11 or later and Git; the Unity CLI with `com.unity.pipeline` in the project to audit import and project settings |
| Runbooks | Bash to run them (Git Bash on Windows); an authenticated GitHub CLI to set secrets and variables, otherwise the runbook lists them to set by hand |
| YouTube transcription | Available captions, or the audio/transcription tools required by the selected route |
| Image generation | An authenticated Codex CLI setup with the image-generation capability described by the skill |
| Wordmark lettering | The image-generation setup above, and the `potrace` npm package as a project dev dependency, added after approval |
| Reverse engineering | Local access to the relevant files. Node.js 24.11+ for the optional CLI. Some formats need Ghidra, jadx or ilspycmd, installed only with permission |

Host support for installing skills does not guarantee identical behavior or tool
availability. Select **goal**, **review**, **score**, **improve-codebase** or
**setup-harness** explicitly to start them.

### Personal harness instructions

[setup-harness](./skills/stack/setup-harness/SKILL.md) asks which harnesses to
configure and which language to use for the conversation, including reports.
Code, comments, and Git text are always in English.

The skill previews the complete changes and waits for approval. It adds personal
instructions without replacing the built-in system prompt and creates no backups.
Existing unrelated instructions are preserved.

| Harness | Personal instruction destination |
| --- | --- |
| Codex (app, IDE extension, and CLI) | One shared `AGENTS.md` per `CODEX_HOME` (default `~/.codex`) |
| Grok Build, formerly Cursor (desktop app) | User Rules in Customize > Rules, synced with your account; manual handoff if UI editing is unavailable |
| Grok Build (terminal client) | `AGENTS.md` in `GROK_HOME` (default `~/.grok`) |
| Claude Code | `CLAUDE.md` in each profile's `CLAUDE_CONFIG_DIR` (default `~/.claude`) |
| OpenCode | `~/.config/opencode/AGENTS.md` |
| Antigravity (app, IDE, and CLI) | `~/.gemini/AGENTS.md`; not `~/.gemini/GEMINI.md`, which Gemini CLI also reads |

See the [native destinations](./skills/stack/setup-harness/references/harnesses.md)
for loading limits, and review the
[shared operating policy](./skills/stack/setup-harness/references/operating-policy.md)
before running this skill.

### Tauri companion tooling

The [tauri](./skills/web/tauri/SKILL.md) skill remains the agent-facing entry
point. Its optional Windows diagnostic application, [tauri-agent-kit](./cli/tauri-agent-kit/README.md),
is maintained in this repository but is not an installable skill. Installing the
skill does not add the Rust plugin to your application: the skill proposes the
integration when a compatible project lacks it, and installs it only after
approval. Check the kit's compatibility and publication status before integrating
it into an application.

### Reverse-engineer companion CLI

The [reverse-engineer](./skills/stack/reverse-engineer/SKILL.md) skill works
with common shell tools or its optional
[CLI](./cli/reverse-engineer/README.md). During research, agents use only
tools already available to them. For standalone use, the skill can run the
`reverse-engineer` npm package with `npx`.

## All skills

### Stack

| Skill | Purpose |
| --- | --- |
| [code-review](./skills/stack/code-review/SKILL.md) | Independent read-only review of a change on requirements, standards, and correctness. |
| [debug](./skills/stack/debug/SKILL.md) | Evidence-led diagnosis and verification of authorized bug fixes. |
| [goal](./skills/stack/goal/SKILL.md) | Plan a goal, delegate implementation and demonstrate verified milestones across sessions. |
| [interview](./skills/stack/interview/SKILL.md) | Settle the user's decisions in short question rounds, each explained and with a recommendation. |
| [prototype](./skills/stack/prototype/SKILL.md) | Answer a design or feasibility question through an experiment. |
| [research](./skills/stack/research/SKILL.md) | Multi-source investigation with a reusable evidence dossier. |
| [reverse-engineer](./skills/stack/reverse-engineer/SKILL.md) | Explain shipped software (Electron apps, native binaries and Node addons, Go/Rust, .NET, APK) from its files, with cited evidence and a read-only CLI. |
| [review](./skills/stack/review/SKILL.md) | Independent multi-model review of a change or an integrated milestone. |
| [setup-harness](./skills/stack/setup-harness/SKILL.md) | Install the shared operating policy as reviewed personal instructions for selected harnesses. |
| [setup-models](./skills/stack/setup-models/SKILL.md) | Configure global models, reasoning effort and one fallback for `goal` and `review`. |

### Engineering

| Skill | Purpose |
| --- | --- |
| [authoring](./skills/engineering/authoring/SKILL.md) | Write and review skills, their invocation conditions, references, and templates. |
| [gamification](./skills/engineering/gamification/SKILL.md) | Engagement mechanics, motivation, and ethical design checks. |
| [imagegen](./skills/engineering/imagegen/SKILL.md) | Generate or edit raster images through Codex. |
| [improve-codebase](./skills/engineering/improve-codebase/SKILL.md) | Orchestrate agents that remove dead code, slop, and redundant tests, refactor costly structures, and replace systems that miss a measured target. |
| [instructions](./skills/engineering/instructions/SKILL.md) | Write and review project instructions and other agent-facing documentation outside skills. |
| [monorepo](./skills/engineering/monorepo/SKILL.md) | Workspace structure, package boundaries, task graphs, caching, affected CI, and release verification. |
| [runbook](./skills/engineering/runbook/SKILL.md) | Write an interactive bash runbook that guides a person through manual setup, credentials, or a cutover. |
| [score](./skills/engineering/score/SKILL.md) | Raise a quality of your project to a target score out of 10, judged each round by models from competing vendors. |
| [security-review](./skills/engineering/security-review/SKILL.md) | Investigate codebase security boundaries and report evidence-backed findings. |
| [skills](./skills/engineering/skills/SKILL.md) | Discover, install, maintain, and author agent skills. |
| [video-report](./skills/engineering/video-report/SKILL.md) | Record video evidence of real application behavior. |
| [youtube-transcript](./skills/engineering/youtube-transcript/SKILL.md) | Turn video speech and visual evidence into a learning report. |

### Web and app development

| Skill | Purpose |
| --- | --- |
| [adsense](./skills/web/adsense/SKILL.md) | Publisher monetization, ad placement, policy, and performance. |
| [astryx](./skills/web/astryx/SKILL.md) | Build interfaces with the Astryx design system. |
| [cloudflare-cli](./skills/web/cloudflare-cli/SKILL.md) | Operate Cloudflare resources and Workers projects through the `cf` CLI. |
| [dokploy-best-practices](./skills/web/dokploy-best-practices/SKILL.md) | Deploy and operate applications with Dokploy. |
| [extract-theme](./skills/web/extract-theme/SKILL.md) | Extract a website's design tokens for Tailwind and shadcn/ui. |
| [lettering](./skills/web/lettering/SKILL.md) | Turn generated hand-drawn lettering into an animatable SVG wordmark. |
| [nextjs](./skills/web/nextjs/SKILL.md) | Build and migrate Next.js applications. |
| [payload-cms](./skills/web/payload-cms/SKILL.md) | Model content, access rules, and hooks with Payload CMS. |
| [shaders](./skills/web/shaders/SKILL.md) | Add GPU-driven visual effects to React interfaces. |
| [swr](./skills/web/swr/SKILL.md) | Manage React data fetching, caching, and mutations. |
| [tanstack-query](./skills/web/tanstack-query/SKILL.md) | Manage asynchronous server state with TanStack Query. |
| [tanstack-router](./skills/web/tanstack-router/SKILL.md) | Build type-safe routes with TanStack Router. |
| [tanstack-start](./skills/web/tanstack-start/SKILL.md) | Build full-stack applications with TanStack Start. |
| [tanstack-store](./skills/web/tanstack-store/SKILL.md) | Manage reactive client state with TanStack Store. |
| [tauri](./skills/web/tauri/SKILL.md) | Build and validate Tauri desktop and mobile applications. |
| [vite-plus](./skills/web/vite-plus/SKILL.md) | Configure Vite+ tooling, checks, and workspace tasks. |
| [web-assets-optimization](./skills/web/web-assets-optimization/SKILL.md) | Optimize images, video, fonts, SVG, and asset delivery. |
| [web-extension](./skills/web/web-extension/SKILL.md) | Build and package browser extensions. |
| [zod](./skills/web/zod/SKILL.md) | Validate data and evolve schemas with Zod. |

### Game development

| Skill | Purpose |
| --- | --- |
| [unity-cli](./skills/game/unity/unity-cli/SKILL.md) | Drive the Unity Editor from an agent and iterate while you test in it. |
| [unity-core](./skills/game/unity/unity-core/SKILL.md) | Choose the appropriate tools for Unity development tasks; the other Unity skills build on it. |
| [unity-editor-tools](./skills/game/unity/unity-editor-tools/SKILL.md) | Build custom Unity Editor tools and inspectors. |
| [unity-multiplayer](./skills/game/unity/unity-multiplayer/SKILL.md) | Add networking, sessions, and dedicated servers to a Unity game. |
| [unity-performance](./skills/game/unity/unity-performance/SKILL.md) | Review a Unity diff or folder for performance problems. |
| [unity-play](./skills/game/unity/unity-play/SKILL.md) | Let an agent play your Unity game in the Editor, turn by turn. |
| [unity-rendering](./skills/game/unity/unity-rendering/SKILL.md) | Configure URP, lighting, and GPU-driven rendering in Unity. |
| [unity-ui](./skills/game/unity/unity-ui/SKILL.md) | Build runtime UI with Unity UI Toolkit. |

## Contribute

Found a problem? [Open an issue](https://github.com/Firzus/agent-skills/issues)
with the skill name, agent and version, expected result, and actual result.
Remove secrets and private project data from examples.

For repository changes, read [AGENTS.md](./AGENTS.md) for contribution boundaries
and validation. A skill lives at `skills/<section>/<name>/SKILL.md`, or one
level deeper for the Unity skills (`skills/game/unity/<name>/`); supporting
references and helpers stay in its folder. Keep the README catalog and
[marketplace manifest](./.claude-plugin/marketplace.json) aligned with skill folders.

Licensed under [MIT](./LICENSE).
