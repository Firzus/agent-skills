# agent-skills

An opinionated development stack for coding agents: you describe what you want,
the agent asks only the decisions that are yours, builds it test-first, has it
reviewed independently, shows it working, and ships only when you say so.

[![skills.sh](https://skills.sh/b/Firzus/agent-skills)](https://skills.sh/Firzus/agent-skills)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](./LICENSE)

The stack is a set of skills that call each other, kept in
[`skills/stack/`](./skills/stack). Next to it, the collection offers standalone
skills for engineering, web, and game work that you can install one at a time.
These are independent, community-maintained skills, not official vendor products.

[The stack](#the-stack) · [How it works](#how-it-works) · [Get started](#get-started) · [Choose by task](#choose-by-task) · [Requirements](#requirements) · [All skills](#all-skills) · [Contribute](#contribute)

## The stack

Agents fail in predictable ways: they build before understanding the request, ask
you what the repository already says, grade their own work, bury you in jargon or
in ceremony, and publish without asking. The stack answers each failure with an
opinion.

- **Understand before building.** The agent restates the outcome and how you will
  both know it works before it changes any code.
- **Facts are looked up; only your decisions are asked.** The agent reads the code,
  history, and documentation first. It asks only about choices you own (behavior,
  scope, cost, a step that is hard to undo) before the build starts, or when an
  experiment the build meets needs your judgment, and takes every other choice
  itself, telling you which it took and why. Once your decisions are settled,
  it builds without reopening them.
- **Linear in the standard workflow.** What one conversation
  can deliver, from a typo to a feature across every layer, is done there
  without a Linear project and ships as one pull request. Work
  that needs several conversations becomes a Linear project: each conversation
  does one issue or one take-stock and starts fresh from Linear, the agent plans only as far as
  what is known, and takes stock with you whenever a result changes the way
  ahead.
- **Tests first.** Each behavior starts with a failing test wherever a test
  boundary exists.
- **Evidence over claims.** Independent read-only reviewers check requirements,
  standards, and correctness, and the agent shows you the result running.
- **Explained, not simplified.** The agent keeps the real technical terms, defines
  each one the first time it appears, and presents every decision with its costs,
  whether it can be undone, and a recommendation.
- **You hold the keys.** Shipping (push and pull request), merging, and deploying
  each wait for your explicit yes.

The standard `/work` workflow uses a
[shared operating policy](./skills/stack/setup-harness/references/operating-policy.md)
for communication, authorization, delegation, verification and Git.

## How it works

```mermaid
flowchart LR
    request([Your request]) --> work
    work -.->|bug| debug[debug] -.-> work
    work -.->|research or experiment asked for| answer[research · prototype]
    work --> size{{Direct · Project}}
    size -->|Direct| interview[interview, when decisions are open]
    interview --> build[Build test-first]
    size -->|Project| linear([Linear project you agree on])
    linear -->|each Task or Bug, in its own conversation| build
    build --> review[code-review]
    review --> show([Result shown working])
    answer -.-> evidence([Answer with its evidence])
    show --> ship([Ship when you say yes])
```

For the standard workflow, start with `/work` and your request. The agent
reads what the request touches, finds the cause first when it is a bug, then
sizes the work:

| Size | When | What you do |
| --- | --- | --- |
| Direct | One conversation can deliver the result, whatever its amount of code, including any experiment it needs | Answer the open decisions and judge the experiment, if any, check the result, say whether to ship |
| Project | Several conversations: one cannot hold it all, or it first needs research across many sources or a decision you cannot take now | Agree on a Linear project and its first issues; then start a new conversation for each issue with `/work` on the project or one of its issues: the agent runs that issue, asks for the decisions its results call for and whether to ship each result, and takes stock with you when a milestone ends or results change the plan |

A Project in `/work` needs Linear: when the agent cannot reach it, it stops and tells you
how to reconnect. Direct work needs Linear only when it starts from a Linear
issue.

### Experimental project workflow

Choose [goal-loop](./skills/stack/goal-loop/SKILL.md) to work through several
milestones in one session and resume the same goal in another. The workflow
runs without `setup-harness`. Code, comments, test names and Git text are in
English. Product text keeps its intended language. Use your host's skill
syntax, such as `$goal-loop` in Codex or the slash form below.

```text
/goal-loop Make saved searches open in under one second on Windows.
Keep results and sort order identical. Propose the product plan first.
```

The agent researches existing methods, challenges edge cases and waits for
your approval of the product plan before implementation. All replies, including
reports, use the conversation language. The agent writes all Linear content
in English and, with permission, maintains projects, milestones, documents
and agent issues without posting project updates.
Use `/goal-loop` with the project ID or checkpoint to resume. Local records
live under `~/.firzus/goal-loop/projects/`. There is no background scheduler.

Use [setup-models](./skills/stack/setup-models/SKILL.md) to preview and save
global model choices and one fallback in `~/.firzus/goal-loop/models.md`.
These choices apply only to the experimental workflow. The main thread
uses [goal-review](./skills/stack/goal-review/SKILL.md) for significant changes,
batches of small changes and every integrated milestone. Each model must
score at least 8/10 by default. A missing reviewer leaves the review open.

## Get started

You need a coding agent that supports skills and subagents, and Node.js and npm
for the installer.

Open a terminal in your project. The installer asks for your agent and
destination. It installs in the project by default. Add `-g` to install globally.

### Experimental workflow

```bash
npx skills add Firzus/agent-skills --skill goal-loop goal-review setup-models research interview debug
```

Start with the [goal-loop example](#experimental-project-workflow).
Run **setup-models** only if you want to configure model selection.

### Standard workflow

1. Install the standard stack.

   ```bash
   npx skills add Firzus/agent-skills --skill setup-harness work interview debug prototype research code-review
   ```

2. Run **setup-harness** once. It installs the shared operating policy in your
   personal instructions, after showing you the complete change. The stack
   relies on it.
3. Run **/work** with a small request, for example `/work fix the typo in the
   confirmation email`. Check the result it shows you, then tell it whether to ship.

If an invoked skill is not found, check the installation location and restart the
session.

<details>
<summary>Browse, update, or remove installed skills</summary>

```bash
# Browse the collection without installing it
npx skills add Firzus/agent-skills --list

# Choose skills interactively
npx skills add Firzus/agent-skills

# Manage installed skills
npx skills list
npx skills update work
npx skills remove work
```

See the [skills CLI documentation](https://github.com/vercel-labs/skills)
for supported agents, installation modes, and troubleshooting.

</details>

## Choose by task

Some skills work on their own, without the rest of the stack.

| I want to… | Start with | Needs the stack |
| --- | --- | --- |
| Take a request from idea to a shipped change | [work](./skills/stack/work/SKILL.md) | Yes |
| Plan or resume a goal across milestones | [goal-loop](./skills/stack/goal-loop/SKILL.md) | Experimental |
| Choose global models and one fallback for the experimental workflow | [setup-models](./skills/stack/setup-models/SKILL.md) | Experimental |
| Ask different models to score a change against one rubric | [goal-review](./skills/stack/goal-review/SKILL.md) | Experimental |
| Settle open decisions on a plan or feature | [interview](./skills/stack/interview/SKILL.md) | No |
| Review an existing change without modifying it | [code-review](./skills/stack/code-review/SKILL.md) | No |
| Diagnose a bug or verify an authorized fix | [debug](./skills/stack/debug/SKILL.md) | No |
| Compare interface ideas or test feasibility | [prototype](./skills/stack/prototype/SKILL.md) | No |
| Investigate a question across multiple sources | [research](./skills/stack/research/SKILL.md) | No |
| Remove dead code and useless tests, refactor, or replace a slow system | [improve-codebase](./skills/engineering/improve-codebase/SKILL.md) | No |
| Raise a quality, such as performance, to a target score out of 10 | [score](./skills/engineering/score/SKILL.md) | No |
| Audit security boundaries in a codebase | [security-review](./skills/engineering/security-review/SKILL.md) | No |
| Explain how shipped software works from its files | [reverse-engineer](./skills/engineering/reverse-engineer/SKILL.md) | No |

## Requirements

Installing instructions does not install every tool they describe or authorize
every action they can perform. Check the selected skill's prerequisites first.

| Workflow | Additional requirements |
| --- | --- |
| Standard workflow, its skills used on their own, and engineering skills | The shared operating policy installed by [setup-harness](#personal-harness-instructions) |
| Standard /work projects | Git in the project, a Linear workspace the agent can read and write for Projects, and GitHub CLI or another way to open pull requests to ship |
| Independent reviews and delegated research | An agent with subagent support |
| Experimental goal-loop | Install goal-loop, goal-review and setup-models alongside research, interview and debug. Local project memory requires a writable user home. Linear access is needed for synchronization |
| Experimental goal-review | Install goal-loop and setup-models alongside goal-review. The host must launch and identify at least two distinct review models in fresh contexts. Each round uses their quotas. Node.js 18+ for the optional local panel calculator |
| Target scores | An agent host that can delegate to at least one of Claude Opus, GPT Sol, Gemini Neon, and Grok, ideally several, as T3 Code can; each round uses every judge's quota |
| Cloudflare operations | The `cf` CLI from the npm package `cf` (open beta) and a Cloudflare account; the skill proposes the global install and waits for approval |
| Video reports | FFmpeg and access to the application being recorded |
| Agent play in Unity | The Unity CLI with `com.unity.pipeline` in the project, the Input System active, Python 3, and a host that can run the skill's play model as a subagent; FFmpeg to film a session |
| Unity performance review | Python 3.11 or later and Git; the Unity CLI with `com.unity.pipeline` in the project to audit import and project settings |
| Runbooks | Bash to run them (Git Bash on Windows); an authenticated GitHub CLI to set secrets and variables, otherwise the runbook lists them to set by hand |
| YouTube transcription | Available captions, or the audio/transcription tools required by the selected route |
| Image generation | An authenticated Codex CLI setup with the image-generation capability described by the skill |
| Wordmark lettering | The image-generation setup above, and the `potrace` npm package as a project dev dependency, added after approval |
| Reverse engineering | Node.js 24.11+ for the reverse-engineer CLI, the fast route; the skill installs Ghidra, jadx or ilspycmd per user when a task needs them |

Host support for installing skills does not guarantee identical behavior or tool
availability. Explicit-invocation workflows such as **work**, **score**, **improve-codebase**,
and **setup-harness** run only when you select them.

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

The [reverse-engineer](./skills/engineering/reverse-engineer/SKILL.md) skill works
with common shell tools alone, but it is faster and more economical with its
read-only CLI, [cli/reverse-engineer](./cli/reverse-engineer/README.md). The skill
runs the npm package `reverse-engineer` (alpha) with `npx`, so there is nothing to
register with your agent.

## All skills

### Stack

| Skill | Purpose |
| --- | --- |
| [code-review](./skills/stack/code-review/SKILL.md) | Independent read-only review of a change on requirements, standards, and correctness. |
| [debug](./skills/stack/debug/SKILL.md) | Evidence-led diagnosis and verification of authorized bug fixes. |
| [goal-loop](./skills/stack/goal-loop/SKILL.md) | Experimental project orchestration from an approved product plan to a demonstrated result across sessions. |
| [goal-review](./skills/stack/goal-review/SKILL.md) | Experimental independent multi-model review of a change or an integrated milestone. |
| [interview](./skills/stack/interview/SKILL.md) | Settle the user's decisions in short question rounds, each explained and with a recommendation. |
| [prototype](./skills/stack/prototype/SKILL.md) | Answer a design or feasibility question through an experiment. |
| [research](./skills/stack/research/SKILL.md) | Multi-source investigation with a reusable evidence dossier. |
| [setup-harness](./skills/stack/setup-harness/SKILL.md) | Install the shared operating policy as reviewed personal instructions for selected harnesses. |
| [setup-models](./skills/stack/setup-models/SKILL.md) | Configure global models, reasoning effort and one fallback for the experimental workflow. |
| [work](./skills/stack/work/SKILL.md) | Entry point: size a request, settle decisions, build test-first, review, show, and ship on approval. |

### Engineering

| Skill | Purpose |
| --- | --- |
| [authoring](./skills/engineering/authoring/SKILL.md) | Write and review skills, their invocation conditions, references, and templates. |
| [gamification](./skills/engineering/gamification/SKILL.md) | Engagement mechanics, motivation, and ethical design checks. |
| [imagegen](./skills/engineering/imagegen/SKILL.md) | Generate or edit raster images through Codex. |
| [improve-codebase](./skills/engineering/improve-codebase/SKILL.md) | Orchestrate agents that remove dead code, slop, and redundant tests, refactor costly structures, and replace systems that miss a measured target. |
| [instructions](./skills/engineering/instructions/SKILL.md) | Write and review project instructions and other agent-facing documentation outside skills. |
| [monorepo](./skills/engineering/monorepo/SKILL.md) | Workspace structure, package boundaries, task graphs, caching, affected CI, and release verification. |
| [reverse-engineer](./skills/engineering/reverse-engineer/SKILL.md) | Explain shipped software (Electron apps, native binaries and Node addons, Go/Rust, .NET, APK) from its files, with cited evidence and a read-only CLI. |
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
