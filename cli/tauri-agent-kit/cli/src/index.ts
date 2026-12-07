#!/usr/bin/env node
import { buffer } from "node:stream/consumers";
import { run } from "./run.js";

const interruption = new AbortController();
process.once("SIGINT", () => {
  interruption.abort();
  process.stdin.destroy();
});

process.exitCode = await run(
  process.argv.slice(2),
  {
    out: (value) => process.stdout.write(value),
    err: (value) => process.stderr.write(value),
    stdin: () =>
      buffer(process.stdin).catch((error: unknown) => {
        throw interruption.signal.aborted ? new Error("Interrupted; nothing was sent") : error;
      }),
  },
  interruption.signal,
);
