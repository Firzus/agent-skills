import { readFile } from "node:fs/promises";
import { z } from "zod";
import type { Command } from "./commands.js";

export class UsageError extends Error {}

interface Field {
  type?: string;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  default?: unknown;
  description?: string;
}

const fileKeys = new Set(["text", "expression", "args"]);
const flag = (key: string) => `--${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;

function specification(command: Command) {
  const schema = z.toJSONSchema(command.schema, { io: "input" });
  return {
    fields: new Map(Object.entries((schema.properties ?? {}) as Record<string, Field>)),
    required: schema.required ?? [],
  };
}

function convert(option: string, field: Field, value: string): unknown {
  if (field.type === "number" || field.type === "integer") {
    const number = value.trim() === "" ? Number.NaN : Number(value);
    if (!Number.isFinite(number)) throw new UsageError(`${option} takes a number, not "${value}"`);
    return number;
  }
  if (field.type === "object") {
    try {
      return JSON.parse(value);
    } catch {
      throw new UsageError(`${option} takes a JSON object`);
    }
  }
  return value;
}

export async function parseArgs(
  command: Command,
  argv: string[],
  stdin: () => Promise<string>,
): Promise<Record<string, unknown>> {
  const { fields, required } = specification(command);
  const options = new Map<string, { key: string; file: boolean }>();
  for (const key of fields.keys()) {
    options.set(flag(key), { key, file: false });
    if (fileKeys.has(key)) options.set(`${flag(key)}-file`, { key, file: true });
  }
  const given = new Map<string, { option: string; value: string; file: boolean }>();
  let advanced = false;
  for (let index = 0; index < argv.length; index++) {
    const token = argv[index]!;
    if (!token.startsWith("--")) throw new UsageError(`Unexpected argument: ${token}`);
    if (command.advanced && token === "--advanced") {
      advanced = true;
      continue;
    }
    const equals = token.indexOf("=");
    const option = equals < 0 ? token : token.slice(0, equals);
    const entry = options.get(option);
    if (!entry) throw new UsageError(`Unknown option ${option} for ${command.name}`);
    const previous = given.get(entry.key);
    if (previous)
      throw new UsageError(
        previous.option === option
          ? `${option} given twice`
          : `Use ${previous.option} or ${option}, not both`,
      );
    const value = equals < 0 ? argv[++index] : token.slice(equals + 1);
    if (value === undefined || (equals < 0 && value.startsWith("--")))
      throw new UsageError(
        `Missing value for ${option} (a value that starts with -- needs ${option}=VALUE)`,
      );
    given.set(entry.key, { option, value, file: entry.file });
  }
  if (command.advanced && !advanced)
    throw new UsageError(
      `${command.name} runs privileged code in the application. Add --advanced only when the user has authorized this operation.`,
    );
  for (const key of required) if (!given.has(key)) throw new UsageError(`Missing ${flag(key)}`);
  const values: Record<string, unknown> = {};
  for (const [key, { option, value, file }] of given) {
    let text = value;
    if (file) {
      text = value === "-" ? await stdin() : await readFile(value, "utf8");
      text = text.replace(/^﻿/, "").replace(/\r?\n$/, "");
    }
    values[key] = convert(option, fields.get(key)!, text);
  }
  const parsed = command.schema.safeParse(values);
  if (!parsed.success)
    throw new UsageError(
      parsed.error.issues
        .map((issue) => `${flag(String(issue.path[0]))}: ${issue.message}`)
        .join("\n"),
    );
  return parsed.data;
}

export function rewrittenByGitBash(
  args: Record<string, unknown>,
  environment = process.env,
): string | undefined {
  if (!environment.MSYSTEM) return undefined;
  for (const [key, value] of Object.entries(args))
    if (key !== "output" && typeof value === "string" && /^[a-z]:\/(?:[^/]+\/)*Git\//i.test(value))
      return `Note: Git Bash may have rewritten ${flag(key)} to "${value}". Use PowerShell, or put MSYS_NO_PATHCONV=1 before the command.`;
  return undefined;
}

function notes(field: Field): string {
  const minimum =
    (field.minimum ?? -Infinity) > Number.MIN_SAFE_INTEGER ? field.minimum : undefined;
  const maximum = (field.maximum ?? Infinity) < Number.MAX_SAFE_INTEGER ? field.maximum : undefined;
  const range =
    minimum !== undefined && maximum !== undefined
      ? `${minimum}..${maximum}`
      : minimum !== undefined
        ? `from ${minimum}`
        : undefined;
  const fallback =
    field.default === undefined
      ? undefined
      : `default ${typeof field.default === "string" ? field.default : JSON.stringify(field.default)}`;
  return [field.description, range, fallback].filter(Boolean).join("; ");
}

export function commandHelp(command: Command): string {
  const { fields, required } = specification(command);
  const rows: [string, string][] = [];
  const usage: string[] = command.advanced ? ["--advanced"] : [];
  if (command.advanced) rows.push(["--advanced", "Required; the application must also enable it"]);
  for (const [key, field] of fields) {
    const type = field.enum?.join("|") ?? (field.type === "object" ? "json" : field.type);
    const option = `${flag(key)} <${type}>`;
    rows.push([option, notes(field)]);
    if (required.includes(key)) usage.push(option);
    if (fileKeys.has(key))
      rows.push([
        `${flag(key)}-file <path>`,
        `Read ${flag(key)} from a file, or from stdin with -`,
      ]);
  }
  const optional = [...fields.keys()].some((key) => !required.includes(key)) ? " [options]" : "";
  const width = Math.min(30, Math.max(0, ...rows.map(([option]) => option.length)));
  return [
    `Usage: tauri-agent-kit ${[command.name, ...usage].join(" ")}${optional}`,
    "",
    command.description,
    ...(rows.length ? [""] : []),
    ...rows.map(([option, note]) => `  ${option.padEnd(width)}  ${note}`.trimEnd()),
    "",
  ].join("\n");
}
