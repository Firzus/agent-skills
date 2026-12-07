import pkg from "../package.json" with { type: "json" };
import { commandHelp, parseArgs, rewrittenByGitBash, UsageError } from "./args";
import { fit } from "./core/budget";
import { tools } from "./tools/index";

export interface Output {
  out(text: string): void;
  err(text: string): void;
}

function help(): string {
  const width = Math.max(...tools.map((t) => t.name.length));
  return [
    `reverse-engineer ${pkg.version}: read-only reverse engineering of local files; never runs the target.`,
    "",
    "usage: reverse-engineer <command> <path> [--option value ...]",
    "       reverse-engineer <command> --help",
    "",
    "commands:",
    ...tools.map((t) => `  ${t.name.padEnd(width)}  ${t.summary}`),
    "",
    "Start with triage on an unknown file. Results go to stdout, at most 8 KB; a longer one ends with the",
    "path of a file that holds all of it. Numbers may be hexadecimal (0x1f0).",
    "Exit codes: 0 done, 1 the command failed, 2 wrong usage.",
    "",
    "example: reverse-engineer search ./app.asar --pattern exposeInMainWorld --glob '*.js'",
  ].join("\n");
}

/** Runs one command line and returns its exit code. */
export async function run(argv: string[], output: Output): Promise<number> {
  const [command, ...rest] = argv;
  if (command === "-h" || command === "--help") {
    output.out(help());
    return 0;
  }
  if (command === "--version") {
    output.out(pkg.version);
    return 0;
  }
  if (command === undefined) {
    output.err(help());
    return 2;
  }
  const tool = tools.find((t) => t.name === command.replace(/_/g, "-"));
  if (!tool) {
    output.err(`unknown command: ${command}\ncommands: ${tools.map((t) => t.name).join(", ")}`);
    return 2;
  }
  if (rest.includes("--help") || rest.includes("-h")) {
    output.out(commandHelp(tool));
    return 0;
  }
  try {
    const args = parseArgs(tool, rest);
    const note = rewrittenByGitBash(args);
    if (note) output.err(note);
    output.out(await fit(await tool.run(args as never), tool.name));
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof UsageError) {
      output.err(`${message}\nsee: reverse-engineer ${tool.name} --help`);
      return 2;
    }
    output.err(`${tool.name} failed: ${message}`);
    return 1;
  }
}
