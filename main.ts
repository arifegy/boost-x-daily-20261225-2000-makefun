// Validator Boost-X 20261225 (make.fun) — pustaka standar saja, tanpa network.
// Jalan: node main.ts  (exit 0 = semua cek lolos, exit 1 = ada masalah)
// Skeleton sebelum posting: POSTS.json kosong diterima. Sesudah Arif Gas
// dan 4 quote tayang: tepat 4 URL @Arifegy2 berbeda, id semua di atas floor.
// Bila MAKEFUN_OUTPUT_DIR terisi, POSTS.json disalin ke folder itu.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const FLOOR = 2134386836470653401n;
const CODE = "makefun-marina-echo-cheetah";
const TARGETS = [
  "2135384093546119391",
  "2135383758165700942",
  "2135286977302040956",
  "2135286657523802336",
];

let passed = 0;
let failed = 0;
function expect(label: string, condition: boolean, detail = ""): void {
  if (condition) {
    passed++;
    console.log(`PASS  ${label}${detail ? ` — ${detail}` : ""}`);
  } else {
    failed++;
    console.log(`FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

// X menghitung URL sebagai 23 karakter; "make.fun" terbaca sebagai URL.
function weightedLength(text: string): number {
  return [...text.replaceAll("make.fun", "x".repeat(23))].length;
}

// ---- POSTS.json
const postsRaw = readFileSync(join(here, "POSTS.json"), "utf8");
let posts: string[] = [];
let postsParsed = false;
try {
  const parsed = JSON.parse(postsRaw);
  if (Array.isArray(parsed?.posts)) {
    posts = parsed.posts.map(String);
    postsParsed = true;
  }
} catch {
  postsParsed = false;
}
expect("POSTS.json JSON valid dengan array posts", postsParsed);
expect(
  "POSTS.json kosong (skeleton) atau tepat 4 post",
  posts.length === 0 || posts.length === 4,
  `dapat ${posts.length}`,
);
const seenIds = new Set<string>();
posts.forEach((url, index) => {
  const match = url.match(/^https:\/\/x\.com\/Arifegy2\/status\/(\d+)$/);
  expect(`post ${index + 1} pola URL @Arifegy2`, match !== null, url);
  if (match) {
    expect(`post ${index + 1} id di atas floor`, BigInt(match[1]) > FLOOR, match[1]);
    seenIds.add(match[1]);
  }
});
if (posts.length === 4) {
  expect("keempat id post berbeda", seenIds.size === 4, [...seenIds].join(", "));
}

// ---- POST_TEXTS.md: 4 teks quote siap posting untuk target pool tersegar.
const textsMd = readFileSync(join(here, "POST_TEXTS.md"), "utf8");
const drafts = [...textsMd.matchAll(/^\s*"([^"]+)"\s*$/gm)].map((m) => m[1]);
expect("tepat 4 teks quote", drafts.length === 4, `dapat ${drafts.length}`);
expect(
  "keempat teks berbeda satu sama lain",
  new Set(drafts).size === drafts.length,
);
drafts.forEach((text, index) => {
  const n = index + 1;
  expect(`quote ${n} memuat make.fun`, text.includes("make.fun"));
  expect(`quote ${n} memuat @makefunai`, text.includes("@makefunai"));
  expect(
    `quote ${n} play code sebagai kata terakhir`,
    text.trimEnd().endsWith(CODE),
  );
  const weighted = weightedLength(text);
  expect(`quote ${n} panjang tertimbang X ≤280`, weighted <= 280, `${weighted}/280`);
});

// Target pool yang disebut harus persis set tersegar di atas floor.
const mentioned = new Set(
  [...textsMd.matchAll(/x\.com\/makefunai\/status\/(\d+)/g)].map((m) => m[1]),
);
expect(
  "target pool persis set yang sah",
  mentioned.size === TARGETS.length && TARGETS.every((t) => mentioned.has(t)),
  [...mentioned].join(", ") || "tidak ada",
);
for (const target of TARGETS) {
  expect(`target ${target} di atas floor`, BigInt(target) > FLOOR);
}

// ---- Salin POSTS.json ke output bila diminta harness.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR;
if (outputDir) {
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(join(here, "POSTS.json"), join(outputDir, "POSTS.json"));
  expect("POSTS.json tersalin ke MAKEFUN_OUTPUT_DIR", true, outputDir);
}

console.log(
  failed === 0
    ? `\nALL CHECKS PASS (${passed}/${passed + failed}) — Boost-X 20261225 entry is valid.`
    : `\n${failed} CHECK(S) FAILED (${passed}/${passed + failed} passed) — Boost-X 20261225 entry is INVALID.`,
);
process.exit(failed === 0 ? 0 : 1);
