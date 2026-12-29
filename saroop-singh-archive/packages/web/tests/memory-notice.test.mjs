import assert from "node:assert/strict";
import test from "node:test";
import { MOST_NOTICES_A_DAY, memoryNoticeConfigured, memoryNoticeText, signedHeaders, tellTheFamily } from "../lib/memory-notice.ts";

const notice = { kind: "story", from: "Test Sender", reviewUrl: "https://archive.example.test/studio/memories", earlierToday: 0 };

function withMail(settings, run) {
  const names = ["SES_ACCESS_KEY_ID", "SES_SECRET_ACCESS_KEY", "MEMORY_NOTICE_TO", "ARCHIVE_ADMIN_EMAILS"];
  const before = Object.fromEntries(names.map(name => [name, process.env[name]]));
  for (const name of names) delete process.env[name];
  Object.assign(process.env, settings);
  return Promise.resolve(run()).finally(() => {
    for (const name of names) {
      if (before[name] === undefined) delete process.env[name];
      else process.env[name] = before[name];
    }
  });
}

const mail = { SES_ACCESS_KEY_ID: "example-id", SES_SECRET_ACCESS_KEY: "example-value", ARCHIVE_ADMIN_EMAILS: "one@example.test, two@example.test" };

test("the email names the sender and links to the review page, and nothing more", () => {
  const { subject, text } = memoryNoticeText({ ...notice, from: "Test\r\nBcc: x@example.test" });
  assert.equal(subject, "Someone added to the Saroop Singh archive");
  assert.match(text, /^Test Bcc: x@example\.test sent a memory to the Saroop Singh archive\./);
  assert.match(text, /https:\/\/archive\.example\.test\/studio\/memories/);
  assert.match(memoryNoticeText({ ...notice, kind: "identify" }).text, /a name for somebody in a photograph/);
  assert.match(memoryNoticeText({ ...notice, earlierToday: MOST_NOTICES_A_DAY - 1 }).text, /no more emails until tomorrow/);
});

test("the request is signed the way AWS expects", () => {
  const headers = signedHeaders("{}", "example-id", "example-value", new Date("2026-12-29T03:00:00.000Z"));
  assert.equal(headers["x-amz-date"], "20261229T030000Z");
  assert.match(
    headers.authorization,
    /^AWS4-HMAC-SHA256 Credential=example-id\/20261229\/ap-southeast-1\/ses\/aws4_request, SignedHeaders=content-type;host;x-amz-date, Signature=[0-9a-f]{64}$/,
  );
  assert.ok(!JSON.stringify(headers).includes("example-value"));
});

test("a memory reaches every archive address, and a passing failure is tried again", () => withMail(mail, async () => {
  const calls = [];
  const send = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return new Response("{}", { status: calls.length === 1 ? 503 : 200 });
  };
  assert.equal(memoryNoticeConfigured(), true);
  assert.equal(await tellTheFamily(notice, send, [0, 0, 0]), true);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, "https://email.ap-southeast-1.amazonaws.com/v2/email/outbound-emails");
  assert.deepEqual(calls[1].body.Destination.ToAddresses, ["one@example.test", "two@example.test"]);
}));

test("mail that is refused, missing or over the daily cap never throws", async () => {
  let calls = 0;
  const refused = async () => { calls += 1; return new Response("{}", { status: 403 }); };
  const broken = async () => { calls += 1; throw new Error("offline"); };
  await withMail(mail, async () => {
    assert.equal(await tellTheFamily(notice, refused, [0, 0, 0]), false);
    assert.equal(calls, 1, "a refusal is not worth repeating");
    calls = 0;
    assert.equal(await tellTheFamily(notice, broken, [0, 0, 0]), false);
    assert.equal(calls, 3);
    calls = 0;
    assert.equal(await tellTheFamily({ ...notice, earlierToday: MOST_NOTICES_A_DAY }, refused, [0]), false);
    assert.equal(calls, 0, "nothing is sent past the daily cap");
  });
  await withMail({}, async () => {
    assert.equal(memoryNoticeConfigured(), false);
    assert.equal(await tellTheFamily(notice, refused, [0]), false);
    assert.equal(calls, 0);
  });
});
