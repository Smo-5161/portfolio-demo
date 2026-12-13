// Turns two Lighthouse reports (mobile, desktop) into one entry and puts it at the top of the
// history kept on the lab-results branch (30 runs at most). Used by
// .github/workflows/after-deploy.yml; the Lab reads the result through lib/lighthouse.ts.
// Usage: node scripts/lighthouse-summary.mjs mobile.json desktop.json previous.json <commit>
import { readFileSync } from "node:fs";

const [mobileFile, desktopFile, previousFile, commit] = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(f, "utf8"));

const summary = (report) => {
  const c = report.categories;
  const a = report.audits;
  const score = (k) => Math.round((c[k]?.score ?? 0) * 100);
  return {
    performance: score("performance"),
    accessibility: score("accessibility"),
    bestPractices: score("best-practices"),
    seo: score("seo"),
    lcp: a["largest-contentful-paint"]?.displayValue ?? null,
    tbt: a["total-blocking-time"]?.displayValue ?? null,
    cls: a["cumulative-layout-shift"]?.displayValue ?? null,
  };
};

const mobile = read(mobileFile);
const previous = read(previousFile);
const run = {
  date: mobile.fetchTime,
  commit,
  url: mobile.finalDisplayedUrl ?? mobile.finalUrl,
  lighthouse: mobile.lighthouseVersion,
  mobile: summary(mobile),
  desktop: summary(read(desktopFile)),
};
process.stdout.write(JSON.stringify({ runs: [run, ...(previous.runs ?? [])].slice(0, 30) }, null, 2) + "\n");
