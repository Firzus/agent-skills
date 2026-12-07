import type * as z from "zod";

export interface Tool<S extends z.ZodObject = z.ZodObject> {
  name: string;
  /** One line for the command list; `description` is for the command's own help. */
  summary: string;
  description: string;
  schema: S;
  run(args: z.output<S>): Promise<string>;
}

export function defineTool<S extends z.ZodObject>(tool: Tool<S>): Tool<S> {
  return tool;
}
