import { z } from "zod";

export interface Command {
  name: string;
  method: string;
  description: string;
  schema: z.ZodObject;
  advanced?: boolean;
}

const instance = {
  instanceId: z.string().uuid().describe("Instance UUID from list-instances"),
};
const target = {
  ...instance,
  webviewId: z.string().min(1).describe("WebView label from list-targets"),
};
const mode = z
  .enum(["webview", "windows"])
  .default("webview")
  .describe("windows sends native input and needs the target in the foreground");
const reference = {
  ...target,
  reference: z.string().min(1).describe("Element reference from the latest snapshot"),
  mode,
};
const page = {
  ...instance,
  after: z.number().int().nonnegative().default(0).describe("nextCursor of the previous page"),
  limit: z.number().int().min(1).max(200).default(50),
};

const command = (
  name: string,
  description: string,
  shape: z.ZodRawShape,
  advanced = false,
): Command => ({
  name,
  method: name.replaceAll("-", "_"),
  description,
  schema: z.object(shape),
  advanced,
});

export const commands: Command[] = [
  command("list-instances", "Discover live Tauri instances. Launches no application.", {}),
  command("list-targets", "List exact windows and WebViews.", instance),
  command(
    "diagnose",
    "Read Rust state independently of JavaScript, plus bounded WebView responsiveness.",
    instance,
  ),
  command(
    "snapshot",
    "Observe up to 300 DOM controls and the text. Invalidates earlier references.",
    target,
  ),
  command("screenshot", "Save the WebView viewport pixels, not the desktop composition.", {
    ...target,
    output: z
      .string()
      .regex(/\.png$/i, "must end with .png")
      .optional()
      .describe("PNG file to write or replace; default: a new file in the temp folder"),
  }),
  command("click", "Click an observed element.", reference),
  command(
    "type-text",
    "Insert single-line text where a click lands in an editable element. Does not clear or submit.",
    {
      ...reference,
      text: z.string().max(16384),
    },
  ),
  command("press-key", "Press one key in the WebView.", {
    ...target,
    key: z.enum([
      "Enter",
      "Tab",
      "Escape",
      "Backspace",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
    ]),
    mode,
  }),
  command("scroll", "Scroll the WebView at viewport coordinates.", {
    ...target,
    x: z.number().nonnegative(),
    y: z.number().nonnegative(),
    deltaY: z.number().min(-2000).max(2000).describe("Positive scrolls down"),
  }),
  command("set-zoom", "Set the WebView zoom; returns the previous and current factors.", {
    ...target,
    factor: z.number().min(0.25).max(5),
  }),
  command("focus-window", "Focus an existing window.", {
    ...instance,
    windowId: z.string().min(1).describe("Window label from list-targets"),
  }),
  command("get-logs", "Read bounded console and Rust metadata records.", page),
  command("get-ipc-calls", "Read metadata of explicitly instrumented IPC calls.", page),
  command(
    "evaluate-js",
    "ADVANCED: run JavaScript with the privileges of this WebView. Not a sandbox.",
    { ...target, expression: z.string().max(65536) },
    true,
  ),
  command(
    "invoke-command",
    "ADVANCED: invoke a Tauri command through the frontend IPC and its capabilities.",
    {
      ...target,
      command: z.string().min(1),
      args: z.record(z.string(), z.unknown()).default({}).describe("Command arguments"),
    },
    true,
  ),
];
