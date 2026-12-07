import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { buildStaged } from "../../src/core/staging";
import { tempDir } from "../helpers";

test("a build replaces the target only once it is complete", async () => {
  const dir = tempDir();
  const target = join(dir, "tree");
  await buildStaged(target, async (work) => writeFileSync(join(work, "a"), "1"));
  const failing = buildStaged(target, async (work) => {
    writeFileSync(join(work, "a"), "partial");
    throw new Error("stopped");
  });
  await expect(failing).rejects.toThrow("stopped");
  expect(readFileSync(join(target, "a"), "utf8")).toBe("1");
  expect(readdirSync(dir)).toEqual(["tree"]);
});

test("what an interrupted build left behind never reaches the target", async () => {
  const dir = tempDir();
  const target = join(dir, "tree");
  const orphan = join(dir, "tree.tmp-1-1");
  mkdirSync(orphan);
  await buildStaged(target, async (work) => {
    expect(existsSync(orphan)).toBe(false);
    // A tool that outlived its command keeps writing to its own folder.
    mkdirSync(orphan);
    writeFileSync(join(orphan, "status.txt"), "late");
    writeFileSync(join(work, "a"), "2");
  });
  expect(readdirSync(target)).toEqual(["a"]);
});
