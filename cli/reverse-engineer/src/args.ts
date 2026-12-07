import * as z from "zod";
import type { Tool } from "./tools/types";

/** A mistake in the command line itself, as opposed to a failure of the command. */
export class UsageError extends Error {}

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

/** Reads `<path>` and `--key value` pairs, then validates them against the command's schema. */
export function parseArgs(tool: Tool, argv: string[]): Record<string, unknown> {
  const { properties, required } = specOf(tool);
  const args: Record<string, unknown> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i] as string;
    if (!token.startsWith("--")) {
      if (args.path !== undefined) throw new UsageError(`unexpected argument: ${token}`);
      args.path = token;
      continue;
    }
    const [name, inline] = token.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
    const key = name.replace(/-/g, "_");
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
        throw new UsageError(`missing value for ${flag(key)} (a value that starts with -- needs ${flag(key)}=VALUE)`);
    }
    args[key] = convert(flag(key), field, value as string);
  }
  for (const key of required) {
    if (args[key] === undefined) throw new UsageError(`missing ${key === "path" ? "<path>" : flag(key)}`);
  }
  const parsed = tool.schema.safeParse(args);
  if (!parsed.success)
    throw new UsageError(parsed.error.issues.map((i) => `${flag(String(i.path[0]))}: ${i.message}`).join("\n"));
  return parsed.data;
}

/**
 * Git Bash rewrites an argument such as `/api/v1` to `C:/Program Files/Git/api/v1` before this process
 * starts, so a search would report no match without a hint.
 */
export function rewrittenByGitBash(args: Record<string, unknown>, env = process.env): string | undefined {
  if (!env.MSYSTEM) return undefined;
  for (const [key, value] of Object.entries(args)) {
    if (key !== "path" && typeof value === "string" && /^[a-z]:\/(?:[^/]+\/)*Git\//i.test(value))
      return `note: Git Bash may have rewritten ${flag(key)} to "${value}"; if so, put MSYS_NO_PATHCONV=1 before the command and write <path> as C:/...`;
  }
  return undefined;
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
    .map(([key, field]) => ` ${flag(key)} ${valueOf(field)}`);
  const optional = options.length > needed.length ? " [options]" : "";
  const rows: [string, string][] = [["<path>", properties.path?.description ?? "File"]];
  for (const [key, field] of options) {
    const notes = [field.description, ...limits(field)].filter(Boolean).join("; ");
    rows.push([field.type === "boolean" ? flag(key) : `${flag(key)} ${valueOf(field)}`, notes]);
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
