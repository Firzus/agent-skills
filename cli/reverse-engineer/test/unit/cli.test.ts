import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import pkg from "../../package.json" with { type: "json" };
import { rewrittenByGitBash } from "../../src/args";
import { run } from "../../src/run";
import { tools } from "../../src/tools/index";
import { isolateCache, tempDir } from "../helpers";

async function cli(...argv: string[]) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await run(argv, { out: (text) => out.push(text), err: (text) => err.push(text) });
  return { code, out: out.join("\n"), err: err.join("\n") };
}

describe("command line", () => {
  test("help lists every command and version prints the package version", async () => {
    const help = await cli("--help");
    expect(help.code).toBe(0);
    for (const tool of tools) expect(help.out).toContain(`  ${tool.name} `);
    expect(await cli("--version")).toEqual({ code: 0, out: pkg.version, err: "" });
  });

  test("command help documents each option with its type, limits and default", async () => {
    const help = await cli("search", "--help");
    expect(help.code).toBe(0);
    expect(help.out).toContain("reverse-engineer search <path> --pattern <string> [options]");
    expect(help.out).toMatch(/--ignore-case\b/);
    expect(help.out).toMatch(/--max <integer>.*1\.\.500.*default 40/);
    expect((await cli("binary-inventory", "--help")).out).toMatch(/--part <summary\|sections\|/);
  });

  test("usage errors exit 2 on stderr and leave stdout empty", async () => {
    for (const [argv, message] of [
      [[], "usage:"],
      [["mcp"], "unknown command: mcp"],
      [["triage"], "missing <path>"],
      [["triage", "a", "b"], "unexpected argument: b"],
      [["search", "a"], "missing --pattern"],
      [["search", "a", "--pattern", "--regex"], "missing value for --pattern"],
      [["search", "a", "--pattern", "x", "--max", ""], "--max"],
      [["search", "a", "--pattern", "x", "--max", "many"], "--max"],
      [["search", "a", "--pattern", "x", "--pattern", "y"], "--pattern given twice"],
      [["search", "a", "--pattern", "x", "--regex=maybe"], "--regex"],
      [["search", "a", "--nope", "x"], "unknown option --nope"],
    ] as const) {
      const result = await cli(...argv);
      expect(result.code, argv.join(" ")).toBe(2);
      expect(result.out).toBe("");
      expect(result.err).toContain(message);
    }
  });

  test("a runtime failure exits 1 on stderr", async () => {
    const result = await cli("triage", join(tempDir(), "absent.bin"));
    expect(result.code).toBe(1);
    expect(result.out).toBe("");
    expect(result.err).toContain("absent.bin");
  });

  test("runs a command, under its dashed or underscored name", async () => {
    isolateCache();
    const file = join(tempDir(), "a.txt");
    writeFileSync(file, "one --two three\n");
    const result = await cli("search", file, "--pattern=--two");
    expect(result.code).toBe(0);
    expect(result.out).toContain(":1:5:");
    expect((await cli("binary_inventory", file)).code).toBe(0);
  });

  test("an option value that Git Bash turned into a Windows path is reported", () => {
    const git = { MSYSTEM: "MINGW64" };
    expect(rewrittenByGitBash({ pattern: "C:/Program Files/Git/api/v1" }, git)).toContain("MSYS_NO_PATHCONV=1");
    expect(rewrittenByGitBash({ pattern: "C:/Program Files/Git/api/v1" }, {})).toBeUndefined();
    expect(rewrittenByGitBash({ path: "C:/Program Files/Git/a", pattern: "/api" }, git)).toBeUndefined();
  });

  test("the next step that triage suggests is a command line", async () => {
    const file = join(tempDir(), "a.txt");
    writeFileSync(file, "hello\n");
    expect((await cli("triage", file)).out).toContain("next: read <path>");
  });
});
