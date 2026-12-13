// Lab, PageSpeed slot: the result of the automatic test that runs after every push to production
// (lib/lighthouse.ts). When it cannot be loaded, says so and links to the workflow runs.
import { LIGHTHOUSE_RUNS, LIGHTHOUSE_SOURCE, latestLighthouse, type LighthouseScores } from "@/lib/lighthouse";

const line = (s: LighthouseScores) =>
  `Performance ${s.performance}, Accessibility ${s.accessibility}, Best Practices ${s.bestPractices}, SEO ${s.seo}` +
  (s.lcp ? ` (LCP ${s.lcp}, TBT ${s.tbt}, CLS ${s.cls})` : "");

export default async function LatestLighthouse() {
  const run = await latestLighthouse();
  return (
    <div className="mt-3 border-l-2 border-brand-700 pl-3 text-sm text-ink-700">
      <p className="font-semibold text-ink-900">Tested again after every push</p>
      {run ? (
        <>
          <p className="mt-1">
            Latest automatic run:{" "}
            <time dateTime={run.date}>
              {new Date(run.date).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}
            </time>{" "}
            (Paris time), version {run.commit.slice(0, 7)}.
          </p>
          <p className="mt-1">Home, mobile: {line(run.mobile)}.</p>
          <p className="mt-1">Home, desktop: {line(run.desktop)}.</p>
        </>
      ) : (
        <p className="mt-1">The latest automatic result could not be loaded.</p>
      )}
      <p className="mt-1">
        Lighthouse {run ? run.lighthouse : ""} (the engine behind PageSpeed Insights) runs on a GitHub
        server once each new version is live. Scores can move by a few points between runs.{" "}
        <a href={LIGHTHOUSE_RUNS} className="link">
          Every run
        </a>
        ,{" "}
        <a href={LIGHTHOUSE_SOURCE} className="link">
          raw results
        </a>
        .
      </p>
    </div>
  );
}
