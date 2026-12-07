#!/usr/bin/env node
import { text } from "node:stream/consumers";
import { run } from "./run.js";

const interruption = new AbortController();
process.once("SIGINT", () => interruption.abort());

process.exitCode = await run(
  process.argv.slice(2),
  {
    out: (value) => process.stdout.write(value),
    err: (value) => process.stderr.write(value),
    stdin: () => text(process.stdin),
  },
  interruption.signal,
);
