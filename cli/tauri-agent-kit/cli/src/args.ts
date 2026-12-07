import { readFile } from "node:fs/promises";
import { z } from "zod";
import type { Command } from "./commands.js";

export class UsageError extends Error {}
export class HelpRequest extends Error {}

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

function decode(option: string, data: Buffer): string {
  const utf16 = data[0] === 0xff && data[1] === 0xfe;
  try {
    return new TextDecoder(utf16 ? "utf-16le" : "utf-8", { fatal: true })
      .decode(data)
      .replace(/\r?\n$/, "");
  } catch {
    throw new UsageError(`${option}: the content is not valid UTF-8`);
  }
}

function refuseRewritten(key: string, option: string, value: string) {
  const { MSYSTEM, MSYS_NO_PATHCONV, MSYS2_ARG_CONV_EXCL } = process.env;
  if (!MSYSTEM || MSYS_NO_PATHCONV || MSYS2_ARG_CONV_EXCL || key === "output") return;
  if (
    !/^[a-z]:[\\/]|\b[a-z]:[\\/](?:[^\\/]+[\\/])*Git[\\/]/i.test(value) &&
    !/^(?:-[A-Za-z]|[^\s:]*(?<![A-Za-z0-9]))[A-Z]:\/|[A-Z]:\\[^;]*;[A-Z]:\\/.test(value)
  )
    return;
  const remedy = fileKeys.has(key) ? `pass the value with ${option}-file, or ` : "";
  throw new UsageError(
    `Git Bash may have rewritten ${option} to "${value}". Nothing was sent: ${remedy}put MSYS_NO_PATHCONV=1 before the command.`,
  );
}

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

function usageError(issues: z.core.$ZodIssue[]): UsageError {
  return new UsageError(
    issues.map((issue) => `${flag(String(issue.path[0]))}: ${issue.message}`).join("\n"),
  );
}

export async function parseArgs(
  command: Command,
  argv: string[],
  stdin: () => Promise<Buffer>,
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
    if (token === "--help" || token === "-h") throw new HelpRequest();
    if (!token.startsWith("--")) throw new UsageError(`Unexpected argument: ${token}`);
    if (command.advanced && token === "--advanced") {
      if (advanced) throw new UsageError("--advanced given twice");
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
    if (file) continue;
    refuseRewritten(key, option, value);
    values[key] = convert(option, fields.get(key)!, value);
  }
  const early = command.schema
    .safeParse(values)
    .error?.issues.filter((issue) => !given.get(String(issue.path[0]))?.file);
  if (early?.length) throw usageError(early);
  for (const [key, { option, value, file }] of given) {
    if (!file) continue;
    const text = decode(option, value === "-" ? await stdin() : await readFile(value));
    values[key] = convert(option, fields.get(key)!, text);
  }
  const parsed = command.schema.safeParse(values);
  if (!parsed.success) throw usageError(parsed.error.issues);
  return parsed.data;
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
    if (required.includes(key))
      usage.push(fileKeys.has(key) ? `(${option} | ${flag(key)}-file <path>)` : option);
    if (fileKeys.has(key))
      rows.push([
        `${flag(key)}-file <path>`,
        `Read ${flag(key)} from a file, or from stdin with - (ASCII only in Windows PowerShell 5.1)`,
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
