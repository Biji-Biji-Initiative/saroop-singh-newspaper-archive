import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import YAML from 'yaml';
import { spawnSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const articleDir = join(root, 'content/articles/published');
const articleFiles = readdirSync(articleDir).filter(file => file.endsWith('.md') && file !== 'README.md');

function frontmatter(file) {
  const source = readFileSync(join(articleDir, file), 'utf8');
  const match = source.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  assert.ok(match, `${file} must contain YAML frontmatter`);
  return YAML.parse(match[1]);
}

test('retains audited catalogue records while publishing only inspectable, non-duplicate evidence', () => {
  assert.equal(articleFiles.length, 38);
  assert.equal(new Set(articleFiles).size, articleFiles.length);
  const active = articleFiles.filter(file => !['withdrawn', 'source-unavailable'].includes(frontmatter(file).status));
  assert.equal(active.length, 32);
  assert.equal(frontmatter('1957-07-15_straits-times_sikh-runners-state-record-half-mile.md').status, 'withdrawn');
  assert.equal(frontmatter('unknown-date_unknown-newspaper_fmsr-sports-saroop-singh.md').canonical_of, '1937-08-03_straits-times_fmsr-sports-wong-swee-chew-individual-champion');
  assert.equal(frontmatter('1940-02-05_unknown-newspaper_cross-country-entries-saroop-singh.md').canonical_of, '1940-02-05_pinang-gazette-straits-chronicle_only-three-teams-entered-for-race');
  assert.equal(frontmatter('unknown-date_unknown-newspaper_athletic-championships-entries.md').status, 'source-unavailable');
  assert.equal(frontmatter('unknown-date_unknown-newspaper_sports-contributions-saroop-singh.md').status, 'source-unavailable');
});

test('uses one canonical validated article corpus', () => {
  const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const validator = spawnSync(process.execPath, ['scripts/validate-content.mjs'], {
    cwd: root,
    encoding: 'utf8',
  });

  assert.equal(existsSync(join(root, '..', '..', 'content', 'articles', 'published')), false);
  assert.equal(packageJson.scripts['validate:content'], 'node scripts/validate-content.mjs');
  assert.equal(validator.status, 0, validator.stderr || validator.stdout);
});

test('every article has a title and a resolvable scan or explicit placeholder', () => {
  for (const file of articleFiles) {
    const data = frontmatter(file);
    assert.ok(data.title?.trim(), `${file} is missing a title`);
    assert.ok(data.image?.startsWith('/'), `${file} is missing an absolute image path`);
    assert.ok(existsSync(join(root, 'public', data.image)), `${file} references missing media: ${data.image}`);
  }
});

test('gallery serves only canonical database records and media objects', () => {
  const loader = readFileSync(join(root, 'lib/public-gallery.ts'), 'utf8');
  const api = readFileSync(join(root, 'app/api/gallery/route.ts'), 'utf8');
  const manifest = readFileSync(join(root, 'app/api/archive/manifest/route.ts'), 'utf8');
  assert.equal(existsSync(join(root, 'data/gallery')), false);
  assert.equal(existsSync(join(root, 'public/gallery-images')), false);
  assert.match(loader, /eq\(archiveImages\.status, "published"\)/);
  assert.match(loader, /originalImageUrl: mediaUrl\(image\.originalKey\)/);
  assert.match(loader, /\["approved", "recovered-historical"\]/);
  assert.doesNotMatch(loader, /data\/gallery|gallery-images|catch\s*\(/);
  assert.match(api, /listPublicGalleryRecords/);
  assert.doesNotMatch(api, /degraded|data\/gallery|gallery-images/);
  assert.match(manifest, /listPublicGalleryRecords/);
});

test('reading pages are prepared in advance and dropped whenever the public record changes', () => {
  const preparedPages = [
    'app/page.tsx',
    'app/about/page.tsx',
    'app/story/page.tsx',
    'app/people/page.tsx',
    'app/people/[slug]/page.tsx',
    'app/mysteries/page.tsx',
    'app/gallery/[id]/page.tsx',
    'app/sitemap.ts',
  ];
  for (const file of preparedPages) {
    const source = readFileSync(join(root, file), 'utf8');
    assert.match(source, /export const revalidate = 3600;/);
    assert.doesNotMatch(source, /force-dynamic/);
  }
  for (const file of ['app/api/archive/manifest/route.ts', 'app/api/iiif/[id]/manifest/route.ts', 'app/photographs/[file]/route.ts']) {
    assert.match(readFileSync(join(root, file), 'utf8'), /dynamic\s*=\s*["']force-dynamic["']/);
  }
  const publicWrites = [
    'app/api/studio/publish/route.ts',
    'app/api/studio/images/[id]/route.ts',
    'app/api/studio/runs/[id]/curation/route.ts',
    'app/api/studio/memories/[id]/public-identity/route.ts',
    'app/api/family/studies/[id]/route.ts',
  ];
  for (const file of publicWrites) {
    assert.match(readFileSync(join(root, file), 'utf8'), /refreshPublicPages\(\)/);
  }
});

test('featured archive surfaces select canonical records without retired fixture IDs', () => {
  const featuredSurfaces = [
    'app/page.tsx',
    'app/about/page.tsx',
    'app/story/page.tsx',
    'app/people/page.tsx',
    'app/people/[slug]/page.tsx',
  ];
  for (const file of featuredSurfaces) {
    const source = readFileSync(join(root, file), 'utf8');
    assert.match(source, /listPublicGalleryRecords/);
    assert.doesNotMatch(source, /getPublicGalleryRecord/);
  }
});

test('public UI contains no fake links or alert-driven actions', () => {
  const sourceFiles = [
    'app/page.tsx',
    'app/gallery/page.tsx',
    'components/layout/header.tsx',
    'components/layout/footer.tsx',
    'components/mobile/mobilenav.tsx',
  ];
  const source = sourceFiles.map(file => readFileSync(join(root, file), 'utf8')).join('\n');
  assert.doesNotMatch(source, /href=["']#["']/);
  assert.doesNotMatch(source, /alert\s*\(/);
  assert.doesNotMatch(source, /\/restore["']/);
});

test('mobile navigation and filters use coordinated, non-duplicated overlays', () => {
  const navigation = readFileSync(join(root, 'components/mobile/mobilenav.tsx'), 'utf8');
  const filters = readFileSync(join(root, 'components/composite/filterablegrid.tsx'), 'utf8');
  assert.match(navigation, /createPortal/);
  assert.match(navigation, /z-\[101\]/);
  assert.match(navigation, /archive:overlay-open/);
  assert.match(filters, /createPortal/);
  assert.match(filters, /isMobile \? 'hidden' : 'block'/);
  assert.equal((filters.match(/id="mobile-filter-drawer"/g) || []).length, 1);
});

test('IIIF derives its image body and dimensions from a canonical record', () => {
  const iiif = readFileSync(join(root, 'app/api/iiif/[id]/manifest/route.ts'), 'utf8');
  assert.match(iiif, /getPublicGalleryRecord/);
  assert.match(iiif, /record\.original\.width/);
  assert.match(iiif, /record\.originalImageUrl/);
  assert.doesNotMatch(iiif, /data\/gallery|gallery-images/);
});

test('public contribution intake rejects unsafe formats and never auto-publishes', () => {
  const route = readFileSync(join(root, 'app/api/contribute/route.ts'), 'utf8');
  assert.match(route, /detectSafeRaster/);
  assert.match(route, /status: "submitted"/);
  assert.doesNotMatch(route, /status: "published"/);
});

test('contribution receipts are aggregate-only private capabilities with conflict-safe intake', () => {
  const schema = readFileSync(join(root, 'db/schema.ts'), 'utf8');
  const intake = readFileSync(join(root, 'app/api/contribute/route.ts'), 'utf8');
  const receipt = readFileSync(join(root, 'app/api/contributions/[token]/route.ts'), 'utf8');
  const page = readFileSync(join(root, 'app/contribution-receipt/[token]/page.tsx'), 'utf8');
  const health = readFileSync(join(root, 'app/api/health/route.ts'), 'utf8');
  const robots = readFileSync(join(root, 'app/robots.ts'), 'utf8');
  const worker = readFileSync(join(root, 'public/sw.js'), 'utf8');

  assert.match(schema, /contribution_batches/);
  assert.match(schema, /receipt_token_hash/);
  assert.match(schema, /upload_token_hash/);
  assert.match(schema, /contribution_batch_client_item_unique/);
  assert.match(intake, /receiptToken === uploadToken/);
  assert.match(intake, /CONTRIBUTIONS_ENABLED/);
  assert.match(intake, /contributionBatchItems\.createdAt/);
  assert.match(intake, /onConflictDoNothing\(\)/);
  assert.match(intake, /deleteUnreferencedOriginal/);
  assert.match(receipt, /cache-control": "private, no-store"/);
  assert.match(receipt, /if \(!items\.length\) return receiptNotFound\(\)/);
  assert.match(receipt, /select\(\{\s*disposition: contributionBatchItems\.disposition,\s*imageStatus: archiveImages\.status,/);
  assert.doesNotMatch(receipt, /contributorName|contributorContact|originalKey|originalSha256/);
  assert.match(page, /robots: \{ index: false, follow: false \}/);
  assert.match(page, /dynamic = "force-dynamic"/);
  assert.match(health, /contributionIntakeEnabled: contributionIntakeEnabled\(\)/);
  assert.match(robots, /\/contribution-receipt\//);
  assert.match(worker, /"\/contribution-receipt"/);
});

test('owner review is audited and exports preservation records', () => {
  const schema = readFileSync(join(root, 'db/schema.ts'), 'utf8');
  const review = readFileSync(join(root, 'app/api/studio/images/[id]/route.ts'), 'utf8');
  const archiveExport = readFileSync(join(root, 'app/api/studio/export/route.ts'), 'utf8');
  assert.match(schema, /archive_events/);
  assert.match(review, /metadata:updated/);
  assert.match(review, /status:/);
  assert.match(archiveExport, /auditEvents/);
  assert.doesNotMatch(archiveExport, /data\/gallery|gallery-images/);
});

test('modal surfaces trap focus and restore it when closed', () => {
  const hook = readFileSync(join(root, 'hooks/useModalFocus.ts'), 'utf8');
  assert.match(hook, /event\.key !== "Tab"/);
  assert.match(hook, /previouslyFocused/);
  assert.match(hook, /closeRef\.current/);
});

test('living-history pages preserve evidence boundaries', () => {
  const people = readFileSync(join(root, 'app/people/page.tsx'), 'utf8');
  const profile = readFileSync(join(root, 'app/people/[slug]/page.tsx'), 'utf8');
  const timeline = readFileSync(join(root, 'app/timeline/page.tsx'), 'utf8');
  const chapters = readFileSync(join(root, 'data/knowledge/chapters.ts'), 'utf8');
  assert.match(people, /No family tree has been invented/);
  assert.match(profile, /Family relationships remain open research/);
  assert.match(profile, /listPublicGalleryRecords/);
  assert.doesNotMatch(timeline, /fetch\(['"]\/api\/articles/);
  assert.doesNotMatch(timeline, /article\.slug\.startsWith\("1957-"\)/);
  assert.match(timeline, /miscatalogued as 1957 has been withdrawn/);
  assert.match(timeline, /article\.slug\.includes\("olympic-games"\)/);
  assert.doesNotMatch(chapters, /1957-/);
  assert.doesNotMatch(chapters, /olympic-games/);
});

test('article dates derive from their canonical catalogue filename', () => {
  const loader = readFileSync(join(root, 'lib/articles.ts'), 'utf8');
  assert.match(loader, /fileName\.match\(\/\^\(\\d\{4\}\)-\(\\d\{2\}\)-\(\\d\{2\}\)\//);
  assert.match(loader, /fileDate \? `\$\{fileDate\[1\]\}-\$\{fileDate\[2\]\}-\$\{fileDate\[3\]\}`/);
});

test('public discovery and keyboard access are first-class', () => {
  const layout = readFileSync(join(root, 'app/layout.tsx'), 'utf8');
  const styles = readFileSync(join(root, 'app/globals.css'), 'utf8');
  const robots = readFileSync(join(root, 'app/robots.ts'), 'utf8');
  const sitemap = readFileSync(join(root, 'app/sitemap.ts'), 'utf8');
  assert.match(layout, /href="#main-content"/);
  assert.equal((layout.match(/<main/g) || []).length, 0, 'root layout must not nest main landmarks');
  assert.match(styles, /prefers-reduced-motion: reduce/);
  assert.match(robots, /\/studio/);
  assert.match(sitemap, /getAllArticles/);
  assert.match(sitemap, /listPublicGalleryRecords/);
  assert.doesNotMatch(layout, /og-image\.jpg/);
});

test('family upload selection is bounded before transmission', () => {
  const form = readFileSync(join(root, 'app/contribute/contribution-form.tsx'), 'utf8');
  assert.match(form, /selected\.slice\(0, 12\)/);
  assert.match(form, /25 \* 1024 \* 1024/);
  assert.match(form, /aria-busy=\{busy\}/);
  assert.match(form, /role="alert"/);
});

test('biography does not outrun the reviewed evidence', () => {
  const about = readFileSync(join(root, 'app/about/page.tsx'), 'utf8');
  assert.doesNotMatch(about, /Active 1936-1957|Transitions to sports administration|Mentors younger athletes|benchmark for future generations/);
  assert.match(about, /What remains unknown/);
  assert.match(about, /later hockey reports/i);
});

test('gallery keeps every public variation in canonical storage with explicit provenance', () => {
  const loader = readFileSync(join(root, 'lib/public-gallery.ts'), 'utf8');
  const media = readFileSync(join(root, 'app/api/media/[...key]/route.ts'), 'utf8');
  const migration = readFileSync(join(root, 'drizzle/0011_recovered_historical_variations.sql'), 'utf8');
  assert.match(loader, /sourceProvenance: image\.sourceProvenance/);
  assert.match(loader, /isNotNull\(restorationRuns\.publishedAt\)/);
  assert.match(loader, /\["approved", "recovered-historical"\]/);
  assert.doesNotMatch(loader, /outputKey === image\.publishedKey/);
  assert.match(loader, /provenance: "recorded" \| "recovered-historical"/);
  assert.match(media, /\["approved", "recovered-historical"\]/);
  assert.match(migration, /restoration:recovered-historical-published/);
  assert.match(migration, /exact provider, model and prompt were not retained/);
});

test('family memories are private claims with consent and receipt isolation', () => {
  const schema = readFileSync(join(root, 'db/schema.ts'), 'utf8');
  const intake = readFileSync(join(root, 'app/api/memories/route.ts'), 'utf8');
  const receipt = readFileSync(join(root, 'app/api/memories/[token]/route.ts'), 'utf8');
  assert.match(schema, /memory_submissions/);
  assert.match(schema, /receipt_token_hash/);
  assert.match(intake, /detectSafeAudio/);
  assert.match(intake, /status.*submitted|default\("submitted"\)/);
  assert.match(intake, /private-review/);
  assert.doesNotMatch(receipt, /claimantName|claimantContact|story/);
});

test('public family identifications are explicit, reversible, and auditable', () => {
  const schema = readFileSync(join(root, 'db/schema.ts'), 'utf8');
  const publication = readFileSync(join(root, 'app/api/studio/memories/[id]/public-identity/route.ts'), 'utf8');
  const review = readFileSync(join(root, 'app/studio/memories/review.tsx'), 'utf8');
  const publicRecord = readFileSync(join(root, 'lib/public-gallery.ts'), 'utf8');
  const publicTags = readFileSync(join(root, 'lib/public-identifications.ts'), 'utf8');
  const archiveExport = readFileSync(join(root, 'app/api/studio/export/route.ts'), 'utf8');
  assert.match(schema, /public_identity_tags/);
  assert.match(schema, /public_identity_tag_events/);
  assert.match(schema, /source_memory_id/);
  assert.match(publication, /Corroborate this complete identification/);
  assert.match(publication, /public:published/);
  assert.match(publication, /public:removed/);
  assert.match(review, /Make name public/);
  assert.match(review, /Remove public name/);
  assert.match(publicRecord, /identityTags/);
  assert.match(publicTags, /eq\(publicIdentityTags\.status, "published"\)/);
  assert.doesNotMatch(publicTags, /claimantName|claimantContact|story/);
  assert.match(archiveExport, /publicIdentityTagEvents/);
});

test('guided story keeps evidence and uncertainty visible', () => {
  const story = readFileSync(join(root, 'app/story/page.tsx'), 'utf8');
  assert.match(story, /Show me the evidence/);
  assert.match(story, /Two direct reports give 2:06 4\/5/);
  assert.match(story, /Published source/);
  assert.match(story, /runningTwo\.date/);
  assert.match(story, /Memory Room/);
});

test('museum interoperability and offline premiere protect public-only content', () => {
  const iiif = readFileSync(join(root, 'app/api/iiif/[id]/manifest/route.ts'), 'utf8');
  const worker = readFileSync(join(root, 'public/sw.js'), 'utf8');
  const offlineRegister = readFileSync(join(root, 'components/offline-register.tsx'), 'utf8');
  assert.match(iiif, /iiif\.io\/api\/presentation\/3\/context\.json/);
  assert.match(iiif, /Archive manifest and checksums/);
  assert.match(worker, /\/story/);
  assert.match(worker, /"\/api\/"/);
  assert.match(worker, /"\/memory-receipt"/);
  assert.match(worker, /private\|no-store/);
  assert.doesNotMatch(worker, /url\.pathname\.startsWith\("\/_next\/"\)/);
  assert.match(offlineRegister, /updateViaCache: "none"/);
  assert.match(offlineRegister, /registration\.update\(\)/);
});

test('family launch surfaces share safely without exposing private memory content', () => {
  const stats = readFileSync(join(root, 'app/api/memories/stats/route.ts'), 'utf8');
  const receipt = readFileSync(join(root, 'app/memory-receipt/[token]/receipt-status.tsx'), 'utf8');
  const share = readFileSync(join(root, 'components/share-family.tsx'), 'utf8');
  const storyControls = readFileSync(join(root, 'app/story/story-controls.tsx'), 'utf8');
  assert.doesNotMatch(stats, /claimantName|claimantContact|proposedName|story:/);
  assert.match(stats, /groupBy\(memorySubmissions\.kind\)/);
  assert.match(receipt, /\/api\/memories\/\$\{token\}/);
  assert.match(share, /navigator\.share/);
  assert.match(share, /wa\.me/);
  assert.match(storyControls, /story-mode/);
});

test('one comparison instrument is visible in both public and private featured-image galleries', () => {
  const compare = readFileSync(join(root, 'components/restoration-compare.tsx'), 'utf8');
  const modal = readFileSync(join(root, 'app/gallery/page.tsx'), 'utf8');
  const studio = readFileSync(join(root, 'app/studio/studio.tsx'), 'utf8');
  assert.match(compare, /type="range"/);
  assert.match(compare, /sourceLabel = "Source"/);
  assert.match(compare, />Split<|>Split\s*</);
  assert.match(compare, />Study<|>Study\s*</);
  assert.match(compare, /requestFullscreen/);
  assert.match(modal, /<RestorationCompare/);
  assert.match(modal, /All images and variations/);
  assert.match(modal, /aria-label="Compare source and selected variation"/);
  assert.match(studio, /<RestorationCompare/);
  assert.match(studio, /Featured image and all AI variations/);
  assert.match(studio, /aria-label="Compare source and selected variation"/);
  assert.match(studio, /aria-label="Source and AI generations"/);
  assert.doesNotMatch(studio, /GenerationReviewDialog/);
});

test('restoration makes source-safe current-model commissioning explicit', () => {
  const studio = readFileSync(join(root, 'app/studio/studio.tsx'), 'utf8');
  const contribute = readFileSync(join(root, 'app/contribute/contribution-form.tsx'), 'utf8');
  assert.match(studio, /Clean & preserve/);
  assert.match(studio, /Repair damage/);
  assert.match(studio, /Explore colour/);
  assert.match(studio, /Commission a new AI study/);
  assert.match(studio, /Choose the current image model/);
  assert.match(studio, /Source locked/);
  assert.match(studio, /Review the exact prompt before commissioning/);
  assert.doesNotMatch(studio, /Advanced engine choice/);
  assert.match(contribute, /name="restorationPreference"/);
  assert.match(contribute, /name="aiProcessingConsent"/);
  assert.match(contribute, /May the archive create a private AI restoration study/);
  assert.match(contribute, /Preserve only selected/);
});

test('current image-model contract is versioned and preservation constrained', () => {
  const server = readFileSync(join(root, 'lib/archive-server.ts'), 'utf8');
  const contract = readFileSync(join(root, 'lib/restoration-contract.ts'), 'utf8');
  const route = readFileSync(join(root, 'lib/restoration-service.ts'), 'utf8');
  assert.match(server, /MODEL_REGISTRY = RESTORATION_MODELS/);
  assert.match(contract, /gpt-image-2-2026-04-21/);
  assert.match(contract, /gemini-3\.1-flash-image/);
  assert.match(contract, /gemini-3-pro-image/);
  assert.match(contract, /preservation-v5-2026-07/);
  assert.match(contract, /50 \* 1024 \* 1024/);
  assert.match(contract, /LOCKED INVARIANTS/);
  assert.match(contract, /A visibly unresolved area is better than a convincing invention/);
  assert.doesNotMatch(route, /form\.set\("input_fidelity"/);
  assert.match(route, /form\.set\("quality", "high"\)/);
  assert.match(route, /form\.set\("size", "auto"\)/);
  assert.match(route, /form\.set\("background", "opaque"\)/);
  assert.match(route, /mime_type: "image\/jpeg"/);
});

test("private face observations are consent-gated and provider-stateless", () => {
  const endpoint = readFileSync(
    join(root, "app/api/studio/images/[id]/analyze/route.ts"),
    "utf8",
  );
  const analyzer = readFileSync(join(root, "lib/photo-analysis.ts"), "utf8");
  assert.match(endpoint, /aiProcessingConsent !== "granted"/);
  assert.match(endpoint, /status === "submitted"/);
  assert.match(endpoint, /analyzePhotoWithGemini/);
  assert.match(analyzer, /store: false/);
  assert.match(analyzer, /Never identify, name, or guess who a person is/);
});
