#!/usr/bin/env node
import { run } from "./run";

// exitCode rather than exit(): a piped stdout must drain first.
process.exitCode = await run(process.argv.slice(2), { out: console.log, err: console.error });
