// Boost X entry (2026-12-28 round): validates POSTS.json and copies
// the quote-post URLs to the output directory.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const data = JSON.parse(raw) as { posts: string[] };

if (!Array.isArray(data.posts) || data.posts.length === 0 || data.posts.length > 4) {
  throw new Error("POSTS.json must list between 1 and 4 post URLs");
}

const seen = new Set<string>();
let account: string | null = null;
const parsed: { url: string; id: bigint }[] = [];

for (const entry of data.posts) {
  if (typeof entry !== "string") {
    throw new Error("POSTS.json entries must be strings");
  }
  const url = entry.trim();
  const match = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{10,25})$/.exec(url);
  if (!match) {
    throw new Error(`Invalid post URL: ${entry}`);
  }
  const [, handle, idText] = match;
  if (seen.has(url)) {
    throw new Error(`Duplicate post URL: ${url}`);
  }
  seen.add(url);
  if (account === null) {
    account = handle.toLowerCase();
  } else if (handle.toLowerCase() !== account) {
    throw new Error(`All posts must come from one account, got ${handle} and ${account}`);
  }
  parsed.push({ url, id: BigInt(idText) });
}

parsed.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const output = { posts: parsed.map((p) => p.url) };

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), JSON.stringify(output, null, 2) + "\n");
console.log(`Wrote ${output.posts.length} post URLs for @${account} in chronological order (round 2026-12-28)`);
