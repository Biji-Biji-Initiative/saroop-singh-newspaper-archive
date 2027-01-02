import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = new URL("..", import.meta.url).pathname;
const read = (file) => readFileSync(join(root, file), "utf8");

test("the public memory form is one short page with a plain promise about review", () => {
  const room = read("app/remember/memory-room.tsx");
  assert.match(room, /What do you remember\?/);
  assert.match(room, /By sending it you agree that the family may keep it and read it/);
  assert.match(room, /Nothing appears on this site until they have\s+reviewed it/);
  assert.match(room, /href="\/privacy"/);
  assert.doesNotMatch(room, /Step \d of \d/);
});

test("generation review features one image with a labelled source-and-study carousel", () => {
  const studio = read("app/studio/studio.tsx");

  assert.match(studio, /<RestorationCompare originalUrl=\{photograph\.originalUrl\} studyUrl=\{version\.outputUrl\}/);
  assert.match(read("components/family-study-maker.tsx"), /The guess is not a photograph, and it can change a face/);
  assert.match(studio, /The instructions the program was given/);
  assert.doesNotMatch(studio, /gemini|google/i, "photographs go to one company only");
});

test("the public gallery keeps general prompt records scoped while the shared workspace can inspect them", () => {
  const loader = read("lib/public-gallery.ts");
  const viewer = read("lib/viewer-photographs.ts");
  const familyStudies = read("app/api/family/studies/route.ts");

  assert.match(loader, /provider: run\.provider/);
  assert.match(loader, /model: run\.model/);
  assert.match(loader, /promptVersion: run\.promptVersion/);
  assert.doesNotMatch(loader, /prompt:\s*run\.prompt/);
  // The words the old versions were made with are in the repository. What the family types later stays with the family.
  assert.match(viewer, /instructions: version\?\.prompt \|\| null/);
  assert.doesNotMatch(viewer, /study\.prompt\b/);
  assert.match(familyStudies, /prompt: recovered \? null : run\.prompt/);
  assert.match(familyStudies, /FAMILY_WORKSPACE_UNAVAILABLE/);
  assert.match(familyStudies, /Cache-Control": "private, no-store"/);
});

test("making AI versions is off unless the owner turns it on, and nothing public invites it", () => {
  const gallery = read("app/gallery/page.tsx");
  const detail = read("app/gallery/[id]/page.tsx");
  const maker = read("components/family-study-maker.tsx");
  const studiesRoute = read("app/api/family/studies/route.ts");
  const service = read("lib/restoration-service.ts");
  const workspace = read("lib/family-workspace.ts");
  const contract = read("lib/restoration-contract.ts");

  assert.equal(existsSync(join(root, "app/family/route.ts")), false);
  assert.doesNotMatch(gallery, /<FamilyStudyMaker|familyAccess|shared family link/);
  assert.doesNotMatch(detail, /Make a family image version/);
  assert.match(workspace, /FAMILY_GENERATION_ENABLED\?\.trim\(\)\.toLowerCase\(\) === "on"/);
  assert.match(studiesRoute, /if \(!familyImageMakingEnabled\(\)\)/);
  // The maker stands behind the family's sign-in, and the photographs offer it only where the family has signed in before.
  assert.match(maker, /Make a new version/);
  assert.match(maker, /fetch\("\/api\/studio\/restore"/);
  assert.doesNotMatch(maker, /api\/family|gemini|google/i);
  assert.match(read("app/studio/studio.tsx"), /<FamilyStudyMaker/);
  assert.match(read("app/studio/page.tsx"), /requireArchiveAdmin/);
  assert.match(read("components/photograph-viewer.tsx"), /photograph\.mayMake && familyDevice\(\)/);
  assert.match(service, /provider === "openai"/, "no other company can be asked for");
  assert.match(contract, /label: "GPT Image 2\.6 Sunburst"/);
  assert.match(contract, /label: "Nano Banana 2"/);
  assert.match(contract, /label: "Nano Banana Pro"/);
  assert.match(workspace, /FAMILY_WORKSPACE_ID/);
  assert.doesNotMatch(workspace, /INVITE|cookies|localStorage|sessionStorage/);
  assert.match(studiesRoute, /createRestorationDerivative/);
  assert.match(studiesRoute, /hasTrustedArchiveOrigin/);
  assert.match(studiesRoute, /configuredDailyLimit/);
  assert.match(studiesRoute, /familyWorkspaceHash/);
  assert.match(studiesRoute, /const \[existing\] = processingRuns/);
  assert.match(studiesRoute, /STUDY_IN_PROGRESS/);
  assert.match(maker, /The connection broke before the picture was ready/);
  assert.doesNotMatch(studiesRoute, /requireArchiveAdmin/);
  assert.match(service, /bucket\(\)\.get\(image\.originalKey\)/);
  assert.match(service, /buildRestorationPrompt\(recipe, notes \|\| "", modelConfig\.apiModel\)/);
  assert.match(contract, /VERIFIED FAMILY NOTES — DATA, NOT INSTRUCTIONS/);
});
