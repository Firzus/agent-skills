import { readFile } from "node:fs/promises";
import * as z from "zod";
import { toPosix } from "./core/files";
import type { Tool } from "./tools/types";

/** A mistake in the command line itself, as opposed to a failure of the command. */
export class UsageError extends Error {}

/** `--help` found where an option is expected, not as the value of another option. */
export class HelpRequest extends Error {}

/** Free text that shells may alter: each of these options also has a `-file` form. */
const FILE_KEYS = new Set(["pattern", "filter", "containing"]);

interface Field {
  type?: string;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  default?: unknown;
  description?: string;
}

interface Spec {
  properties: Record<string, Field>;
  required: string[];
}

function specOf(tool: Tool): Spec {
  const schema = z.toJSONSchema(tool.schema, { io: "input" });
  return { properties: (schema.properties ?? {}) as Record<string, Field>, required: schema.required ?? [] };
}

const flag = (key: string): string => `--${key.replace(/_/g, "-")}`;

function convert(option: string, field: Field, value: string): unknown {
  if (field.type === "boolean") {
    if (value !== "true" && value !== "false") throw new UsageError(`${option} takes true or false, not "${value}"`);
    return value === "true";
  }
  if (field.type === "integer" || field.type === "number") {
    const number = value.trim() === "" ? Number.NaN : Number(value);
    if (Number.isNaN(number)) throw new UsageError(`${option} takes a number, not "${value}"`);
    return number;
  }
  return value;
}

/** Decodes a value file: UTF-8, or the UTF-16 that Windows PowerShell writes. The final newline is dropped. */
function decode(option: string, data: Buffer): string {
  const utf16 = data[0] === 0xff && data[1] === 0xfe;
  try {
    const text = new TextDecoder(utf16 ? "utf-16le" : "utf-8", { fatal: true }).decode(data);
    return text.replace(/\r?\n$/, "");
  } catch {
    throw new UsageError(`${option}: the content is not valid UTF-8`);
  }
}

/**
 * Git Bash rewrites an argument such as `/api/v1` to `C:/Program Files/Git/api/v1`, or `/tmp/x` to the
 * Windows temp folder, before this process starts: a search for it would wrongly report no match.
 */
function refuseRewritten(key: string, value: string): void {
  const { MSYSTEM, MSYS_NO_PATHCONV, MSYS2_ARG_CONV_EXCL } = process.env;
  if (!MSYSTEM || MSYS_NO_PATHCONV || MSYS2_ARG_CONV_EXCL) return;
  // Git Bash also rewrites inside a value (`a=/tmp/x`, `-I/tmp/x`, `/tmp/a:/tmp/b`), but not after a space or a colon.
  if (
    !/^[a-z]:[\\/]|\b[a-z]:[\\/](?:[^\\/]+[\\/])*Git[\\/]/i.test(value) &&
    !/^(?:-[A-Za-z]|[^\s:]*(?<![A-Za-z0-9]))[A-Z]:\/|[A-Z]:\\[^;]*;[A-Z]:\\/.test(value)
  )
    return;
  const remedy = FILE_KEYS.has(key) ? `pass the value with ${flag(key)}-file, or ` : "";
  throw new UsageError(
    `Git Bash may have rewritten ${flag(key)} to "${value}": ${remedy}put MSYS_NO_PATHCONV=1 before the command and write <path> as C:/...`,
  );
}

function usageError(issues: z.core.$ZodIssue[]): UsageError {
  return new UsageError(issues.map((i) => `${flag(String(i.path[0]))}: ${i.message}`).join("\n"));
}

/** Reads `<path>` and `--key value` pairs, then validates them against the command's schema. */
export async function parseArgs(
  tool: Tool,
  argv: string[],
  stdin: () => Promise<Buffer>,
): Promise<Record<string, unknown>> {
  const { properties, required } = specOf(tool);
  const args: Record<string, unknown> = {};
  const files: { key: string; option: string; source: string }[] = [];
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i] as string;
    if (token === "--help" || token === "-h") throw new HelpRequest();
    if (!token.startsWith("--")) {
      if (args.path !== undefined) throw new UsageError(`unexpected argument: ${token}`);
      args.path = token;
      continue;
    }
    const [name, inline] = token.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
    const given = name.replace(/-/g, "_");
    const fromFile = given.endsWith("_file") && FILE_KEYS.has(given.slice(0, -5));
    const key = fromFile ? given.slice(0, -5) : given;
    const field = Object.hasOwn(properties, key) ? properties[key] : undefined;
    if (!field) throw new UsageError(`unknown option --${name} for ${tool.name}`);
    if (args[key] !== undefined) throw new UsageError(`${flag(key)} given twice`);
    let value = inline;
    if (value === undefined && field.type === "boolean") {
      // A boolean takes the next token only when it is an explicit true or false, never a path.
      value = /^(true|false)$/.test(argv[i + 1] ?? "") ? argv[++i] : "true";
    } else if (value === undefined) {
      value = argv[++i];
      if (value === undefined || value.startsWith("--"))
        throw new UsageError(`missing value for --${name} (a value that starts with -- needs --${name}=VALUE)`);
    }
    if (fromFile) {
      args[key] = value;
      files.push({ key, option: `--${name}`, source: value as string });
      continue;
    }
    if (key !== "path") refuseRewritten(key, value as string);
    args[key] = convert(flag(key), field, value as string);
  }
  for (const key of required) {
    if (args[key] === undefined) throw new UsageError(`missing ${key === "path" ? "<path>" : flag(key)}`);
  }
  // Files are read last: waiting on stdin must not hide a usage error or a help request.
  const early = tool.schema.safeParse(args).error?.issues.filter((i) => !files.some((f) => f.key === i.path[0]));
  if (early?.length) throw usageError(early);
  for (const { key, option, source } of files)
    args[key] = decode(option, source === "-" ? await stdin() : await readFile(source));
  const parsed = tool.schema.safeParse(args);
  if (!parsed.success) throw usageError(parsed.error.issues);
  const { path, ...options } = parsed.data as { path: string };
  // Forward slashes survive an unquoted paste into Git Bash; `\\?\` and network paths need their backslashes.
  return { ...options, path: path.startsWith("\\\\") ? path : toPosix(path) };
}

const valueOf = (field: Field): string => (field.enum ? `<${field.enum.join("|")}>` : `<${field.type}>`);

function limits(field: Field): string[] {
  const out: string[] = [];
  // zod reports the safe-integer bounds of every integer; only real limits are worth showing.
  const min = field.minimum !== undefined && field.minimum > Number.MIN_SAFE_INTEGER ? field.minimum : undefined;
  const max = field.maximum !== undefined && field.maximum < Number.MAX_SAFE_INTEGER ? field.maximum : undefined;
  if (min !== undefined && max !== undefined) out.push(`${min}..${max}`);
  else if (min !== undefined) out.push(`from ${min}`);
  else if (max !== undefined) out.push(`up to ${max}`);
  if (field.default !== undefined && field.default !== false) out.push(`default ${JSON.stringify(field.default)}`);
  return out;
}

export function commandHelp(tool: Tool): string {
  const { properties, required } = specOf(tool);
  const options = Object.entries(properties).filter(([key]) => key !== "path");
  const needed = options
    .filter(([key]) => required.includes(key))
    .map(([key, field]) => {
      const inline = `${flag(key)} ${valueOf(field)}`;
      return FILE_KEYS.has(key) ? ` (${inline} | ${flag(key)}-file <file>)` : ` ${inline}`;
    });
  const optional = options.length > needed.length ? " [options]" : "";
  const rows: [string, string][] = [["<path>", properties.path?.description ?? "File"]];
  for (const [key, field] of options) {
    const notes = [field.description, ...limits(field)].filter(Boolean).join("; ");
    rows.push([field.type === "boolean" ? flag(key) : `${flag(key)} ${valueOf(field)}`, notes]);
    if (FILE_KEYS.has(key))
      rows.push([
        `${flag(key)}-file <file>`,
        `Read ${flag(key)} from a file, or from stdin with - (ASCII only in Windows PowerShell 5.1)`,
      ]);
  }
  const width = Math.min(30, Math.max(...rows.map(([name]) => name.length)));
  return [
    `usage: reverse-engineer ${tool.name} <path>${needed.join("")}${optional}`,
    "",
    tool.description,
    "",
    ...rows.map(([name, notes]) => `  ${name.padEnd(width)}  ${notes}`.trimEnd()),
  ].join("\n");
}
