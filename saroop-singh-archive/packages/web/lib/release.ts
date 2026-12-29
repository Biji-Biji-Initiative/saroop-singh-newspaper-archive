const commitPattern = /^[0-9a-f]{40}$/;

/** Which commit this server is running. scripts/release.sh bakes it into the image. */
export function siteRelease() {
  const commit = (process.env.ARCHIVE_COMMIT || process.env.SOURCE_COMMIT || "").trim();
  return { app: "saroop-singh-archive", commit: commitPattern.test(commit) ? commit : "unknown" };
}
