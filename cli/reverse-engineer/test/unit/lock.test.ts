import { spawn } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { withLock } from "../../src/core/lock";
import { tempDir } from "../helpers";

const deadPid = async (): Promise<number> => {
  const child = spawn(process.execPath, ["-e", ""]);
  await new Promise((resolve) => child.once("exit", resolve));
  return child.pid as number;
};

test("jobs on one lock run one at a time and the lock file goes away, also after a failure", async () => {
  const file = join(tempDir(), "x.lock");
  let active = 0;
  let peak = 0;
  const job = async () => {
    peak = Math.max(peak, ++active);
    await new Promise((resolve) => setTimeout(resolve, 20));
    active--;
  };
  await Promise.all([withLock(file, job, 5), withLock(file, job, 5), withLock(file, job, 5)]);
  expect(peak).toBe(1);
  await expect(withLock(file, () => Promise.reject(new Error("boom")), 5)).rejects.toThrow("boom");
  expect(existsSync(file)).toBe(false);
});

test("a lock left by a dead process is taken over by one waiter at a time", async () => {
  const file = join(tempDir(), "x.lock");
  writeFileSync(file, JSON.stringify({ pid: await deadPid(), startedAt: Date.now() }));
  let active = 0;
  let peak = 0;
  const job = async () => {
    peak = Math.max(peak, ++active);
    await new Promise((resolve) => setTimeout(resolve, 10));
    active--;
  };
  await Promise.all(Array.from({ length: 6 }, () => withLock(file, job, 2)));
  expect(peak).toBe(1);
});
