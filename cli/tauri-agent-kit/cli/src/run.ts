import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { z } from "zod";
import metadata from "../package.json" with { type: "json" };
import { commandHelp, HelpRequest, parseArgs, UsageError } from "./args.js";
import { manifests, request, resolveInstance } from "./bridge.js";
import { commands, type Command } from "./commands.js";

export interface Terminal {
  out(text: string): void;
  err(text: string): void;
  stdin(): Promise<Buffer>;
}

const captureSchema = z.object({
  data: z.string(),
  source: z.string(),
  zoom: z.number(),
  width: z.number(),
  height: z.number(),
  dpiScale: z.number(),
});

const hints: Record<string, string> = {
  stale_reference: "Run snapshot and use a new reference.",
  outside_viewport: "Run scroll, then snapshot, and use a new reference.",
  occluded: "Another element covers the target. Run snapshot or screenshot to find it.",
  target_not_allowed: "Disabled elements and password fields cannot be targeted.",
  not_editable: "Choose an input, textarea or contenteditable element from snapshot.",
  editable_target_lost_focus: "No text was entered. Run snapshot to see what took the focus.",
  literal_single_line_text_required: "Remove the line breaks.",
  javascript_exception: "The expression failed. Return the error text from a try/catch to read it.",
  webview_not_found: "Run list-targets for the current WebView labels.",
  window_not_found: "Run list-targets for the current window labels.",
};

const invokeHint =
  "The command failed. Check its name, its arguments and the permissions of this WebView. It may have run: observe before repeating it.";

const snapshotSchema = z.looseObject({
  controls: z.array(z.looseObject({ rect: z.record(z.string(), z.number()) })),
});

function compactSnapshot(result: unknown) {
  const parsed = snapshotSchema.safeParse(result);
  if (!parsed.success) return result;
  const controls = parsed.data.controls.map(({ role, disabled, rect, ...control }) => ({
    ...control,
    ...(role ? { role } : {}),
    ...(disabled ? { disabled } : {}),
    rect: Object.fromEntries(
      Object.entries(rect).map(([key, value]) => [key, Math.round(value * 10) / 10]),
    ),
  }));
  return { ...parsed.data, controls };
}

function help(): string {
  const width = Math.max(...commands.map((command) => command.name.length));
  return [
    `tauri-agent-kit ${metadata.version}: inspect and drive Tauri 2.12 development builds on Windows x64.`,
    "",
    "Usage: tauri-agent-kit <command> [--option value ...]",
    "       tauri-agent-kit <command> --help",
    "",
    "Commands:",
    ...commands.map((command) => `  ${command.name.padEnd(width)}  ${command.description}`),
    "",
    "Workflow: list-instances, list-targets, snapshot, one action, then a fresh snapshot to verify it.",
    "Results are JSON on stdout. Exit codes: 0 done, 1 the command failed, 2 wrong usage.",
    "After a timeout, an action may have happened: observe before repeating it.",
    "",
  ].join("\n");
}

async function listInstances(signal?: AbortSignal) {
  const live = await Promise.all(
    (await manifests()).map(async (manifest) => {
      try {
        await request(manifest, "ping", {}, signal);
      } catch {
        return [];
      }
      const { instanceId, app, pid, startedAt, advanced } = manifest;
      return [{ instanceId, app, pid, startedAt, advanced }];
    }),
  );
  return live.flat();
}

async function saveScreenshot(result: unknown, webviewId: string, output?: string) {
  const { data, ...details } = captureSchema.parse(result);
  const name = `${webviewId.replace(/[^\w-]/g, "_")}-${Date.now()}-${process.pid}.png`;
  const path = resolve(output ?? join(tmpdir(), "tauri-agent-kit", name));
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, Buffer.from(data, "base64"));
  return { path, ...details };
}

async function execute(command: Command, args: Record<string, unknown>, signal?: AbortSignal) {
  const { output, ...params } = args;
  const manifest = await resolveInstance(String(params.instanceId));
  if (command.advanced && !manifest.advanced)
    throw new Error("The application has not enabled advanced commands");
  const result = await request(manifest, command.method, params, signal);
  if (command.name === "snapshot") return compactSnapshot(result);
  return command.name === "screenshot"
    ? saveScreenshot(result, String(params.webviewId), output as string | undefined)
    : result;
}

export async function run(
  argv: string[],
  terminal: Terminal,
  signal?: AbortSignal,
): Promise<number> {
  const [name, ...rest] = argv;
  if (name === "--help" || name === "-h") {
    terminal.out(help());
    return 0;
  }
  if (name === "--version") {
    terminal.out(`${metadata.version}\n`);
    return 0;
  }
  if (name === undefined) {
    terminal.err(help());
    return 2;
  }
  const command = commands.find((value) => value.name === name.replaceAll("_", "-"));
  if (!command) {
    terminal.err(`Unknown command: ${name}. Use --help.\n`);
    return 2;
  }
  try {
    const args = await parseArgs(command, rest, () => terminal.stdin());
    const result =
      command.name === "list-instances"
        ? await listInstances(signal)
        : await execute(command, args, signal);
    terminal.out(`${JSON.stringify(result ?? null)}\n`);
    if (Array.isArray(result) && result.length === 0 && command.name === "list-instances")
      terminal.err(
        "No live instance. Start the debug build with TAURI_AGENT_KIT=1 under the same Windows account.\n",
      );
    return 0;
  } catch (error) {
    if (error instanceof HelpRequest) {
      terminal.out(commandHelp(command));
      return 0;
    }
    const message = error instanceof Error ? error.message : String(error);
    if (error instanceof UsageError) {
      terminal.err(`${message}\nSee: tauri-agent-kit ${command.name} --help\n`);
      return 2;
    }
    const hint =
      command.name === "invoke-command" && message === "javascript_exception"
        ? invokeHint
        : Object.hasOwn(hints, message) && hints[message];
    terminal.err(`${command.name} failed: ${message}${hint ? `. ${hint}` : ""}\n`);
    return 1;
  }
}
