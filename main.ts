// Boost make.fun's newest posts on X — entry program (Node 22, standard library only).
//
// The entry is the posts themselves: up to 4 posts of your own on X, all from
// one public account, each quoting or replying directly to a different one of
// make.fun's newest posts on x.com/makefunai (pool floor post for this bounty:
// https://x.com/makefunai/status/2130102330930467037), make.fun or @makefunai
// and your play code in each one's own words. This program only validates the
// list of those posts' addresses in POSTS.json and copies it to /output,
// deterministically: the house reads POSTS.json from the repository and the
// posts' reposts, quotes and likes from X. Nothing this program writes is scored.
//
// Score: 2 points per repost, 2 per quote, 1 per like, summed over the posts
// named in POSTS.json; the top 50 share $100. Run it locally with:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_POSTS = 4;

// An X post address as X shows it: x.com or twitter.com, optional www./mobile.
// prefix, /status/<digits>, nothing else before the id.
const POST_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([^/]+)\/status\/(\d+)(?:[?#].*)?$/;

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`not valid JSON (${(err as Error).message})`);
}

if (
  typeof parsed !== 'object' ||
  parsed === null ||
  !Array.isArray((parsed as { posts?: unknown }).posts)
) {
  fail('must be an object of the form {"posts": [...]}');
}
const posts = (parsed as { posts: unknown[] }).posts;

if (posts.length > MAX_POSTS) {
  fail(`names ${posts.length} posts, at most ${MAX_POSTS} allowed`);
}
if (posts.length === 0) {
  console.error(
    'POSTS.json names no posts yet: placeholder list, replace it with the ' +
      'addresses of the posts on X before submitting.',
  );
}

const seen = new Set<string>();
for (const post of posts) {
  if (typeof post !== 'string') fail('every post must be a URL string');
  const match = POST_URL.exec(post);
  if (match === null) {
    fail(`${post} is not an x.com/twitter.com /status/<id> address`);
  }
  const [, handle, id] = match;
  if (handle.toLowerCase() === 'makefunai') {
    fail(`${post} is make.fun's own post, not one of yours`);
  }
  if (seen.has(id)) fail(`${post} is named twice`);
  seen.add(id);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), raw);
console.log(`OK: ${posts.length} post(s) listed, POSTS.json copied to ${OUTPUT_DIR}`);
