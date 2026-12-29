import { siteRelease } from "@/lib/release";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(siteRelease(), { headers: { "cache-control": "no-store" } });
}
