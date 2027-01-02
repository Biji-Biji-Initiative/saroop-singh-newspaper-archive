import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import Database from "better-sqlite3";

const root = new URL("..", import.meta.url).pathname;
const statements = (file) => readFileSync(join(root, "drizzle", file), "utf8").split("--> statement-breakpoint");
const last = "0015_every_version_back.sql";
const { versions } = JSON.parse(readFileSync(join(root, "content/versions.json"), "utf8"));
const photographs = JSON.parse(readFileSync(join(root, "content/photographs.json"), "utf8"));

/** The archive as it was before: seven photographs and the 36 versions that had come along. */
function archive({ without = [] } = {}) {
  const db = new Database(":memory:");
  for (const file of readdirSync(join(root, "drizzle")).filter(name => name.endsWith(".sql") && name < last).sort()) {
    for (const statement of statements(file)) db.exec(statement);
  }
  const image = db.prepare("INSERT INTO archive_images (id, title, original_key, original_name, original_type, original_bytes, created_by) VALUES (?, ?, ?, ?, 'image/png', 1, 'test')");
  for (const photograph of photographs) if (!without.includes(photograph.id)) image.run(photograph.id, photograph.title, photograph.id, photograph.id);
  const run = db.prepare(`INSERT INTO restoration_runs (id, image_id, provider, model, recipe, prompt, output_key, output_sha256, status, review_status, gallery_visibility, family_rating, created_by)
    VALUES (?, ?, 'historical-import', 'not-recorded', 'historical-enhanced', 'kept', ?, ?, 'ready', 'recovered-historical', ?, ?, 'test')`);
  for (const [index, version] of versions.filter(item => !item.id.startsWith("recovered-")).entries()) {
    if (!without.includes(version.photograph)) run.run(version.id, version.photograph, version.id, version.sha256, index ? "visible" : "hidden", index ? null : 4);
  }
  return db;
}

const migrate = (db) => statements(last).forEach(statement => db.exec(statement));
const count = (db) => db.prepare("SELECT count(*) AS n FROM restoration_runs").get().n;

test("the 35 versions that were left behind join the 36, and nothing that was there changes", () => {
  const db = archive();
  const before = db.prepare("SELECT * FROM restoration_runs ORDER BY id").all();
  assert.equal(before.length, 36);
  migrate(db);
  assert.equal(count(db), 71);
  const after = db.prepare("SELECT * FROM restoration_runs WHERE created_by = 'test' ORDER BY id").all();
  assert.deepEqual(after, before, "a version the family hid or rated stays as the family left it");

  const added = db.prepare("SELECT * FROM restoration_runs WHERE created_by = 'recovered-versions/v1'").all();
  assert.deepEqual(new Set(added.map(run => run.output_sha256)), new Set(versions.filter(item => item.id.startsWith("recovered-")).map(item => item.sha256)));
  for (const run of added) {
    assert.equal(run.image_id, versions.find(item => item.sha256 === run.output_sha256).photograph);
    assert.equal(run.status, "ready");
    assert.equal(run.review_status, "recovered-historical");
    assert.ok(run.published_at);
  }
  assert.equal(db.prepare("SELECT count(*) AS n FROM archive_events WHERE actor = 'recovered-versions/v1'").get().n, 35);
});

test("an archive without the photographs gains nothing, and one photograph fewer brings only its own versions less", () => {
  const empty = archive({ without: photographs.map(photograph => photograph.id) });
  migrate(empty);
  assert.equal(count(empty), 0);
  const winner = photographs.find(photograph => photograph.id.startsWith("403133f1")).id;
  const fewer = archive({ without: [winner] });
  migrate(fewer);
  assert.equal(count(fewer), 71 - 17);
});
