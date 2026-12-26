// Validator Boost-X 20261225 — ditulis ulang dari spek.
// Membaca POSTS.json dan POST_TEXTS.md dari direktori repo
// (relatif terhadap file ini, fallback ke cwd), memvalidasi,
// mencetak PASS/FAIL tiap cek, exit 0 hanya bila semua lolos.
const fs = require("fs");
const path = require("path");

const PLAY_CODE = "makefun-marina-echo-cheetah";
const FLOOR = 2134386836470653401n;
const POST_RE = /^https:\/\/x\.com\/Arifegy2\/status\/\d+$/;
const TARGET_RE = /^https:\/\/x\.com\/makefunai\/status\/(\d+)$/;

let passed = 0;
let total = 0;
function check(name, ok, detail) {
  total += 1;
  if (ok) passed += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
  return ok;
}

function findFile(filename) {
  const dirs = [];
  try {
    if (typeof __dirname === "string" && __dirname) dirs.push(__dirname);
  } catch (e) {}
  dirs.push(process.cwd());
  for (const dir of dirs) {
    const candidate = path.join(dir, filename);
    if (fs.existsSync(candidate)) return candidate;
  }
  return path.join(dirs[0], filename);
}

// Panjang tertimbang X sederhana: URL/domain (mis. make.fun) = 23,
// karakter lain = 1. Tanda baca penutup kalimat sesudah domain
// dihitung terpisah sebagai karakter biasa.
function weightedLength(text) {
  const urlRe =
    /(https?:\/\/[^\s]+|www\.[^\s]+|\b[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/g;
  let length = 0;
  let last = 0;
  let m;
  while ((m = urlRe.exec(text)) !== null) {
    length += m.index - last; // teks biasa sebelum URL/domain
    let token = m[0];
    let trailing = 0;
    while (token.length > 0 && ".,!?;:)]}\"'".includes(token[token.length - 1])) {
      token = token.slice(0, -1);
      trailing += 1;
    }
    length += 23 + trailing;
    last = m.index + m[0].length;
  }
  length += text.length - last;
  return length;
}

function main() {
  // --- POSTS.json ---
  let posts = null;
  try {
    const raw = fs.readFileSync(findFile("POSTS.json"), "utf8");
    const parsed = JSON.parse(raw);
    posts = Array.isArray(parsed) ? parsed : parsed.posts;
    check("POSTS.json terbaca dan berisi array posts", Array.isArray(posts));
  } catch (e) {
    check("POSTS.json terbaca dan berisi array posts", false, String(e.message || e));
  }
  if (!Array.isArray(posts)) posts = [];

  check("tepat 4 post URL", posts.length === 4, `ditemukan ${posts.length}`);
  posts.forEach((url, i) => {
    check(
      `post ${i + 1} format https://x.com/Arifegy2/status/<digits>`,
      typeof url === "string" && POST_RE.test(url),
      String(url)
    );
  });
  check("post URL unik", new Set(posts).size === posts.length);

  // ID post wajib strictly increasing sesuai urutan posting.
  const postIds = posts.map((url) => {
    const m = typeof url === "string" ? /\/status\/(\d+)$/.exec(url) : null;
    return m ? BigInt(m[1]) : null;
  });
  const strictlyIncreasing =
    postIds.length === 4 &&
    postIds.every((id) => id !== null) &&
    postIds.every((id, i) => i === 0 || id > postIds[i - 1]);
  check(
    "4 ID post strictly increasing sesuai urutan posting",
    strictlyIncreasing,
    postIds.map((id) => (id === null ? "invalid" : id.toString())).join(" < ")
  );

  // --- POST_TEXTS.md ---
  let md = "";
  try {
    md = fs.readFileSync(findFile("POST_TEXTS.md"), "utf8");
    check("POST_TEXTS.md terbaca", md.length > 0);
  } catch (e) {
    check("POST_TEXTS.md terbaca", false, String(e.message || e));
  }

  const targets = [];
  const targetRe = /https:\/\/x\.com\/makefunai\/status\/\d+/g;
  let tm;
  while ((tm = targetRe.exec(md)) !== null) targets.push(tm[0]);

  check("tepat 4 target quote @makefunai", targets.length === 4, `ditemukan ${targets.length}`);
  targets.forEach((url, i) => {
    const m = TARGET_RE.exec(url);
    check(
      `target ${i + 1} format https://x.com/makefunai/status/<digits>`,
      m !== null,
      url
    );
    check(
      `target ${i + 1} di atas floor ${FLOOR.toString()}`,
      m !== null && BigInt(m[1]) > FLOOR,
      url
    );
  });
  check("target quote unik", new Set(targets).size === targets.length);

  // --- Teks quote dalam tanda kutip ---
  const texts = [];
  const textRe = /"([^"]+)"/g;
  let qm;
  while ((qm = textRe.exec(md)) !== null) texts.push(qm[1].trim());

  check("tepat 4 teks quote", texts.length === 4, `ditemukan ${texts.length}`);
  texts.forEach((text, i) => {
    check(`teks ${i + 1} mengandung "make.fun"`, text.includes("make.fun"));
    check(`teks ${i + 1} mengandung "@makefunai"`, text.includes("@makefunai"));
    const words = text.split(/\s+/).filter(Boolean);
    const lastWord = words.length ? words[words.length - 1] : "";
    check(
      `teks ${i + 1} kata terakhir persis play code`,
      lastWord === PLAY_CODE,
      `kata terakhir: ${lastWord}`
    );
    const wl = weightedLength(text);
    check(`teks ${i + 1} panjang tertimbang X <= 280`, wl <= 280, `tertimbang ${wl}`);
  });
  check("teks quote unik antar post", new Set(texts).size === texts.length);

  console.log(`${passed}/${total} PASS`);
  process.exit(passed === total && total > 0 ? 0 : 1);
}

main();
