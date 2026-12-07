import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import pkg from "../../package.json" with { type: "json" };
import { artifactPath, sha256File } from "../../src/core/cache";
import { run } from "../../src/run";
import { tools } from "../../src/tools/index";
import { isolateCache, tempDir, writeTree } from "../helpers";

async function cli(...argv: string[]) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await run(argv, {
    out: (text) => out.push(text),
    err: (text) => err.push(text),
    stdin: async () => Buffer.from(`é "a|b&c"\n`),
  });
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
    expect(help.out).toContain("reverse-engineer search <path> (--pattern <string> | --pattern-file <file>) [options]");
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
    expect((await cli("binary_inventory", "--help")).code).toBe(0);
  });

  test("an inline value that Git Bash turned into a Windows path is refused, a file value is not", async () => {
    const file = join(tempDir(), "a.txt");
    const rewritten = "C:/Program Files/Git/api/v1";
    writeFileSync(file, rewritten);
    const shell = process.env.MSYSTEM;
    process.env.MSYSTEM = "MINGW64";
    try {
      const refused = await cli("search", file, "--pattern", rewritten);
      expect(refused.code).toBe(2);
      expect(refused.err).toContain("--pattern-file");
      for (const value of [
        "C:/Users/me/AppData/Local/Temp/x",
        'z="C:/x"',
        "a=C:/x",
        "(C:/x",
        "-IC:/x",
        "_C:/x",
        String.raw`a=C:\a;D:\b`,
      ])
        expect((await cli("search", file, "--pattern", value)).code, value).toBe(2);
      for (const value of ["https://x", "ABC:/x", "file:///C:/x", "see C:/x", '{"path":"D:/x"}', String.raw`"C:\x"`])
        expect((await cli("search", file, "--pattern", value)).code, value).toBe(0);
      process.env.MSYS_NO_PATHCONV = "1";
      expect((await cli("search", file, "--pattern", rewritten)).code).toBe(0);
      delete process.env.MSYS_NO_PATHCONV;
      expect((await cli("search", file, "--pattern-file", file)).out).toContain("1 matches");
    } finally {
      if (shell === undefined) delete process.env.MSYSTEM;
      else process.env.MSYSTEM = shell;
    }
  });

  test("reads a pattern from stdin or from a file in the encodings PowerShell writes", async () => {
    const file = join(tempDir(), "a.txt");
    writeFileSync(file, 'x é "a|b&c" y\n');
    expect((await cli("search", file, "--pattern-file", "-")).out).toContain("1 matches");
    const utf16 = join(tempDir(), "p.txt");
    writeFileSync(utf16, Buffer.from('\uFEFFé "a|b&c"\r\n', "utf16le"));
    expect((await cli("search", file, "--pattern-file", utf16)).out).toContain("1 matches");
    writeFileSync(utf16, Buffer.from([0xe9]));
    const invalid = await cli("search", file, "--pattern-file", utf16);
    expect(invalid).toMatchObject({ code: 2, out: "" });
    expect(invalid.err).toContain("UTF-8");
    expect((await cli("search", file, "--pattern", "x", "--pattern-file", "-")).code).toBe(2);
  });

  test("-h is help in option position and a value after an option", async () => {
    const file = join(tempDir(), "a.txt");
    writeFileSync(file, "one -h two\n");
    expect((await cli("search", file, "--pattern", "-h")).out).toContain("1 matches");
    let read = false;
    const stdin = async () => {
      read = true;
      return Buffer.alloc(0);
    };
    const silent = { out: () => {}, err: () => {}, stdin };
    expect(await run(["search", file, "--pattern-file", "-", "--help"], silent)).toBe(0);
    expect(await run(["search", file, "--pattern-file", "-", "--nope"], silent)).toBe(2);
    expect(await run(["search", file, "--pattern-file", "-", "--max", "0"], silent)).toBe(2);
    expect(read).toBe(false);
    expect((await cli("search", "-h")).out).toContain("usage: reverse-engineer search");
  });

  test("a file the command cannot handle exits 1", async () => {
    const file = join(tempDir(), "a.txt");
    writeFileSync(file, "text\n");
    for (const argv of [
      ["binary-inventory", file],
      ["managed", file],
      ["electron-surface", file],
      ["buildinfo", file],
      ["decompile", file],
      ["read", file, "--start", "9"],
    ])
      expect(await cli(...argv), argv[0]).toMatchObject({ code: 1, out: "" });
  });

  test("decompile refuses a format without native code before looking for Ghidra", async () => {
    const file = join(tempDir(), "a.bin");
    for (const head of ["%PDF-1.7\n\0", "SQLite format 3\0", "bplist00\0", "\x1f\x8b\0"]) {
      writeFileSync(file, Buffer.from(head, "latin1"));
      expect((await cli("decompile", file)).err, head).toContain("is not native code");
    }
  });

  test("decompile prefers the function with code among homonyms, and lists several", async () => {
    isolateCache();
    const file = join(tempDir(), "a.bin");
    writeFileSync(file, Buffer.from([0, 1, 2, 3]));
    const rows = ["10\tdup\t6\tthunk\tvoid dup(void)", "20\tdup\t9\tcode\tvoid dup(void)"];
    const out = join(artifactPath(await sha256File(file), "ghidra"), "out");
    const cached = (lines: string[]) =>
      writeTree(out, {
        "status.txt": "ok",
        "strings.tsv": "",
        "functions.tsv": lines.join("\n"),
        "decompiled.c": "// ==== 20 dup ====\nvoid dup(void) {}\n",
      });
    cached(rows);
    expect((await cli("decompile", file, "--function", "dup")).out).toContain("void dup(void) {}");
    cached([...rows, "30\tdup\t9\tcode\tvoid dup(int)"]);
    const several = (await cli("decompile", file, "--function", "dup")).out;
    expect(several).toContain("2 functions match");
    expect(several).toContain("30 dup");
  });

  test("printed paths paste into any shell", async () => {
    const dir = tempDir();
    writeFileSync(join(dir, "a.txt"), "one\n");
    process.env.REVERSE_ENGINEER_MAX_BYTES = "1024";
    try {
      writeFileSync(join(dir, "long.txt"), "line\n".repeat(1000));
      const long = await cli("read", join(dir, "long.txt"), "--end", "900");
      expect(long.out).toMatch(/search "[^"\\]+\.txt" --pattern/);
    } finally {
      delete process.env.REVERSE_ENGINEER_MAX_BYTES;
    }
    if (process.platform === "win32") expect((await cli("triage", join(dir, "a.txt"))).out).not.toContain("\\");
  });

  test("search anchors match at each line, and archives left unsearched are named", async () => {
    const dir = tempDir();
    writeFileSync(join(dir, "a.js"), "const x = 1;\nimport y;\n");
    writeFileSync(join(dir, "app.asar"), Buffer.alloc(32));
    const result = await cli("search", dir, "--regex", "--pattern", "^import");
    expect(result.out).toContain("a.js:2:1");
    expect(result.out).toContain("app.asar");
  });

  test("the next step that triage suggests is a command line", async () => {
    const file = join(tempDir(), "a.txt");
    writeFileSync(file, "hello\n");
    expect((await cli("triage", file)).out).toContain("next: read <path>");
  });
});
