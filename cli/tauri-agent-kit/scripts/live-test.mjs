import { spawn } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { call, start } from "./cli.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const fixture = spawn(root + "target/debug/agent-kit-fixture.exe", [], {
  cwd: root,
  windowsHide: true,
  stdio: ["ignore", "pipe", "pipe"],
});
let stderr = "";
fixture.stderr.on("data", (chunk) => {
  stderr += chunk;
});
const outcomes = [];
try {
  let instance;
  for (let attempt = 0; attempt < 40; attempt++) {
    instance = (await call("list_instances")).find((value) => value.pid === fixture.pid);
    if (instance) break;
    if (fixture.exitCode !== null) throw new Error(`Fixture exited: ${stderr}`);
    await delay(250);
  }
  assert.ok(instance, `Fixture registration missing: ${stderr}`);
  const app = { instanceId: instance.instanceId };
  const target = { ...app, webviewId: "main" };
  let targets;
  for (let attempt = 0; attempt < 40; attempt++) {
    targets = await call("list_targets", app);
    if (targets.webviews.length === 2) break;
    await delay(250);
  }
  assert.equal(targets.webviews.length, 2);
  outcomes.push("two same-title windows addressed by exact labels");
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    const records = await call("get_ipc_calls", app);
    ready = records.records.some(
      (row) => row.data.command === "fixture_ready" && row.data.webviewId === target.webviewId,
    );
    if (ready) break;
    await delay(250);
  }
  assert.ok(ready, `Fixture startup incomplete: ${JSON.stringify(await call("diagnose", app))}`);
  let snapshot;
  for (let attempt = 0; attempt < 40; attempt++) {
    snapshot = await call("snapshot", target);
    if (snapshot.controls.some((value) => value.name === "Increment")) break;
    await delay(250);
  }
  assert.ok(snapshot.controls.some((value) => value.name === "Increment"));
  assert.equal(
    snapshot.controls.some((value) => value.value === "fixture-secret"),
    false,
  );
  const button = snapshot.controls.find((value) => value.name === "Increment");
  await call("click", { ...target, reference: button.reference });
  for (let attempt = 0; attempt < 40; attempt++) {
    snapshot = await call("snapshot", target);
    if (snapshot.text.includes("Increment1")) break;
    await delay(50);
  }
  assert.match(snapshot.text, /Increment1/);
  const stale = await start("click", { ...target, reference: button.reference }).result;
  assert.equal(stale.code, 1);
  assert.match(stale.stderr, /stale_reference/);
  outcomes.push("WebView click observed; stale reference rejected");
  const field = snapshot.controls.find(
    (value) => value.tag === "input" && value.name.includes("Message"),
  );
  await call("type_text", { ...target, reference: field.reference, text: "Bonjour 🦀" });
  snapshot = await call("snapshot", target);
  assert.ok(snapshot.controls.some((value) => value.value === "Bonjour 🦀"));
  await call("click", {
    ...target,
    reference: snapshot.controls.find((value) => value.name === "Echo").reference,
  });
  for (let attempt = 0; attempt < 40; attempt++) {
    snapshot = await call("snapshot", target);
    if (snapshot.text.includes("Bonjour 🦀")) break;
    await delay(50);
  }
  assert.match(snapshot.text, /Bonjour 🦀/);
  let ipc;
  for (let attempt = 0; attempt < 40; attempt++) {
    ipc = await call("get_ipc_calls", app);
    if (ipc.records.some((row) => row.data.command === "echo")) break;
    await delay(50);
  }
  assert.ok(ipc.records.some((row) => row.data.command === "echo"));
  outcomes.push("Unicode text, real Tauri IPC, response and instrumentation");
  const initialZoom = await call("set_zoom", { ...target, factor: 1.25 });
  assert.equal(initialZoom.current, 1.25);
  await call("set_zoom", { ...target, factor: initialZoom.previous });
  const capture = await call("screenshot", { ...target, output: root + "artifacts/fixture.png" });
  const png = await readFile(capture.path);
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  assert.equal(capture.width, png.readUInt32BE(16));
  assert.equal(capture.height, png.readUInt32BE(20));
  assert.ok(capture.dpiScale > 0);
  outcomes.push("controller zoom restored; native WebView PNG captured");
  await call("scroll", { ...target, x: 350, y: 350, deltaY: 600 });
  for (let attempt = 0; attempt < 40; attempt++) {
    snapshot = await call("snapshot", target);
    if (snapshot.controls.find((value) => value.name === "Increment").rect.y < 0) break;
    await delay(50);
  }
  assert.ok(snapshot.controls.find((value) => value.name === "Increment").rect.y < 0);
  await call("scroll", { ...target, x: 350, y: 350, deltaY: -600 });
  for (let attempt = 0; attempt < 40; attempt++) {
    snapshot = await call("snapshot", target);
    if (
      Math.abs(
        snapshot.controls.find((value) => value.name === "Increment").rect.y - button.rect.y,
      ) < 1
    )
      break;
    await delay(50);
  }
  assert.ok(
    Math.abs(snapshot.controls.find((value) => value.name === "Increment").rect.y - button.rect.y) <
      1,
  );
  outcomes.push("scroll changes observed geometry");
  if (process.env.AGENT_KIT_SKIP_NATIVE) {
    outcomes.push("native input skipped");
  } else {
    await call("focus_window", { ...app, windowId: "main" });
    snapshot = await call("snapshot", target);
    const native = await start("click", {
      ...target,
      reference: snapshot.controls.find((value) => value.name === "Increment").reference,
      mode: "windows",
    }).result;
    if (native.code !== 0) {
      assert.ok(
        !process.argv.includes("--require-native"),
        `Native input required: ${native.stderr}`,
      );
      assert.match(
        native.stderr,
        /native_target_not_foreground|native_webview_not_focused|native_hit_test_rejected|native_input_denied_or_partial/,
      );
      outcomes.push(`native mode refused safely: ${native.stderr}`);
    } else {
      for (let attempt = 0; attempt < 40; attempt++) {
        snapshot = await call("snapshot", target);
        if (snapshot.text.includes("Increment2")) break;
        await delay(50);
      }
      assert.match(snapshot.text, /Increment2/);
      outcomes.push("Windows click observed");
      await call("type_text", {
        ...target,
        reference: snapshot.controls.find(
          (value) => value.tag === "input" && value.name.includes("Message"),
        ).reference,
        text: "!",
        mode: "windows",
      });
      for (let attempt = 0; attempt < 40; attempt++) {
        snapshot = await call("snapshot", target);
        if (snapshot.controls.some((value) => value.value?.includes("!"))) break;
        await delay(50);
      }
      assert.ok(snapshot.controls.some((value) => value.value?.includes("!")));
      await call("press_key", { ...target, key: "Backspace", mode: "windows" });
      for (let attempt = 0; attempt < 40; attempt++) {
        snapshot = await call("snapshot", target);
        if (snapshot.controls.some((value) => value.value === "Bonjour 🦀")) break;
        await delay(50);
      }
      assert.ok(snapshot.controls.some((value) => value.value === "Bonjour 🦀"));
      outcomes.push("Windows text and Backspace effects observed");
    }
  }
  await writeFile(root + "artifacts/live-results.json", JSON.stringify({ outcomes }, null, 2));
  console.log(JSON.stringify({ outcomes }, null, 2));
} finally {
  fixture.kill();
  await new Promise((resolve) =>
    fixture.exitCode !== null || fixture.signalCode !== null
      ? resolve()
      : fixture.once("exit", resolve),
  );
}
