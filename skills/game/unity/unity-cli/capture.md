# Capture visual evidence

Read this before capturing an Editor window, an Inspector, or the Game view.

Capture for the agent's own evidence headless, as
[Run Unity headless](./SKILL.md#run-unity-headless) describes; the commands below need a
running interactive Editor, whose owner decides as
[Choose who the Editor is for](./SKILL.md#choose-who-the-editor-is-for)
describes.

Default to `capture_editor_element` for Editor UI. Read the project's capture
policy first: full-screen restrictions belong in its `AGENTS.md`, not in the
CLI's capabilities. Discover the selector and output arguments from the schema.
An Editor capture follows the screen's scaling (a 22px row measures 27px at
125%), so compare it with a mockup rendered at the same scale.

An Inspector can report `No element matched selector` despite the correct
selection and selector because its UI Toolkit tree has not been built yet.
Via `script eval`, call `UnityEditor.ActiveEditorTracker.sharedTracker.ForceRebuild()`
then `Repaint()` on the target Inspector window. Allow an Editor repaint before
retrying capture; if it still fails, inspect the tree and selector.

Use scene/game captures for scene evidence, not as proof that overlay UI is
visible: `game_view` with `source=camera` renders the camera only and
silently omits composited overlays, while its default `source=screen` keeps
them. Where project policy permits,
`UnityEngine.ScreenCapture.CaptureScreenshot` captures the rendered game
buffer, not the desktop. It writes asynchronously; verify the file exists
before inspecting it.

`game_view --save_path` refuses paths outside the project, and resolves every
other path, relative or absolute, under `Assets/` (`Temp/shot.png` becomes
`Assets/Temp/shot.png`), where the file and its `.meta` get imported. Omit
`save_path`, take the inline base64 PNG from the JSON result, and decode it to
a file outside the project. `screenshot --output` resolves against the project
root.
