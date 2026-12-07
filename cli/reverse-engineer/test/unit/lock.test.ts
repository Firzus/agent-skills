import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { withLock } from "../../src/core/lock";
import { runTool } from "../../src/core/process";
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

test("a lock whose owner died waits for the third-party tool it started", async () => {
  const file = join(tempDir(), "x.lock");
  const tool = spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"]);
  writeFileSync(file, JSON.stringify({ pid: await deadPid(), toolPid: tool.pid, startedAt: Date.now() }));
  let ran = false;
  const waiting = withLock(file, async () => void (ran = true), 5);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(ran).toBe(false);
  tool.kill();
  await waiting;
  expect(ran).toBe(true);
});

test("the lock records the tool that its job starts", async () => {
  const file = join(tempDir(), "x.lock");
  await withLock(file, async () => {
    const running = runTool(process.execPath, ["-e", "setTimeout(() => {}, 100)"], {
      env: process.env,
      timeoutMs: 5000,
    });
    expect(JSON.parse(readFileSync(file, "utf8"))).toMatchObject({ pid: process.pid, toolPid: expect.any(Number) });
    await running;
  });
});
