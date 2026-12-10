import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(repoRoot, "POSTS.json");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outPath = join(outDir, "POSTS.json");

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function isPostUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    url.protocol === "https:" &&
    url.hostname === "x.com" &&
    /^\/[^/]+\/status\/\d+$/.test(url.pathname)
  );
}

if (!existsSync(sourcePath)) {
  fail(`POSTS.json not found next to main.ts: ${sourcePath}`);
}
mkdirSync(outDir, { recursive: true });
copyFileSync(sourcePath, outPath);

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(outPath, "utf8"));
} catch {
  fail(`copied POSTS.json is not valid JSON: ${outPath}`);
}
if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
  fail("POSTS.json must be an object with a posts array");
}
const posts = (parsed as { posts: unknown }).posts;
if (!Array.isArray(posts) || posts.length !== 4 || !posts.every(isPostUrl)) {
  fail("posts must be exactly 4 https x.com status URLs");
}
if (new Set(posts).size !== posts.length) {
  fail("posts must be 4 distinct URLs");
}
console.log(`ok: validated ${posts.length} posts in ${outPath}`);
