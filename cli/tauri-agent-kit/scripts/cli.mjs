import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const entry =
  process.env.AGENT_KIT_CLI_ENTRY ??
  fileURLToPath(new URL("../cli/dist/index.js", import.meta.url));

export function start(name, options = {}, { advanced = false } = {}) {
  const args = [name.replaceAll("_", "-")];
  if (advanced) args.push("--advanced");
  for (const [key, value] of Object.entries(options)) {
    const option = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    args.push(`--${option}=${typeof value === "object" ? JSON.stringify(value) : value}`);
  }
  const child = spawn(process.execPath, [entry, ...args], { windowsHide: true });
  let stdout = "";
  let stderr = "";
  child.stdout.setEncoding("utf8").on("data", (chunk) => (stdout += chunk));
  child.stderr.setEncoding("utf8").on("data", (chunk) => (stderr += chunk));
  const result = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) => resolve({ code, stdout, stderr }));
  });
  return { child, result };
}

export async function call(name, options, settings) {
  const { code, stdout, stderr } = await start(name, options, settings).result;
  if (code !== 0) throw new Error(`${name} exited ${code}: ${stderr}`);
  return JSON.parse(stdout);
}
