import { mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

interface Holder {
  pid: number;
  startedAt: number;
}

// Longer than any job: a third-party tool is stopped after 15 minutes. Past this age the recorded
// process id may belong to another program.
const MAX_AGE_MS = 20 * 60_000;
// A holder writes its content right after creating the file: an unreadable lock is only stale once old.
const WRITE_GRACE_MS = 10_000;

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

function age(file: string): number | undefined {
  try {
    return Date.now() - statSync(file).mtimeMs;
  } catch {
    return undefined;
  }
}

function holder(file: string): Holder | undefined {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Holder;
  } catch {
    return undefined;
  }
}

function isStale(file: string): boolean {
  const current = holder(file);
  if (!current) return (age(file) ?? 0) > WRITE_GRACE_MS;
  return Date.now() - current.startedAt > MAX_AGE_MS || !alive(current.pid);
}

function remove(file: string): void {
  try {
    unlinkSync(file);
  } catch {
    // already gone
  }
}

/** Creates the file, or returns false when it exists (or, on Windows, is still being deleted). */
function create(file: string, content: string): boolean {
  try {
    writeFileSync(file, content, { flag: "wx" });
    return true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "EEXIST" || code === "EPERM" || code === "EBUSY") return false;
    throw error;
  }
}

/** Removes a stale lock. A second file makes the check and the removal one step among waiters. */
function removeStale(file: string): void {
  const guard = `${file}.steal`;
  if ((age(guard) ?? 0) > WRITE_GRACE_MS) remove(guard);
  if (!create(guard, "")) return;
  try {
    if (isStale(file)) remove(file);
  } finally {
    remove(guard);
  }
}

/**
 * Runs a job while holding a lock file, across processes: each command is its own process, and two
 * of them must not build the same cache entry. The job must check the cache again: the previous holder may have filled it.
 */
export async function withLock<T>(file: string, job: () => Promise<T>, pollMs = 250): Promise<T> {
  mkdirSync(dirname(file), { recursive: true });
  const self: Holder = { pid: process.pid, startedAt: Date.now() };
  let announced = false;
  let denied = 0;
  for (;;) {
    self.startedAt = Date.now();
    if (create(file, JSON.stringify(self))) break;
    if (age(file) === undefined) {
      if (++denied > 40) throw new Error(`cannot create ${file}`);
    } else {
      denied = 0;
      if (isStale(file)) removeStale(file);
      else if (!announced && holder(file)?.pid !== process.pid) {
        announced = true;
        console.error("waiting for another reverse-engineer command that is processing the same file");
      }
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  try {
    return await job();
  } finally {
    const current = holder(file);
    if (current?.pid === self.pid && current.startedAt === self.startedAt) remove(file);
  }
}
