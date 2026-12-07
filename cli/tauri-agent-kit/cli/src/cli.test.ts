import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";
import { proof } from "./bridge.js";
import { commands } from "./commands.js";
import { run } from "./run.js";
import metadata from "../package.json" with { type: "json" };

const instanceId = randomUUID();
const target = ["--instance-id", instanceId, "--webview-id", "main"];
const png = Buffer.from("\x89PNG fixture", "latin1");
let directory: string;
let server: Server;
let requests: { method: string; params: Record<string, unknown> }[];
let replies: Record<string, unknown>;
const localAppData = process.env.LOCALAPPDATA;

async function cli(...argv: string[]) {
  let out = "";
  let err = "";
  const code = await run(argv, {
    out: (text) => (out += text),
    err: (text) => (err += text),
    stdin: async () => Buffer.from("from stdin\r\n"),
  });
  return { code, out, err };
}

async function startBridge(advanced: boolean) {
  const secret = "ab".repeat(32);
  const endpoint = `\\\\.\\pipe\\tauri-agent-kit-${randomUUID()}`;
  server = createServer((socket) => {
    let nonce = "";
    socket.on("error", () => {});
    socket.on("data", (chunk) => {
      const value = JSON.parse(chunk.toString());
      if (!nonce) {
        nonce = value.nonce;
        socket.write(
          JSON.stringify({ proof: proof(secret, `${nonce}:server`), instanceId }) + "\n",
        );
        return;
      }
      requests.push({ method: value.method, params: value.params });
      const reply = replies[value.method] ?? { done: true };
      socket.end(
        JSON.stringify(
          reply instanceof Error
            ? { id: nonce, error: reply.message }
            : { id: nonce, result: reply },
        ) + "\n",
      );
    });
  });
  await new Promise<void>((resolve) => server.listen(endpoint, resolve));
  const registry = join(directory, "tauri-agent-kit", "instances");
  mkdirSync(registry, { recursive: true });
  writeFileSync(
    join(registry, `${instanceId}.json`),
    JSON.stringify({
      version: 1,
      instanceId,
      pid: process.pid,
      startedAt: 1,
      app: "fixture",
      endpoint,
      secret,
      advanced,
    }),
  );
}

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), "agent-kit-cli-"));
  process.env.LOCALAPPDATA = directory;
  requests = [];
  replies = {};
  await startBridge(true);
});
afterEach(async () => {
  process.env.LOCALAPPDATA = localAppData;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  rmSync(directory, { recursive: true, force: true });
});

describe("command line", () => {
  it("runs the packed entry point", () => {
    const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
    const result = spawnSync(process.execPath, [entry, "--version"], { encoding: "utf8" });
    expect(result).toMatchObject({ status: 0, stdout: `${metadata.version}\n`, stderr: "" });
    expect(spawnSync(process.execPath, [entry]).status).toBe(2);
  });

  it("lists every command and documents its options", async () => {
    const help = await cli("--help");
    expect(help.code).toBe(0);
    for (const command of commands) expect(help.out).toContain(`  ${command.name} `);
    const zoom = await cli("set-zoom", "--help");
    expect(zoom.out).toMatch(/--factor <number>.*0\.25\.\.5/);
    expect((await cli("press-key", "--help")).out).toContain("<Enter|Tab|");
  });

  it("rejects wrong usage with exit code 2 before contacting an application", async () => {
    for (const [argv, message] of [
      [[], "Usage:"],
      [["mcp"], "Unknown command"],
      [["--advanced"], "Unknown command"],
      [["snapshot"], "Missing --instance-id"],
      [["snapshot", "--instance-id", "nope", "--webview-id", "main"], "--instance-id"],
      [["snapshot", ...target, "extra"], "Unexpected argument"],
      [["snapshot", ...target, "--webview-id", "other"], "--webview-id given twice"],
      [["snapshot", ...target, "--advanced"], "Unknown option --advanced"],
      [["set-zoom", ...target, "--factor", "99"], "--factor"],
      [["set-zoom", ...target, "--factor", ""], "--factor"],
      [["click", ...target, "--reference", "--mode"], "Missing value for --reference"],
      [["click", ...target, "--reference", "e1", "--mode", "fast"], "--mode"],
      [["type-text", ...target, "--reference", "e1"], "Missing --text"],
      [["type-text", ...target, "--reference", "e1", "--text", "a", "--text-file", "-"], "both"],
      [["screenshot", ...target, "--output", "shot.txt"], ".png"],
      [["invoke-command", ...target, "--advanced", "--command", "x", "--args", "[1]"], "--args"],
      [["evaluate-js", ...target, "--expression", "1"], "--advanced"],
    ] as const) {
      const result = await cli(...argv);
      expect(result.code, argv.join(" ")).toBe(2);
      expect(result.out).toBe("");
      expect(result.err).toContain(message);
    }
    expect(requests).toEqual([]);
  });

  it("lists live instances without their secret", async () => {
    const result = await cli("list-instances");
    expect(result.code).toBe(0);
    expect(JSON.parse(result.out)).toEqual([
      { instanceId, app: "fixture", pid: process.pid, startedAt: 1, advanced: true },
    ]);
    rmSync(join(directory, "tauri-agent-kit"), { recursive: true });
    const empty = await cli("list-instances");
    expect(empty).toMatchObject({ code: 0, out: "[]\n" });
    expect(empty.err).toContain("TAURI_AGENT_KIT");
  });

  it("sends typed parameters and defaults to the application", async () => {
    await cli("scroll", ...target, "--x", "1", "--y", "2.5", "--delta-y", "-600");
    await cli("click", ...target, "--reference", "e1");
    await cli("get_logs", "--instance-id", instanceId);
    expect(requests).toEqual([
      { method: "scroll", params: { instanceId, webviewId: "main", x: 1, y: 2.5, deltaY: -600 } },
      {
        method: "click",
        params: { instanceId, webviewId: "main", reference: "e1", mode: "webview" },
      },
      { method: "get_logs", params: { instanceId, after: 0, limit: 50 } },
    ]);
  });

  it("reads text from a value, a file or stdin", async () => {
    const file = join(directory, "text.txt");
    writeFileSync(file, "﻿Bonjour 🦀\r\n");
    const type = ["type-text", ...target, "--reference", "e1"];
    await cli(...type, "--text=--literal=1");
    await cli(...type, "--text", "");
    await cli(...type, "--text-file", file);
    await cli(...type, "--text-file", "-");
    expect(requests.map((request) => request.params.text)).toEqual([
      "--literal=1",
      "",
      "Bonjour 🦀",
      "from stdin",
    ]);
  });

  it("refuses a value that Git Bash rewrote or that is not text, before sending anything", async () => {
    const shell = process.env.MSYSTEM;
    process.env.MSYSTEM = "MINGW64";
    const type = ["type-text", ...target, "--reference", "e1"];
    try {
      const refused = await cli(...type, "--text", "C:/Program Files/Git/api/v1");
      expect(refused.code).toBe(2);
      expect(refused.err).toContain("--text-file");
      for (const value of [
        "C:/Users/me/AppData/Local/Temp/x",
        'z="C:/x"',
        "a=C:/x",
        "(C:/x",
        "-IC:/x",
        "_C:/x",
        String.raw`a=C:\a;D:\b`,
      ])
        expect((await cli(...type, "--text", value)).code, value).toBe(2);
      expect(requests).toEqual([]);
      expect((await cli(...type, "--text", '{"path":"D:/x"}')).code).toBe(0);
      requests = [];
    } finally {
      if (shell === undefined) delete process.env.MSYSTEM;
      else process.env.MSYSTEM = shell;
    }
    const file = join(directory, "ansi.txt");
    writeFileSync(file, Buffer.from([0xe9]));
    expect((await cli(...type, "--text-file", file)).err).toContain("UTF-8");
    expect(requests).toEqual([]);
    writeFileSync(file, Buffer.from("\uFEFFé\r\n", "utf16le"));
    await cli(...type, "--text-file", file);
    await cli(...type, "--text", "-h");
    expect(requests.map((request) => request.params.text)).toEqual(["é", "-h"]);
  });

  it("reports a wrong option without waiting for stdin", async () => {
    let read = false;
    const stdin = async () => {
      read = true;
      return Buffer.alloc(0);
    };
    const terminal = { out: () => {}, err: () => {}, stdin };
    const type = ["type-text", "--text-file", "-", "--webview-id", "main", "--reference", "e1"];
    expect(await run([...type, "--instance-id", "nope"], terminal)).toBe(2);
    expect(await run([...type, "--instance-id", instanceId, "--mode", "fast"], terminal)).toBe(2);
    expect(read).toBe(false);
  });

  it("shortens snapshot geometry and leaves out empty control fields", async () => {
    const rect = { x: 21.200000762939453, y: -3 };
    replies.snapshot = {
      snapshotId: "s",
      text: "hi",
      controls: [
        { reference: "s:0", role: null, value: "", rect, disabled: false },
        { reference: "s:1", role: "tab", value: "", rect, disabled: true },
      ],
    };
    expect(JSON.parse((await cli("snapshot", ...target)).out)).toEqual({
      snapshotId: "s",
      text: "hi",
      controls: [
        { reference: "s:0", value: "", rect: { x: 21.2, y: -3 } },
        { reference: "s:1", role: "tab", value: "", rect: { x: 21.2, y: -3 }, disabled: true },
      ],
    });
  });

  it("writes a screenshot to a PNG file and prints its absolute path", async () => {
    replies.screenshot = {
      data: png.toString("base64"),
      source: "webview2-capture-preview",
      zoom: 1,
      width: 10,
      height: 20,
      dpiScale: 1,
    };
    const output = join(directory, "new", "shot.png");
    const chosen = JSON.parse((await cli("screenshot", ...target, "--output", output)).out);
    expect(chosen).toMatchObject({ path: output, width: 10, height: 20 });
    expect(chosen.data).toBeUndefined();
    expect(readFileSync(output)).toEqual(png);
    const automatic = JSON.parse((await cli("screenshot", ...target)).out);
    expect(isAbsolute(automatic.path)).toBe(true);
    expect(existsSync(automatic.path)).toBe(true);
    rmSync(automatic.path);
  });

  it("reports an application error on stderr with exit code 1", async () => {
    replies.click = new Error("stale_reference");
    const result = await cli("click", ...target, "--reference", "e1");
    expect(result).toMatchObject({ code: 1, out: "" });
    expect(result.err).toContain("stale_reference. Run snapshot");
    replies.invoke_command = new Error("javascript_exception");
    const invoke = await cli("invoke-command", ...target, "--advanced", "--command", "echo");
    expect(invoke.err).toContain("permissions");
    expect(invoke.err).not.toContain("try/catch");
    const unknown = await cli("diagnose", "--instance-id", randomUUID());
    expect(unknown.code).toBe(1);
    expect(unknown.err).toContain("list-instances");
  });

  it("sends advanced commands only when the caller and the application both enable them", async () => {
    const invoke = ["invoke-command", ...target, "--advanced", "--command", "echo"];
    expect((await cli(...invoke, "--args", '{"message":"hi"}')).code).toBe(0);
    expect(requests).toEqual([
      {
        method: "invoke_command",
        params: { instanceId, webviewId: "main", command: "echo", args: { message: "hi" } },
      },
    ]);
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await startBridge(false);
    const denied = await cli(...invoke);
    expect(denied.code).toBe(1);
    expect(denied.err).toContain("application");
    expect(requests).toHaveLength(1);
  });
});
