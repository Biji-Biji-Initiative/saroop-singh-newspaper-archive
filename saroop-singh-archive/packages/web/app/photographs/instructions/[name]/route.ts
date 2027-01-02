import { prompts } from "@/content/version-prompts.json";

export const dynamic = "force-static";
export const dynamicParams = false;

const instructions: Record<string, string> = prompts;

export function generateStaticParams() {
  return Object.keys(instructions).map(name => ({ name }));
}

/** The exact words an AI version was made with, fetched only when somebody asks to read them. */
export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  return new Response(instructions[name], { headers: { "content-type": "text/plain; charset=utf-8" } });
}
