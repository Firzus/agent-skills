# Workflow: input, audio, version control, CI, testing

## Input

Define all input in **Input Action assets**, with one action map per context —
Gameplay, UI, Vehicle, Menus — and switch maps when context changes. Action maps
are what make rebinding, control schemes, and device pairing work; device polling
in gameplay code bypasses all three.

The Input System is a core package whose version follows the Editor; it
needs no version pin of its own.

- Wire single-player through the generated C# wrapper class or action references, enabling and disabling explicitly.
- Use `PlayerInput` for component-level wiring, and `PlayerInputManager` with a player prefab for local multiplayer — it handles device pairing, join-by-button, and split-screen.
- Dispatch `PlayerInput` events through C# events. Its Broadcast Messages mode routes by string through `SendMessage`, which is slow and invisible to refactoring.
- Read per-player actions from that player's own `PlayerInput`, which holds a filtered copy. `InputSystem.actions` is the project-wide singleton and is not player-scoped.
- Build rebinding on `PerformInteractiveRebinding()`, persist with `SaveBindingOverridesAsJson()` / `LoadBindingOverridesFromJson()`, and `Dispose()` the operation when it completes.
- Define control schemes (KBM, Gamepad, Touch) and swap UI glyphs on scheme change, rather than hardcoding prompts per platform.
- Check device capability with `Mouse.isSupported`, `Pen.isSupported`, and `Touchscreen.isPressureSupported`, which report what the platform supports rather than whether a device is connected. Read compass and orientation through `CompassSensor` and `DeviceOrientationSensor`.
- Route UI input through the Input System UI module. The `OnMouseDown`/`Drag`/`Up` callbacks work with the Input System.

## Audio

Built-in audio — `AudioSource` plus **AudioMixer** groups, snapshots, sends and
ducking, exposed parameters — covers most game mixing.

- Drive audio through a thin service layer with an event-style API, so a later middleware swap touches one module.
- Budget voice counts per platform (priorities, max real and virtual voices) and add instance limiting or cooldowns for stacking SFX.
- Reach for the **scriptable audio pipeline** (Burst-compiled C# signal units) and `AudioClip.CreateInstance` generators for adaptive sequencing, blending, and looping in-engine, with Scriptable Effects, seeking in processors and generators, and real-time messaging through `ControlContext`.
- Select the **Enhanced Audio Foundation** in the project's audio settings (Classic stays the default) to move device enumeration and start off the main thread, removing audio-related frame hitches on Windows and macOS.
- **FMOD or Wwise** is the supported step off this row: take it for genuinely adaptive music, parameter-driven sound design, or a dedicated sound-designer workflow — and decide before production, since the integration reaches into every audio call site.

## Version control

- Git with **Git LFS** tracking textures, models, audio, and video; commit `.meta` files.
- Set Visible Meta Files and Force Text serialization, and configure UnityYAMLMerge for scenes and prefabs.
- Use the standard Unity `.gitignore`, excluding `Library/`, `Temp/`, `Logs/`, and `obj/`.
- Commit an asset and its `.meta` together. The `.meta` alone carries the GUID every referencing scene and prefab stores, so shipping one without the other silently breaks references in every other clone.
- Duplicate and delete assets inside the Editor. Copying an asset with its `.meta` creates a duplicate GUID that Unity resolves by regenerating one — that asset loses every inbound reference.
- A line-based merge of a scene or prefab produces a file that parses but is structurally corrupt, and it fails at runtime rather than at merge time. That is what UnityYAMLMerge is for.
- Commit `Assets/` and `ProjectSettings/`. `Library/`, `Temp/`, `obj/`, `Build/` and `Logs/` are regenerated.

## CI and builds

- Build on every PR (GameCI `unity-builder` on GitHub Actions, or Unity Build Automation), caching `Library/` and the Bee cache (`BEE_CACHE_DIRECTORY`) — that cache is the difference between a ten-minute and a ninety-minute build.
- Ship desktop releases on the **CoreCLR** player, and Android, iOS, and Web releases with **IL2CPP**, their only backend. Wherever managed stripping runs, preserve reflection-reached code so stripping keeps it, as [performance.md](./performance.md#managed-code-stripping) describes.
- Run IL2CPP jobs on runners matching the target OS, since it needs that platform's native toolchain.
- Configure per-target settings, defines, scene lists, and output paths (Build Destination Override) in **Build Profiles**. Script them with `BuildProfile.CreateBuildProfile`, which auto-installs platform packages for reproducible CI setup; its `onProfileReady` callback must be static or live on a serialized `UnityEngine.Object`, because the package install reloads code. Pass per-build extra defines through `BuildPlayerWithProfileOptions`.
- Manage conditional compilation through asmdef Define Constraints and build profiles, keeping `#if` blocks out of gameplay code as a feature-flag system.
- Set explicit graphics APIs, development-build flags, and company and product names in shipping configs.
- Read build size and per-step timing in the **Build Analysis** window (Window → Analysis → Build Analysis), which keeps a build history.
- Scope warnings-as-errors gates to the project's own assemblies: compiler warnings from registry packages appear in the Console and `Editor.log`. `Editor.log` is per project.

Build hosts and targets:

| Area | Requirement |
| --- | --- |
| Editor hosts | Windows 10 21H1, macOS 13 on Apple silicon, Ubuntu 22.04 (the build backend needs glibc 2.35) |
| Apple targets | iOS 16 with Xcode 26; arm64 devices and Apple silicon simulators |
| Android | API 26, ARMv7 or ARM64, OpenGL ES 3.1 or Vulkan (the default for new projects), AGP 9.1 |
| Web | WebAssembly 2023 (Emscripten 4) by default |

### Managed code variants

Set the variant explicitly in every Build Profile and CI job.

| Build need | Variant |
| --- | --- |
| Shipping | **Release** |
| Optimized profiling | **Instrumented** |
| Assertions and safety checks, including `Native*`/`Unsafe*` collection checks | **Checked** |
| Unoptimized debugger stepping | **Debug** |

Development Build is independent and selects no variant. Use `Debug.Assert` for
invariants; its availability follows the variant.

Gate variant-specific code on `UNITY_ENABLE_CHECKS`, `UNITY_INCLUDE_INSTRUMENTATION`,
or `Debug.isDebugBuild`, not on `DEVELOPMENT_BUILD`.

## Testing

**Unity Test Framework**, a core package, with separate test asmdefs.
Edit-mode tests are the default — they run in milliseconds. Play-mode tests are
for behaviour that genuinely needs the player loop, physics, or scene lifecycle.

- Declare `com.unity.test-framework` explicitly in the manifest rather than relying on another package to pull it in.
- Keep production code in custom asmdefs. Test assemblies cannot reference `Assembly-CSharp`, which is the single most common reason a codebase "can't be tested".
- Write `[Test]` unless the case must skip frames, which is what `[UnityTest]` is for.
- Test logic without an `EditorWindow`, a panel, or an asset, and open the window only for behaviour that exists there. In one large suite a window test took about 700 ms against 15 ms for a logic test, so 7% of the tests took 42% of the time.
- Write a fixture's assets once in `[OneTimeSetUp]` and import them in a single refresh: write the files, then import them between `AssetDatabase.StartAssetEditing()` and `StopAssetEditing()` (in a `finally`), and remove them with one `AssetDatabase.DeleteAssets` call. Each refresh scans the whole project, so in an edit-mode suite that creates assets, refreshes rather than assertions take most of the time, and imported third-party packages make every one slower.
- Share one `PanelSettings` and one runtime panel per fixture where the tests' state allows. `ScriptableObject.CreateInstance<PanelSettings>()` runs a project-wide asset search each time, and each runtime panel adds Editor bookkeeping: together, on the order of 100 ms per test in a large project. The fixture's own searches follow [Asset searches](../unity-editor-tools/SKILL.md#asset-searches).
- Compare images for equality with `AsReadOnlySpan()` and `SequenceEqual` on their `NativeArray` pixel data. An indexed loop over millions of pixels takes seconds in the Editor.
- Restore in teardown the Editor state and engine settings a test changes, such as `EditorApplication.isPaused` or `Time.fixedDeltaTime`: they outlive the test, and an Editor left paused hangs the next PlayMode run in it.
- In a `[UnityTest]` waiting on `EditorApplication.delayCall`, register a callback of your own and yield until it has run. A count of `yield return null` is no substitute: in a batch-mode Editor the test can resume hundreds of times before delayed calls run, so such a test passes or fails with the machine's speed.
- The Test Framework runs tests one after another in a single Editor and ignores NUnit's `[Parallelizable]`. Running a suite in parallel takes one Editor per copy of the project, as [unity-cli](../unity-cli/SKILL.md#split-a-long-suite-across-editors) describes.
- Run tests headless in CI on every PR (`-runTests`, GameCI test-runner) and gate merges on them.
- Automate UI Toolkit interaction tests with the **UI Test Framework** — clicks, keyboard, and scroll against UXML — which closes the coverage gap on presenters and views.
- Convert pointer positions between panel points and pixels with the element's `scaledPixelsPerPoint`. Once an Editor window has been drawn, a game panel's points follow the display scale, so fixed positions pass or fail with the machine's display and the test order.
- Keep play-mode tests deterministic with fixed seeds, controlled `Time.timeScale`, and scene fixtures, so CI results mean something.
- Measure coverage with the **Code Coverage** package on critical assemblies rather than chasing a headline total; it covers the CoreCLR Editor and players and IL2CPP builds.
- Guard performance-critical paths with **Performance Testing** (`Unity.PerformanceTesting`, a core package) in CI, and mark custom spans with `TestRunProfiler`.
- Mark benchmarks `[Explicit]` so that ordinary runs skip them, and have the CI performance job select them by exact name, which still runs them.
- Enforce **Roslyn analyzers** (Microsoft.Unity.Analyzers with `.editorconfig` severities) as build-breaking, to catch Unity footguns mechanically — allocations in `Update`, null-comparison on `UnityEngine.Object`. Keep the serialization analyzer build-breaking too (see [runtime.md](./runtime.md)).
- Run **Project Auditor** (Window → Analysis → Project Auditor) in review, and in CI through batch mode (`-batchmode -quit -executeMethod` calling `new ProjectAuditor().Audit()`), for performance, memory, and obsolete-API findings. Its rules ship in `com.unity.project-auditor-rules`.
- Log through a leveled wrapper and strip verbose logs from release builds. A per-frame `Debug.Log` allocates a string and captures a stack trace even with the console closed.
