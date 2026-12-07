import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { call as callCli, start } from "./cli.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const fixture = spawn(root + "target/debug/agent-kit-fixture.exe", [], {
  cwd: root,
  windowsHide: true,
  env: { ...process.env, AGENT_KIT_ADVANCED: "1" },
  stdio: "ignore",
});
const secondaryEnvironment = { ...process.env };
delete secondaryEnvironment.AGENT_KIT_ADVANCED;
const secondary = spawn(root + "target/debug/agent-kit-fixture.exe", [], {
  cwd: root,
  windowsHide: true,
  env: secondaryEnvironment,
  stdio: "ignore",
});
const advancedCommands = new Set(["evaluate_js", "invoke_command"]);
const call = (name, options) => callCli(name, options, { advanced: advancedCommands.has(name) });
try {
  let instance;
  for (let attempt = 0; attempt < 40; attempt++) {
    instance = (await call("list_instances")).find((value) => value.pid === fixture.pid);
    if (instance) break;
    await delay(100);
  }
  assert.ok(instance);
  let other;
  for (let attempt = 0; attempt < 40; attempt++) {
    other = (await call("list_instances")).find((value) => value.pid === secondary.pid);
    if (other) break;
    await delay(100);
  }
  assert.ok(other);
  assert.notEqual(instance.instanceId, other.instanceId);
  const probe = { webviewId: "main", expression: "true" };
  const denied = await start(
    "evaluate_js",
    { instanceId: other.instanceId, ...probe },
    { advanced: true },
  ).result;
  assert.equal(denied.code, 1);
  const unflagged = await start("evaluate_js", { instanceId: instance.instanceId, ...probe })
    .result;
  assert.equal(unflagged.code, 2);
  const app = { instanceId: instance.instanceId };
  const target = { ...app, webviewId: "main" };
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    const diagnosis = await call("diagnose", app);
    ready =
      diagnosis.webviews.length === 2 &&
      diagnosis.readiness.every(
        (value) => value.responsive && value.document.readyState === "complete",
      );
    if (ready) break;
    await delay(100);
  }
  assert.ok(ready, "Fixture document must finish navigating before security probes");
  await call("evaluate_js", { ...target, expression: "document.readyState" });
  const baseline = await call("set_zoom", { ...target, factor: 1 });
  const blocking = call("evaluate_js", {
    ...target,
    expression: "new Promise(resolve=>setTimeout(()=>resolve(true),3000))",
  });
  await delay(1000);
  const queued = start("set_zoom", { ...target, factor: 3 });
  await delay(1000);
  assert.equal(queued.child.exitCode, null, "The zoom must still be queued when it is stopped");
  queued.child.kill();
  assert.notEqual((await queued.result).code, 0);
  await blocking;
  const after = await call("set_zoom", { ...target, factor: baseline.previous });
  assert.equal(after.previous, 1, "Cancelled queued zoom must not execute");
  const snapshot = await call("snapshot", target);
  const field = snapshot.controls.find((value) => value.name.includes("Message"));
  assert.ok(field);
  await call("evaluate_js", {
    ...target,
    expression:
      "window.fixtureClicks=0;document.addEventListener('click',()=>window.fixtureClicks++)",
  });
  const invalid = await start("type_text", {
    ...target,
    reference: field.reference,
    text: "invalid\ntext",
  }).result;
  assert.equal(invalid.code, 1);
  assert.equal(await call("evaluate_js", { ...target, expression: "window.fixtureClicks" }), 0);
  await call("evaluate_js", {
    ...target,
    expression:
      "(() => { const field=document.querySelector('#message'); field.onmousedown=event=>{event.preventDefault();setTimeout(()=>field.focus(),100)}; return true })()",
  });
  await call("type_text", { ...target, reference: field.reference, text: "delayed" });
  assert.equal(
    await call("evaluate_js", {
      ...target,
      expression: "document.querySelector('#message').value",
    }),
    "delayed",
  );
  await call("evaluate_js", {
    ...target,
    expression:
      "(() => { const field=document.querySelector('#message'); field.blur(); field.onmousedown=event=>event.preventDefault(); return true })()",
  });
  const unfocused = await start("type_text", {
    ...target,
    reference: field.reference,
    text: "forbidden",
  }).result;
  assert.equal(unfocused.code, 1);
  assert.match(unfocused.stderr, /editable_target_lost_focus/);
  assert.equal(
    await call("evaluate_js", {
      ...target,
      expression: "document.querySelector('#message').value",
    }),
    "delayed",
  );
  const ipc = await call("invoke_command", {
    ...target,
    command: "echo",
    args: { message: "advanced-echo" },
  });
  assert.equal(ipc, "advanced-echo");
  await call("evaluate_js", {
    ...target,
    expression: "setTimeout(()=>{const end=Date.now()+3000;while(Date.now()<end){}},50);true",
  });
  await delay(100);
  const started = Date.now();
  const diagnosis = await call("diagnose", app);
  assert.equal(diagnosis.rustResponsive, true);
  assert.ok(diagnosis.readiness.some((value) => !value.responsive));
  assert.ok(Date.now() - started < 2500);
  console.log(
    JSON.stringify({
      cancelledQueue: "passed",
      invalidTextHasNoClick: "passed",
      advancedIpc: "passed",
      blockedJavaScriptDiagnosis: "passed",
      multiInstance: "passed",
      advancedGate: "passed",
      delayedFocus: "passed",
      unfocusedTextRejected: "passed",
    }),
  );
} finally {
  fixture.kill();
  secondary.kill();
  await new Promise((resolve) =>
    fixture.exitCode !== null || fixture.signalCode !== null
      ? resolve()
      : fixture.once("exit", resolve),
  );
  await new Promise((resolve) =>
    secondary.exitCode !== null || secondary.signalCode !== null
      ? resolve()
      : secondary.once("exit", resolve),
  );
}
