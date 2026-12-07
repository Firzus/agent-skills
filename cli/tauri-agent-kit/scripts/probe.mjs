import { fileURLToPath } from "node:url";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { call } from "./cli.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const instances = await call("list_instances");
const matches = instances.filter((value) => value.app === process.argv[2]);
assert.equal(matches.length, 1, `Expected one matching instance: ${JSON.stringify(instances)}`);
const instanceId = matches[0].instanceId;
const targets = await call("list_targets", { instanceId });
const view = targets.webviews.find((value) => value.webviewId === "main");
assert.ok(view);
const target = { instanceId, webviewId: view.webviewId };
const diagnostic = await call("diagnose", { instanceId });
let snapshot = await call("snapshot", target);
if (process.argv[3]) {
  const buttons = snapshot.controls.filter(
    (value) => value.tag === "button" && value.name === process.argv[3],
  );
  assert.equal(buttons.length, 1, "Expected one observed button");
  await call("click", {
    ...target,
    reference: buttons[0].reference,
    mode: process.argv[4] ?? "webview",
  });
  snapshot = await call("snapshot", target);
}
const zoom = await call("set_zoom", { ...target, factor: 1.1 });
await call("set_zoom", { ...target, factor: zoom.previous });
const slug = process.argv[2].replace(/[^a-z0-9-]/gi, "-");
await call("screenshot", { ...target, output: root + `artifacts/${slug}.png` });
const result = {
  app: matches[0].app,
  diagnostic,
  controls: snapshot.controls,
  textLength: snapshot.text.length,
  zoomRestored: zoom.previous,
  screenshot: `artifacts/${slug}.png`,
};
await writeFile(root + `artifacts/${slug}-probe.json`, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
