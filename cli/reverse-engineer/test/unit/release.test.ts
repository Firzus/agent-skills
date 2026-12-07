import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";

const root = join(import.meta.dirname, "..", "..");
const json = (file: string) => JSON.parse(readFileSync(join(root, file), "utf8"));

describe("release metadata", () => {
  test("the lockfile and the pinned commands match package.json", () => {
    const { version } = json("package.json");
    expect(json("package-lock.json").version).toBe(version);
    const skill = join("..", "..", "skills", "engineering", "reverse-engineer", "SKILL.md");
    for (const file of ["README.md", skill]) {
      const pinned = [...readFileSync(join(root, file), "utf8").matchAll(/reverse-engineer@([0-9][\w.-]*)/g)];
      expect(pinned.length, file).toBeGreaterThan(0);
      for (const [, found] of pinned) expect(found, file).toBe(version);
    }
  });

  test("every bundled dependency has a third-party notice", () => {
    const buildOnly = new Set(["@types/node", "typescript", "vite-plus"]);
    const bundled = Object.keys(json("package.json").devDependencies).filter((name) => !buildOnly.has(name));
    const listed = readFileSync(join(root, "THIRD_PARTY_NOTICES.md"), "utf8")
      .split("\n")
      .filter((line) => line.startsWith("| "))
      .map((line) => line.split("|")[1]?.trim());
    expect(listed).toEqual(expect.arrayContaining(bundled));
  });
});
