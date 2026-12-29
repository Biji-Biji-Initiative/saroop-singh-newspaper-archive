import { createHash, createHmac } from "node:crypto";

const REGION = "ap-southeast-1";
const HOST = `email.${REGION}.amazonaws.com`;
const PATH = "/v2/email/outbound-emails";
const SENDER = "Saroop Singh archive <alerts@mereka.io>";
const WAITS_BEFORE_RETRY = [0, 5_000, 30_000];

/** After this many in a day the family knows to look, and a flood can't fill an inbox. */
export const MOST_NOTICES_A_DAY = 20;

export type MemoryNotice = { kind: string; from: string; reviewUrl: string; earlierToday: number };

const arrived: Record<string, string> = {
  identify: "a name for somebody in a photograph",
  correction: "something to add or put right about a clipping",
  photograph: "a photograph",
  reverse: "the back of a photograph",
  voice: "a voice recording",
};

function settings() {
  const accessKeyId = process.env.SES_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.SES_SECRET_ACCESS_KEY?.trim();
  const to = (process.env.MEMORY_NOTICE_TO || process.env.ARCHIVE_ADMIN_EMAILS || "")
    .split(",")
    .map(address => address.trim())
    .filter(Boolean);
  return accessKeyId && secretAccessKey && to.length ? { accessKeyId, secretAccessKey, to } : null;
}

export function memoryNoticeConfigured(): boolean {
  return settings() !== null;
}

/**
 * The email says who sent something and what kind of thing it is. What they
 * wrote, their phone number and their files stay in the family review page.
 */
export function memoryNoticeText({ kind, from, reviewUrl, earlierToday }: MemoryNotice): { subject: string; text: string } {
  const lines = [
    `${from.replace(/\s+/g, " ").trim()} sent ${arrived[kind] || "a memory"} to the Saroop Singh archive.`,
    `Read it here: ${reviewUrl}`,
    "Nothing appears on the site until you have reviewed it.",
  ];
  if (earlierToday + 1 >= MOST_NOTICES_A_DAY) {
    lines.push(`This is number ${earlierToday + 1} today, so there will be no more emails until tomorrow. Later ones will be waiting on the same page.`);
  }
  return { subject: "Someone added to the Saroop Singh archive", text: lines.join("\n\n") };
}

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const hmac = (key: string | Buffer, value: string) => createHmac("sha256", key).update(value).digest();

/** AWS Signature Version 4 for one JSON request to the SES version 2 API. */
export function signedHeaders(body: string, accessKeyId: string, secretAccessKey: string, now = new Date()): Record<string, string> {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const day = stamp.slice(0, 8);
  const scope = `${day}/${REGION}/ses/aws4_request`;
  const names = "content-type;host;x-amz-date";
  const request = ["POST", PATH, "", "content-type:application/json", `host:${HOST}`, `x-amz-date:${stamp}`, "", names, sha256(body)].join("\n");
  const key = hmac(hmac(hmac(hmac(`AWS4${secretAccessKey}`, day), REGION), "ses"), "aws4_request");
  const signature = hmac(key, ["AWS4-HMAC-SHA256", stamp, scope, sha256(request)].join("\n")).toString("hex");
  return {
    "content-type": "application/json",
    "x-amz-date": stamp,
    authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${names}, Signature=${signature}`,
  };
}

/**
 * Runs after the memory is stored and the sender has their answer, so mail that
 * fails never costs anyone a memory. It is waiting on the review page either way.
 */
export async function tellTheFamily(notice: MemoryNotice, send: typeof fetch = fetch, waits = WAITS_BEFORE_RETRY): Promise<boolean> {
  if (notice.earlierToday >= MOST_NOTICES_A_DAY) return false;
  const configured = settings();
  if (!configured) {
    console.warn("A memory arrived, but email is not set up: SES_ACCESS_KEY_ID, SES_SECRET_ACCESS_KEY and an address are needed.");
    return false;
  }
  const { subject, text } = memoryNoticeText(notice);
  const body = JSON.stringify({
    FromEmailAddress: SENDER,
    Destination: { ToAddresses: configured.to },
    Content: { Simple: { Subject: { Data: subject, Charset: "UTF-8" }, Body: { Text: { Data: text, Charset: "UTF-8" } } } },
  });
  let problem = "";
  for (const wait of waits) {
    if (wait) await new Promise(resolve => setTimeout(resolve, wait));
    try {
      const response = await send(`https://${HOST}${PATH}`, {
        method: "POST",
        headers: signedHeaders(body, configured.accessKeyId, configured.secretAccessKey),
        body,
        signal: AbortSignal.timeout(10_000),
      });
      if (response.ok) {
        console.info("The family was emailed about a new memory");
        return true;
      }
      problem = `SES answered ${response.status}`;
      if (response.status < 500 && response.status !== 429) break;
    } catch (error) {
      problem = error instanceof Error ? error.message : "unknown error";
    }
  }
  console.error("A memory is stored, but the email about it was not sent", { problem });
  return false;
}
