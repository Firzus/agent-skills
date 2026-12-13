# AGENTS.md

## Project

This repository publishes agent skills as `Firzus/agent-skills`. Each skill lives in `skills/<section>/<name>/`, or `skills/game/unity/<name>/` for the Unity skills, where the section is `stack`, `engineering`, `web`, or `game`. `stack` holds the standard `/work` workflow, its `setup-harness` installer, and the experimental `/goal-loop` workflow. The other sections hold standalone skills. Two skills rely on an application kept in its own workspace: `cli/tauri-agent-kit/` (Windows diagnostics CLI for the `tauri` skill) and `cli/reverse-engineer/` (CLI for the `reverse-engineer` skill).

## Skills

- Write and revise skills with `skills/engineering/authoring/SKILL.md`.
- Write and revise project instructions with `skills/engineering/instructions/SKILL.md`, including its approval gate for changes to this file.
- The standard `/work` stack and engineering skills assume that `skills/stack/setup-harness/references/operating-policy.md` is installed. Keep general rules in that policy and task-specific actions and safety boundaries in the owning skill.
- The experimental `/goal-loop` workflow must work without `setup-harness`. Define each required rule in the skill that owns the action and pass it to agents that need it, including on resume.
- Stack skills call each other by relative path (`../<name>/SKILL.md`), so they stay siblings in `skills/stack/` and keep names unique in the repository. A change to a handoff (what a skill returns, or where it stops) updates the skill on both sides.
- Unity skills link the `unity-core` skill and each other by relative path (`../<name>/SKILL.md`), so they stay siblings in `skills/game/unity/`.
- When adding, renaming, moving, or removing a skill, update together its folder, its section's group in `.claude-plugin/marketplace.json`, and its row in the matching section of the `README.md` "All skills" catalog. Edit "Choose by task" or "Requirements" only when the skill changes them.
- `README.md` serves newcomers: choosing, installing, and prerequisites. Keep maintenance details out of it.

## Applications under `cli/`

- Keep each application's manifests, lockfile, dependencies, build, and tests inside its `cli/<name>/` workspace, with generated output, dependencies, and logs untracked. Install dependencies only when the task works on that application.
- Tauri agent kit: publish only generic fixture evidence. Private application captures, logs, and integration backups stay outside the repository and release artifacts. Before native-input tests, reserve the Windows desktop and target only fixture processes you launched; a dispatch acknowledgement or a safe rejection does not prove an observed UI effect.
- Merging a version change to `main` publishes the application through `.github/workflows/<name>-publish.yml`, so change a version only with explicit approval. After a failed run, use **Re-run all jobs**: each publication step publishes only what is missing.

## Boundaries

- README installation commands (`npx skills add`, `npx skills update`) are for end users. Do not run them from this repository: they change the agent's installed skills and check nothing here.
- Testing or editing a skill does not authorize its side effects, such as image generation, nested Codex runs, or network installs.

## Validation

| Changed area | Required checks |
| --- | --- |
| Skills and documentation | Affected claims, local links and anchors (excluding code examples), frontmatter, line counts, and folder, marketplace, and README consistency. Run `git diff --check` and review the diff, including untracked files. |
| Application in `cli/<name>/` | From that folder, the step sequence of `.github/workflows/<name>-check.yml`, with the prerequisites from its README or `CONTRIBUTING.md`. Run steps that download tools only with network authorization. Preserve regression assertions rather than weaken them to pass. |
| Other helper scripts | Safe checks exposed by the owning skill, after confirming inputs and effects. |
