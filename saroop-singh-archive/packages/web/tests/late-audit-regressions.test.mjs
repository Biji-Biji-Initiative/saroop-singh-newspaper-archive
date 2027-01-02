import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import YAML from "yaml";

const root = new URL("..", import.meta.url).pathname;
const read = (file) => readFileSync(join(root, file), "utf8");

test("the clipping search forgives how somebody types a name", async () => {
  const { searchable, typeset } = await import("../lib/words.ts");
  const printed = searchable("St. John's Institution; the V.I.O.B.A. runner; the half-mile");
  for (const typed of ["st john’s", "St. John's", "VIOBA", "v.i.o.b.a.", "half mile", "HALF-MILE"]) {
    assert.ok(searchable(typed).split(" ").every(word => printed.includes(word)), `"${typed}" finds nothing`);
  }
  assert.equal(typeset('He "ran beautifully" at Selangor\'s sports'), "He “ran beautifully” at Selangor’s sports");
});

test("media authorization resolves the complete object key instead of assuming a UUID path segment", () => {
  const route = read("app/api/media/[...key]/route.ts");

  assert.match(route, /const objectKey = key\.join\("\/"\)/);
  assert.match(route, /eq\(archiveImages\.originalKey, objectKey\)/);
  assert.match(route, /eq\(archiveImages\.publishedKey, objectKey\)/);
  assert.match(route, /image\?\.status === "published" &&\s*image\.originalKey === objectKey/);
  assert.match(route, /eq\(restorationRuns\.outputKey, objectKey\)/);
  assert.match(route, /\["approved", "recovered-historical"\]/);
  assert.doesNotMatch(route, /\bkey\s*\[\s*1\s*\]/);
  assert.doesNotMatch(route, /\bgetImage\s*\(/);
});

test("photographs are shown whole, in light copies, with their size reserved", () => {
  const page = read("app/gallery/[id]/page.tsx");
  assert.match(page, /srcSet=\{sizes\?\.map/);
  assert.match(page, /className="block h-auto w-full"/);
  assert.match(page, /height=\{largest\?\.height/);
  const wall = read("app/gallery/photograph-wall.tsx");
  assert.match(wall, /srcSet=\{original\.srcSet\}/);
  assert.match(wall, /width=\{original\.width\}\s*height=\{original\.height\}/);
  assert.match(read("app/globals.css"), /\.plate img \{\s*display: block;\s*width: 100%;\s*height: auto;/);
  for (const source of [page, wall]) assert.doesNotMatch(source, /object-cover/);
});

test("a photograph page shows the original and says plainly that AI versions are guesses", () => {
  const photograph = read("app/gallery/[id]/page.tsx");
  assert.match(photograph, /src=\{largest\?\.src \|\| record\.originalImageUrl\}/);
  assert.match(photograph, /Download the original file/);
  assert.match(photograph, /The first picture is the original/);
  assert.match(photograph, /An AI version guesses at what it can&rsquo;t see, faces too/);
  assert.match(photograph, /\/remember\?photo=\$\{record\.id\}/);
});

test("the public gallery offers no way to make, rate or hide AI versions", () => {
  const gallery = read("app/gallery/page.tsx");
  const familyCuration = read("app/api/family/studies/[id]/route.ts");

  assert.doesNotMatch(gallery, /<FamilyStudyMaker|updateFamilyStudy|Make top pick/);
  assert.match(familyCuration, /familyImageMakingEnabled\(\)/);
  assert.match(familyCuration, /restoration:family-curation-updated/);
  assert.match(familyCuration, /family-workspace/);
});

test("family curation persists a rating, gallery rank, and visibility without exposing hidden variants", () => {
  const schema = read("db/schema.ts");
  const curation = read("app/api/studio/runs/[id]/curation/route.ts");
  const gallery = read("lib/public-gallery.ts");
  const media = read("app/api/media/[...key]/route.ts");
  const studio = read("app/studio/studio.tsx");

  assert.match(schema, /familyRating: integer\("family_rating"\)/);
  assert.match(schema, /galleryRank: integer\("gallery_rank"\)/);
  assert.match(schema, /galleryVisibility: text\("gallery_visibility"\)\.notNull\(\)\.default\("visible"\)/);
  assert.match(curation, /requireArchiveAdmin\("\/studio"\)/);
  assert.match(curation, /hasTrustedArchiveOrigin/);
  assert.match(curation, /restoration:family-curation-updated/);
  assert.match(curation, /galleryVisibility: nextVisibility/);
  assert.match(gallery, /eq\(restorationRuns\.galleryVisibility, "visible"\)/);
  assert.match(media, /eq\(restorationRuns\.galleryVisibility, "visible"\)/);
  assert.match(studio, /Only the family sees this/);
  for (const file of ["lib/public-gallery.ts", "lib/viewer-photographs.ts", "components/photograph-viewer.tsx", "app/api/gallery/route.ts"]) {
    assert.doesNotMatch(read(file), /rating/i, `${file} must not show visitors what the family thinks of a version`);
  }
  assert.match(studio, /Hide it from the site/);
  assert.match(studio, /Its place in the row/);
});

test("a memory is attached only to what the reader opened the form from", () => {
  const room = read("app/remember/memory-room.tsx");
  assert.match(room, /photos\.find\(item => item\.id === about\)/);
  assert.match(room, /clippings\.find\(item => item\.slug === about\)/);
  assert.match(room, /if \(photo\) memory\.set\("subjectId", photo\.id\);\s*else if \(clipping\) memory\.set\("subjectId", clipping\.slug\);/);
  assert.equal((room.match(/"subjectId"/g) || []).length, 2, "nothing else may choose a subject");
  assert.doesNotMatch(room, /photos\[0\]|clippings\[0\]/);
});

test("a practice run sends nothing, and a name is shown only when its owner asks", () => {
  const room = read("app/remember/memory-room.tsx");
  const practice = room.indexOf("if (practice) {");
  const sending = room.indexOf('fetch("/api/memories"');
  assert.ok(practice > 0 && practice < sending, "the practice run must finish before anything is sent");
  assert.match(room.slice(practice, sending), /setSent\(\{ name, receiptUrl: null \}\);\s*return;/);
  assert.match(room, /const showing = text\("showing"\) \|\| "private";/);
  assert.match(room, /defaultChecked=\{value === "private"\}/);
  assert.match(room, /if \(showing !== "private"\) memory\.set\("mayPublish", "yes"\);/);
  assert.match(room, /This is an example, not a real memory/);
  // Safari left the thanks above the screen when only the focus moved to it.
  assert.match(room, /thanks\.current\?\.closest\("section"\)\?\.scrollIntoView\(\);/);
});

test("the memory form says what is missing instead of refusing silently", () => {
  const room = read("app/remember/memory-room.tsx");
  assert.match(room, /disabled=\{busy \|\| recording\}/);
  assert.match(room, /Add your name, so the family knows who it is from/);
  assert.match(room, /Write what you remember\. One line is enough/);
  assert.match(room, /Your words are still here/);
  assert.match(room, /box\.focus\(/);
  for (const field of ["story", "claimantName", "proposedName", "positionDescription", "voice", "file"]) {
    assert.ok(room.includes(`{problemAt("${field}")}`), `what is wrong with ${field} is said beside it`);
  }
  assert.match(room, /role="alert"/);
});

test("nothing typed is lost by leaving the page or trying the practice one", () => {
  const room = read("app/remember/memory-room.tsx");
  assert.match(room, /onInput=\{\(\) => keep\(\)\}/);
  assert.match(room, /function startPractice\(\) \{\s*keep\(\);/, "the real words are kept before the example takes their place");
  assert.match(room, /if \(!practice && form\.current\) keepDraft/, "the example is never kept as if it were real");
  assert.ok(room.indexOf("dropDraft(about)") > room.indexOf("if (!response.ok)"), "words are let go only once they have arrived");
});

test("one name does not finish a photograph of several people", () => {
  const display = read("lib/photograph-display.ts");
  assert.ok(display.indexOf('if (severalPeople(record)) return "Who are they?"') < display.indexOf("return namesOf(record)"));
  assert.match(read("app/gallery/page.tsx"), /namesOf\(record\) && !severalPeople\(record\)/);
});

test("the clippings search forgives a spelling and keeps its place", async () => {
  const { soundsLike } = await import("../lib/words.ts");
  for (const [typed, printed] of [["railways", "railway"], ["hocky", "hockey"], ["swaroop", "saroop"], ["sarup", "saroop"], ["tomas", "thomas"], ["serembam", "seremban"]]) {
    assert.ok(soundsLike(typed, printed), `${typed} should find ${printed}`);
  }
  for (const [typed, printed] of [["thomas", "singh"], ["ipoh", "relay"], ["clubb", "cup"], ["tomas", "times"], ["1938", "1939"]]) {
    assert.ok(!soundsLike(typed, printed), `${typed} should not find ${printed}`);
  }
  assert.match(read("app/articles/clipping-list.tsx"), /replaceState\(window\.history\.state, ""/);
});

test("identifications require a subject, a name, and either an anchor or position description", () => {
  const room = read("app/remember/memory-room.tsx");
  const route = read("app/api/memories/route.ts");

  assert.match(room, /name="positionDescription"/);
  assert.match(room, /if \(person && !anchor && !text\("positionDescription"\)\) return complain/);
  assert.match(route, /normalizedAnchorX < 0 \|\| normalizedAnchorX > 1/);
  assert.match(route, /normalizedAnchorY < 0 \|\| normalizedAnchorY > 1/);
  assert.match(route, /kind === "identify" && !subjectId/);
  assert.match(route, /kind === "correction" && !subjectId/);
  assert.match(route, /kind === "identify" && !proposedName/);
  assert.match(
    route,
    /kind === "identify" && \(anchorX === null \|\| anchorY === null\) && !positionDescription/,
  );
  assert.match(route, /Position in photograph: \$\{positionDescription\}/);
  assert.match(route, /\["story", "correction"\]\.includes\(kind\) && !submittedStory\.trim\(\)/);
});

test("a contributed photograph never opts itself in to AI", () => {
  const form = read("app/contribute/contribution-form.tsx");
  assert.match(form, /const \[mayUseAi, setMayUseAi\] = useState\(false\);/, "the box starts empty");
  assert.match(form, /if \(mayUseAi\) \{\s*parcel\.set\("aiProcessingConsent", "yes"\);/);
  assert.equal((form.match(/"aiProcessingConsent"/g) || []).length, 1, "nothing else may say yes");
  assert.match(form, /Photographs with children in them are never sent/);
  const route = read("app/api/contribute/route.ts");
  assert.match(route, /const aiConsentGranted = form\.get\("aiProcessingConsent"\) === "yes"/);
  assert.match(
    route,
    /const restorationPreference = aiConsentGranted &&[\s\S]*?\? requestedPreference : "original-only"/,
  );
  assert.match(route, /aiProcessingConsent: aiConsentGranted \? "granted" : "declined"/);
});

test("memory totals exclude rejected and withdrawn claims and fail explicitly", () => {
  const route = read("app/api/memories/stats/route.ts");
  assert.match(
    route,
    /notInArray\(memorySubmissions\.status, \["rejected", "withdrawn"\]\)/,
  );
  assert.match(route, /status: 503/);
  assert.match(route, /Contribution totals are temporarily unavailable/);
});

test("the clipping viewer finds his name and works without a pinch", () => {
  const viewer = read("components/picture-viewer.tsx");
  const scans = JSON.parse(read("content/scans.json"));
  assert.match(read("app/articles/[slug]/evidence-lens.tsx"), /<PictureViewer/);
  assert.match(read("app/gallery/[id]/page.tsx"), /<OpenPicture/);
  assert.match(viewer, /Find his name/);
  for (const label of ["Closer", "Further out"]) assert.match(viewer, new RegExp(`aria-label="${label}"`));
  assert.match(viewer, />Close</);
  assert.match(viewer, /popstate/, "the phone's Back button must close the picture");
  assert.match(viewer, /onKeyDown/);
  for (const [file, scan] of Object.entries(scans)) {
    assert.ok(scan.width > 0 && scan.height > 0, `${file} needs its size`);
    for (const [left, top, right, bottom] of scan.names || (scan.name ? [scan.name] : [])) {
      assert.ok(left < right && top < bottom && right <= scan.width && bottom <= scan.height, `${file} marks a place outside the scan`);
      const shown = ([x0, y0, x1, y1]) => left < x1 && right > x0 && top >= y0 && bottom <= y1;
      assert.ok((scan.paper || [[0, 0, scan.width, scan.height]]).some(shown), `${file} cuts away a line that names him`);
    }
    for (const [left, top, right, bottom] of scan.paper || []) {
      assert.ok(left >= 0 && top >= 0 && left < right && top < bottom && right <= scan.width && bottom <= scan.height, `${file} shows newspaper outside the scan`);
    }
  }
});

test("the fabricated 1957 record stays withdrawn and redirects to its 1937 canonical source", () => {
  const articlePath =
    "content/articles/published/1957-07-15_straits-times_sikh-runners-state-record-half-mile.md";
  const article = read(articlePath);
  const frontmatterMatch = article.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  assert.ok(frontmatterMatch, "withdrawn record must keep an auditable frontmatter note");
  const frontmatter = YAML.parse(frontmatterMatch[1]);
  const page = read("app/articles/[slug]/page.tsx");
  const loader = read("lib/articles.ts");

  assert.equal(frontmatter.status, "withdrawn");
  assert.equal(frontmatter.people.length, 0);
  assert.match(frontmatter.source, /19 July 1937/);
  assert.match(frontmatter.withdrawn_reason, /unsupported/);
  assert.equal(frontmatter.canonical_of, "1937-07-19_straits-times_selangor-athletic-championships-full-page");
  assert.doesNotMatch(article, /His time was 2 min/);
  assert.match(loader, /\['withdrawn', 'source-unavailable'\]\.includes\(parseArticleFile\(fileContents\)\.data\.status\)/);
  assert.match(page, /const canonicalSlug = getWithdrawnCanonicalSlug\(slug\)/);
  assert.match(page, /if \(canonicalSlug\) permanentRedirect\(`\/articles\/\$\{canonicalSlug\}`\)/);
  assert.match(loader, /data\.status === 'withdrawn' && typeof data\.canonical_of === 'string'/);
  const redirects = page.indexOf("permanentRedirect(`/articles/");
  assert.ok(redirects > 0 && redirects < page.indexOf("if (!article) notFound()"), "the redirect must run before the withdrawn record reaches notFound()");
});
