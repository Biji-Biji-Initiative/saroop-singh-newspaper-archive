import { archiveAuthConfigured } from "@/lib/archive-auth";
import { checkDatabaseReadable, verifyDatabaseWritable } from "@/db";
import { verifyObjectStorageWritable } from "@/lib/archive-bucket";
import { getAllArticles } from "@/lib/articles";
import { memoryNoticeConfigured } from "@/lib/memory-notice";
import { refreshPublicPages } from "@/lib/public-gallery";
import { siteRelease } from "@/lib/release";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const contributionIntakeEnabled = () =>
  !["false", "0", "off"].includes(
    process.env.CONTRIBUTIONS_ENABLED?.trim().toLowerCase() || "",
  );

let pagesRefreshed = false;

const headers = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

/**
 * The proxy drops the only container when this answer is late, so the plain
 * check is one small read. `?deep=1` also writes to the database and to object
 * storage, for monitoring and for the check after a deploy.
 */
export async function GET(request: Request) {
  // Pages in the image were prepared from the list in the repository. The first
  // check after a start drops them, so the database decides what is public before
  // the proxy sends anyone here.
  if (!pagesRefreshed) {
    refreshPublicPages();
    pagesRefreshed = true;
  }
  const deep = new URL(request.url).searchParams.get("deep") === "1";
  try {
    const databaseReadable = checkDatabaseReadable();
    const release = siteRelease();
    if (!deep) return Response.json({ status: "ok", ...release, checks: { databaseReadable } }, { headers });

    const [articles, objectStorageWritable] = await Promise.all([
      getAllArticles(),
      verifyObjectStorageWritable(),
    ]);
    return Response.json(
      {
        status: "ok",
        ...release,
        checks: {
          activeArticleCount: articles.length,
          databaseReadable,
          databaseWritable: verifyDatabaseWritable(),
          objectStorageWritable,
          adminAuthConfigured: archiveAuthConfigured(),
          contributionIntakeEnabled: contributionIntakeEnabled(),
          memoryNoticeConfigured: memoryNoticeConfigured(),
        },
      },
      { headers },
    );
  } catch (error) {
    console.error("Archive health check failed", {
      error: error instanceof Error ? error.message : "unknown error",
    });
    return Response.json({ status: "error" }, { status: 503, headers });
  }
}
