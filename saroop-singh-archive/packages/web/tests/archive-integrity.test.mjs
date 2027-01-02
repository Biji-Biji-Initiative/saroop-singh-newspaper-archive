import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import YAML from 'yaml';
import { spawnSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const articleDir = join(root, 'content/articles/published');
const articleFiles = readdirSync(articleDir).filter(file => file.endsWith('.md') && file !== 'README.md');

const readingPages = [
  'app/page.tsx',
  'app/timeline/page.tsx',
  'app/people/page.tsx',
  'app/people/[slug]/page.tsx',
  'app/mysteries/page.tsx',
  'app/family-day/page.tsx',
  'app/premiere/page.tsx',
  'app/methodology/page.tsx',
  'app/contribute/page.tsx',
  'app/contribute/contribution-form.tsx',
  'components/film.tsx',
  'app/half-mile/page.tsx',
  'app/half-mile/race.tsx',
  'app/articles/page.tsx',
  'app/articles/[slug]/page.tsx',
  'app/articles/[slug]/evidence-lens.tsx',
  'app/gallery/page.tsx',
  'app/gallery/[id]/page.tsx',
  'app/gallery/photograph-wall.tsx',
  'components/photograph-viewer.tsx',
  'components/version-strip.tsx',
  'app/remember/page.tsx',
  'app/remember/memory-room.tsx',
  'app/about/page.tsx',
  'app/privacy/page.tsx',
  'components/layout/header.tsx',
  'components/layout/pages.ts',
  'components/layout/footer.tsx',
  'components/picture-viewer.tsx',
  'components/places-map.tsx',
];

const hidden = ['withdrawn', 'source-unavailable'];

function frontmatter(file) {
  const source = readFileSync(join(articleDir, file), 'utf8');
  const match = source.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  assert.ok(match, `${file} must contain YAML frontmatter`);
  return YAML.parse(match[1]);
}

test('retains every catalogue record while showing each clipping once', () => {
  assert.equal(articleFiles.length, 38);
  assert.equal(new Set(articleFiles).size, articleFiles.length);
  const records = new Map(articleFiles.map(file => [file.replace(/\.md$/, ''), frontmatter(file)]));
  const shown = [...records].filter(([, data]) => !hidden.includes(data.status));
  const withdrawn = [...records].filter(([, data]) => data.status === 'withdrawn');
  assert.equal(shown.length, 24);
  assert.equal(withdrawn.length, 13);
  for (const [slug, data] of withdrawn) {
    const kept = records.get(data.canonical_of);
    assert.ok(kept, `${slug} must name the record that replaces it`);
    assert.ok(!hidden.includes(kept.status), `${slug} must lead to a record that is on show`);
  }
  assert.equal(records.get('unknown-date_unknown-newspaper_sports-contributions-saroop-singh').status, 'source-unavailable');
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
  const fromTheDatabase = [
    'app/gallery/page.tsx',
    'app/gallery/[id]/page.tsx',
    'app/remember/page.tsx',
    'app/mysteries/page.tsx',
    'app/people/[slug]/page.tsx',
  ];
  for (const file of fromTheDatabase) {
    const source = readFileSync(join(root, file), 'utf8');
    assert.match(source, /listPublicGalleryRecords/);
    assert.match(source, /export const revalidate = 3600;/);
  }
  for (const file of readingPages) {
    assert.doesNotMatch(readFileSync(join(root, file), 'utf8'), /force-dynamic|cookies\(\)|headers\(\)/, `${file} must stay prepared in advance`);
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

test('all 71 versions are with their photographs, each with a name, a true label and its web copies', async () => {
  const { versions } = JSON.parse(readFileSync(join(root, 'content/versions.json'), 'utf8'));
  const { prompts } = JSON.parse(readFileSync(join(root, 'content/version-prompts.json'), 'utf8'));
  const photographs = JSON.parse(readFileSync(join(root, 'content/photographs.json'), 'utf8'));
  const counts = Object.fromEntries(photographs.map(photograph => [photograph.id.slice(0, 8), versions.filter(version => version.photograph === photograph.id).length]));
  assert.deepEqual(counts, { '0b82b090': 6, '403133f1': 17, '2b11ef96': 6, b9c8894f: 19, '164c301b': 11, f53d8ac4: 6, b527f5e7: 6 });
  assert.equal(versions.length, 71);
  assert.equal(new Set(versions.map(version => version.sha256)).size, 71, 'the same picture must not be counted twice');
  assert.equal(new Set(versions.map(version => version.sha256.slice(0, 8))).size, 71, 'every version needs an address of its own');
  for (const version of versions) {
    assert.ok(version.name.length <= 18, `${version.name} does not fit under a picture on a phone`);
    assert.ok(['gemini', 'gemini-app', 'retouched-colour', 'sharpened'].includes(version.how));
    if (version.how === 'gemini') assert.ok(prompts[version.prompt], `${version.id} must keep the words it was made with`);
    assert.equal(version.display.length, 3);
    for (const size of version.display) {
      assert.ok(size.src.startsWith(`/photographs/${version.sha256.slice(0, 8)}-`));
      assert.ok(existsSync(join(root, 'content', size.src)), `${size.src} is missing`);
    }
  }
});

test('an AI version is never shown without saying so, in the film either', () => {
  const labels = readFileSync(join(root, 'lib/photograph-versions.ts'), 'utf8');
  const viewer = readFileSync(join(root, 'components/photograph-viewer.tsx'), 'utf8');
  const wall = readFileSync(join(root, 'app/gallery/photograph-wall.tsx'), 'utf8');
  assert.match(labels, /if \(!version\) return "AI version";/);
  assert.match(labels, /AI version, \$\{version\.tint\}/);
  assert.match(labels, /Nothing in it was redrawn/);
  assert.match(viewer, /\{picture\.label\}<\/b>/);
  assert.match(viewer, /\$\{picture\.label\} of: \$\{photograph\.title\}/, 'somebody who cannot see it is told too');
  assert.match(wall, /\{picture\.label\}/);
  // The film shows three of the family's own photographs, and only the originals of them.
  const film = readFileSync(join(root, 'app/page.tsx'), 'utf8');
  assert.match(film, /size\?\.src \|\| record\.originalImageUrl/);
  assert.match(film, /!isPrinted\(record\) && !\/group\/i\.test\(record\.title\)/, 'the group photographs have children in them');
  // Versions stand in the family's order; where they have set none, the closest to the photograph come first.
  assert.match(readFileSync(join(root, 'lib/public-gallery.ts'), 'utf8'), /return leftRank - rightRank \|\| closeness\(/);
  // Two pictures in it were made by a program: the two newspaper photographs in colour, each with its label on it.
  assert.match(film, /const COLOUR = "560f26bc"/);
  assert.match(film, /const PAIR_COLOUR = "5cf423d2"/);
  assert.equal(film.match(/inColour\(/g).length, 2);
  for (const picture of ['face', 'pair']) {
    assert.match(film, new RegExp(`src=\\{${picture}\\.colour\\}[\\s\\S]{0,220}<p className="film-ai">AI version</p>`), `${picture} says so on the picture`);
  }
  assert.equal(film.match(/\.colour\}/g).length, 2, 'no other picture of the kind is in the film');
  assert.doesNotMatch(film, /\.restorations|versions\.json|photograph-versions/);
  for (const file of ['app/timeline/page.tsx', 'app/half-mile/page.tsx', 'app/articles/page.tsx', 'app/articles/[slug]/page.tsx']) {
    assert.doesNotMatch(readFileSync(join(root, file), 'utf8'), /listPublicGalleryRecords|versions\.json|photograph-versions/);
  }
});

test('public pages have no fake links, alerts, personal email or outside links', () => {
  const source = readingPages.map(file => readFileSync(join(root, file), 'utf8')).join('\n');
  assert.doesNotMatch(source, /href=["']#["']/);
  assert.doesNotMatch(source, /alert\s*\(/);
  assert.doesNotMatch(source, /\/restore["']/);
  assert.doesNotMatch(source, /mailto:|@[a-z0-9-]+\.(?:com|io|org)/i);
  // The newspaper library's terms ask for permission before anyone links to it.
  assert.doesNotMatch(source, /https?:\/\//);
});

test('the menu is plain links that work before any script runs', () => {
  const header = readFileSync(join(root, 'components/layout/header.tsx'), 'utf8');
  const footer = readFileSync(join(root, 'components/layout/footer.tsx'), 'utf8');
  const pages = readFileSync(join(root, 'components/layout/pages.ts'), 'utf8');
  for (const path of ['/', '/articles', '/gallery', '/timeline', '/half-mile', '/people', '/mysteries', '/remember', '/contribute', '/family-day', '/methodology', '/about']) {
    assert.ok(pages.includes(`href: "${path}"`), `the menu must link to ${path}`);
  }
  // "Menu" opens over the page. Without a script it is a link to the same list at the foot of the page.
  assert.match(header, /href="#every-page"/);
  assert.match(footer, /id="every-page"/);
  for (const source of [header, footer]) assert.match(source, /pages(?:\.filter\([^\n]*\))?\.map\(/);
  assert.doesNotMatch(header, /createPortal|useState/);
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

test('the story data stands on clippings that are on show', async () => {
  const { life, cropBySlug, portrait, portraitCaption, milePhotograph, milePhotographCaption, portraitSlug, milePhotographSlug, recordSlug } =
    await import('../data/knowledge/chapters.ts');
  const shown = new Map(
    articleFiles.map(file => [file.replace(/\.md$/, ''), file]).filter(([, file]) => !hidden.includes(frontmatter(file).status)),
  );
  const plain = text => text.replace(/[*_`]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').toLowerCase();

  assert.ok(life.length >= 10);
  assert.deepEqual(life.map(stop => stop.year), life.map(stop => stop.year).toSorted((a, b) => a - b), 'his life must run in order');
  for (const stop of life) {
    assert.ok(stop.sources.length > 0, `${stop.id} must name its clipping`);
    for (const slug of stop.sources) assert.ok(shown.has(slug), `${stop.id} rests on ${slug}, which is not on show`);
    const words = stop.sources.map(slug => plain(readFileSync(join(articleDir, shown.get(slug)), 'utf8'))).join(' ');
    for (const [, quote] of `${stop.headline} ${stop.text}`.matchAll(/\u201c([^\u201d]+)\u201d/g)) {
      assert.ok(words.includes(plain(quote).replace(/[.,]$/, '')), `${stop.id} quotes "${quote}", which its clippings do not say`);
    }
  }
  for (const slug of [portraitSlug, milePhotographSlug, recordSlug, ...Object.keys(cropBySlug)]) assert.ok(shown.has(slug), `${slug} is not on show`);
  for (const crop of [portrait, portraitCaption, milePhotograph, milePhotographCaption, ...life.map(stop => stop.crop), ...Object.values(cropBySlug)]) {
    assert.ok(existsSync(join(root, 'public', crop.src)), `${crop.src} is missing`);
    assert.ok(crop.reads.length > 10, `${crop.src} needs its words typed out`);
  }
  for (const stop of life.filter(stop => stop.year > 1949)) assert.match(stop.doubt, /could be another man/);
});

test('pages say what is not known and never bring back withdrawn claims', () => {
  const front = readFileSync(join(root, 'app/page.tsx'), 'utf8');
  const timeline = readFileSync(join(root, 'app/timeline/page.tsx'), 'utf8');
  const race = readFileSync(join(root, 'app/half-mile/page.tsx'), 'utf8');
  const chapters = readFileSync(join(root, 'data/knowledge/chapters.ts'), 'utf8');
  assert.match(timeline, /What we still don/);
  for (const page of [front, timeline]) assert.match(page, /No clipping says/);
  assert.match(front, /Nobody has yet said that Saroop Singh is in any of/);
  assert.match(race, /our guess at how it looked/);
  assert.match(race, /Morning Tribune/);
  assert.doesNotMatch(chapters, /1957-/);
  assert.doesNotMatch(chapters, /olympic-games/);
  assert.doesNotMatch(front + timeline + chapters, /family'?s? highlighter/i);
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
  assert.match(styles, /:focus-visible/);
  assert.match(robots, /\/studio/);
  assert.match(sitemap, /getAllArticles/);
  const shareImage = layout.match(/\/share\/[a-z0-9-]+\.jpg/)?.[0];
  assert.ok(shareImage && existsSync(join(root, 'public', shareImage)), 'the picture shown when the link is shared must exist');
});

test('Back returns to the story after a jump within a page', () => {
  // Next.js ignores the history entry a plain "#" link makes, so Back would leave the wrong page on the screen.
  const jumps = readFileSync(join(root, 'components/in-page-jumps.tsx'), 'utf8');
  assert.match(readFileSync(join(root, 'app/layout.tsx'), 'utf8'), /<InPageJumps \/>/);
  assert.match(jumps, /history\.state === null\) window\.history\.replaceState\(before, ""\)/);
  // Smooth scrolling everywhere would also slide the page down from the top on Back.
  assert.doesNotMatch(readFileSync(join(root, 'app/globals.css'), 'utf8'), /html \{\s*scroll-behavior: smooth/);
});

test('family photographs of unnamed people are kept out of search engines', () => {
  for (const file of ['app/gallery/page.tsx', 'app/gallery/[id]/page.tsx', 'app/mysteries/page.tsx']) {
    assert.match(readFileSync(join(root, file), 'utf8'), /robots: \{ index: false/);
  }
  assert.doesNotMatch(readFileSync(join(root, 'app/sitemap.ts'), 'utf8'), /listPublicGalleryRecords|"\/(?:gallery|mysteries)/);
});

test('memories are bounded before they are stored', () => {
  const room = readFileSync(join(root, 'app/remember/memory-room.tsx'), 'utf8');
  const route = readFileSync(join(root, 'app/api/memories/route.ts'), 'utf8');
  assert.match(room, /LONGEST_RECORDING = 300/);
  assert.match(room, /maxLength=\{8000\}/);
  assert.match(room, /aria-busy=\{busy\}/);
  assert.match(room, /role="alert"/);
  assert.match(route, /1024 \* 1024/);
});

test('biography does not outrun the reviewed evidence', () => {
  const about = readFileSync(join(root, 'app/about/page.tsx'), 'utf8');
  assert.doesNotMatch(about, /Active 1936-1957|Transitions to sports administration|Mentors younger athletes|benchmark for future generations/);
  assert.match(about, /Is it always the same man\?/);
  assert.match(about, /After the war we can&rsquo;t be sure/);
  assert.match(about, /What we got wrong/);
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
  assert.match(publication, /First tap “Yes, that is them”/);
  assert.match(publication, /public:published/);
  assert.match(publication, /public:removed/);
  assert.match(review, /Show the name on the photograph/);
  assert.match(review, /Take the name off the photograph/);
  assert.match(publicRecord, /identityTags/);
  assert.match(publicTags, /eq\(publicIdentityTags\.status, "published"\)/);
  assert.doesNotMatch(publicTags, /claimantName|claimantContact|story/);
  assert.match(archiveExport, /publicIdentityTagEvents/);
});

test('the race page gives both printed times and says which one it uses', () => {
  const race = readFileSync(join(root, 'app/half-mile/page.tsx'), 'utf8');
  assert.match(race, /2 min 5 4\/5 sec/);
  assert.match(race, /We use/);
  assert.match(race, /SourceLinks/);
  assert.match(race, /href="\/remember"/);
});

test('museum interoperability and the offline copy hold public pages only', () => {
  const iiif = readFileSync(join(root, 'app/api/iiif/[id]/manifest/route.ts'), 'utf8');
  const worker = readFileSync(join(root, 'public/sw.js'), 'utf8');
  const offlineRegister = readFileSync(join(root, 'components/offline-register.tsx'), 'utf8');
  assert.match(iiif, /iiif\.io\/api\/presentation\/3\/context\.json/);
  assert.match(iiif, /Archive manifest and checksums/);
  assert.match(worker, /"\/half-mile"/);
  for (const path of ['/api/', '/studio', '/memory-receipt', '/contribution-receipt', '/remember']) assert.ok(worker.includes(`"${path}"`));
  assert.match(worker, /private\|no-store/);
  assert.doesNotMatch(worker, /url\.pathname\.startsWith\("\/_next\/"\)/);
  assert.match(offlineRegister, /updateViaCache: "none"/);
  assert.match(offlineRegister, /registration\.update\(\)/);
});

test('receipts and totals never expose what somebody wrote', () => {
  const stats = readFileSync(join(root, 'app/api/memories/stats/route.ts'), 'utf8');
  const receipt = readFileSync(join(root, 'app/memory-receipt/[token]/receipt-status.tsx'), 'utf8');
  assert.doesNotMatch(stats, /claimantName|claimantContact|proposedName|story:/);
  assert.match(stats, /groupBy\(memorySubmissions\.kind\)/);
  assert.match(receipt, /\/api\/memories\/\$\{encodeURIComponent\(token\)\}/);
  assert.doesNotMatch(receipt, /receipt\.(?:story|name|claimant|contact)/);
});

test('the family studio compares a source with its variations side by side', () => {
  const compare = readFileSync(join(root, 'components/restoration-compare.tsx'), 'utf8');
  const studio = readFileSync(join(root, 'app/studio/studio.tsx'), 'utf8');
  assert.match(compare, /type="range"/);
  assert.match(compare, /sourceLabel = "The original"/);
  assert.match(compare, /"Half and half"/);
  assert.match(compare, /aria-pressed=\{on\}/);
  assert.match(studio, /<RestorationCompare/);
  assert.match(studio, /We compared the faces, hands, clothes and writing with the original/);
  assert.doesNotMatch(studio, /GenerationReviewDialog/);
});

test('restoration makes source-safe current-model commissioning explicit', () => {
  const maker = readFileSync(join(root, 'components/family-study-maker.tsx'), 'utf8');
  const contribute = readFileSync(join(root, 'app/api/contribute/route.ts'), 'utf8');
  const room = readFileSync(join(root, 'app/remember/memory-room.tsx'), 'utf8');
  for (const recipe of ['conservative', 'structural', 'clarity', 'colourResearch']) assert.match(maker, new RegExp(`id: "${recipe}"`), 'all four of the family\'s recipes are offered');
  assert.match(maker, /Every colour is a guess/);
  assert.match(maker, /const PROGRAM = "gpt-image-2\.6-sunburst"/);
  assert.match(maker, /The original is never touched/);
  assert.match(maker, /Read the exact instructions first/);
  assert.match(maker, /Nothing goes on the site until you put it there/);
  assert.match(maker, /useState\(false\);[\s\S]*if \(!noChildren\) return/, 'nobody is asked to untick it');
  assert.match(contribute, /aiConsentGranted \? "granted" : "declined"/);
  assert.doesNotMatch(room, /aiProcessingConsent|restorationPreference/, 'the public form never asks for or grants AI processing');
});

test('current image-model contract is versioned and preservation constrained', () => {
  const server = readFileSync(join(root, 'lib/archive-server.ts'), 'utf8');
  const contract = readFileSync(join(root, 'lib/restoration-contract.ts'), 'utf8');
  const route = readFileSync(join(root, 'lib/restoration-service.ts'), 'utf8');
  assert.match(server, /MODEL_REGISTRY = RESTORATION_MODELS/);
  assert.match(contract, /apiModel: "gpt-image-2\.6-sunburst"/);
  assert.doesNotMatch(contract, /gpt-image-2-2026-04-21/, 'OpenAI shuts that model down on 10 February 2027');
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
