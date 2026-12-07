import { mkdir, readdir, rename, rm } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { exists } from "./cache";

/**
 * Fills a new sibling folder, then moves it into place, so readers never see a partial tree and a
 * third-party tool that outlives a killed command keeps writing to a folder nobody reads.
 * Call it under the lock of the target: folders left by interrupted builds are deleted on the way.
 */
export async function buildStaged<T>(target: string, fill: (work: string) => Promise<T>): Promise<T> {
  await removeLeftovers(target);
  const suffix = `${process.pid}-${Date.now()}`;
  const work = `${target}.tmp-${suffix}`;
  await mkdir(work, { recursive: true });
  try {
    const result = await fill(work);
    await publish(work, target, `${target}.old-${suffix}`);
    // A tool still running at the start may have released its folder since.
    await removeLeftovers(target);
    return result;
  } catch (error) {
    await rm(work, { recursive: true, force: true }).catch(() => {});
    throw error;
  }
}

async function removeLeftovers(target: string): Promise<void> {
  const parent = dirname(target);
  const prefixes = [`${basename(target)}.tmp-`, `${basename(target)}.old-`];
  for (const name of await readdir(parent).catch(() => [] as string[])) {
    if (prefixes.some((prefix) => name.startsWith(prefix)))
      await rm(join(parent, name), { recursive: true, force: true }).catch(() => {});
  }
}

/**
 * An older tree is renamed aside, then deleted. Renames refused while a file is open (a reader, an
 * antivirus scan on Windows) are retried; if the swap still fails, the older tree is put back.
 */
async function publish(work: string, target: string, old: string): Promise<void> {
  const hadTarget = await exists(target);
  if (hadTarget) await retrying(() => rename(target, old));
  try {
    await retrying(() => rename(work, target));
  } catch (error) {
    if (hadTarget) await rename(old, target).catch(() => {});
    throw error;
  }
  await rm(old, { recursive: true, force: true }).catch(() => {});
}

/** Retries a rename that Windows refuses while another handle is open on the folder. */
async function retrying(op: () => Promise<void>): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await op();
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (attempt >= 5 || (code !== "EPERM" && code !== "EBUSY" && code !== "EACCES")) throw error;
      await new Promise((resolve) => setTimeout(resolve, 100 * attempt));
    }
  }
}
