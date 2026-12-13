// IndexNow: tells Bing (and through it Yandex, Seznam, Naver and the other members) which pages
// changed, after each deploy. Reads the live sitemap, keeps the pages whose lastmod differs from
// the last submission (all of them the first time, plus llms.txt and llms-full.txt whenever a
// page changed), submits them in one request and prints the history kept on the lab-results
// branch (30 runs at most). Used by .github/workflows/after-deploy.yml; shown in the Lab.
// Usage: node scripts/indexnow.mjs https://antoine-smolar.vercel.app/ previous.json
import { readFileSync } from "node:fs";

const KEY = "f4c9bfbaeb6dbf13d4d43bd98f7dbc64"; // also served as public/f4c9bfbaeb6dbf13d4d43bd98f7dbc64.txt, which proves ownership
const [site, previousFile] = process.argv.slice(2);
const origin = new URL(site).origin;
const previous = JSON.parse(readFileSync(previousFile, "utf8"));
const known = previous.runs?.[0]?.lastmod ?? {};

const xml = await (await fetch(`${origin}/sitemap.xml`)).text();
const lastmod = Object.fromEntries(
  [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => [m[1], m[2] ?? ""]),
);
const changed = Object.keys(lastmod).filter((u) => known[u] !== lastmod[u]);
const urls = changed.length ? [...changed, `${origin}/llms.txt`, `${origin}/llms-full.txt`] : [];

let status = null;
if (urls.length) {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(origin).host, key: KEY, keyLocation: `${origin}/${KEY}.txt`, urlList: urls }),
  });
  status = res.status;
  if (!res.ok) console.error(`IndexNow answered ${res.status}: ${await res.text()}`);
}

// The lastmod values are only remembered once accepted, so a failed submission is retried next time.
const accepted = status === 200 || status === 202;
const run = { date: new Date().toISOString(), status, submitted: urls, lastmod: accepted ? lastmod : known };
process.stdout.write(JSON.stringify({ runs: [run, ...(previous.runs ?? [])].slice(0, 30) }, null, 2) + "\n");
