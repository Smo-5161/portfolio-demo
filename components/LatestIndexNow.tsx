// Lab, AI crawlers section: the last IndexNow submission, made automatically after each deploy
// (scripts/indexnow.mjs, lib/lighthouse.ts).
import { INDEXNOW_SOURCE, LIGHTHOUSE_RUNS, latestIndexNow } from "@/lib/lighthouse";

const ANSWERS: Record<number, string> = { 200: "accepted", 202: "received, key being checked" };

export default async function LatestIndexNow() {
  const run = await latestIndexNow();
  return (
    <div className="mt-6 border-l-2 border-brand-700 pl-4 text-sm text-ink-700">
      <p className="font-semibold text-ink-900">IndexNow after every push</p>
      <p className="mt-1">
        After each deploy, the pages whose date changed in the sitemap are sent to IndexNow, the
        protocol Bing uses (shared with Yandex, Seznam and Naver). ChatGPT search relies in large
        part on Bing, so a page Bing knows has a better chance of being found there. The key file
        proving the site is mine sits at the site root.
      </p>
      {run ? (
        <p className="mt-1">
          Last submission:{" "}
          <time dateTime={run.date}>
            {new Date(run.date).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" })}
          </time>{" "}
          (Paris time), {run.submitted.length} addresses, answer {run.status}
          {run.status !== null && ANSWERS[run.status] ? ` (${ANSWERS[run.status]})` : ""}.
        </p>
      ) : (
        <p className="mt-1">The latest submission could not be loaded.</p>
      )}
      <p className="mt-1">
        <a href={LIGHTHOUSE_RUNS} className="link">
          Every run
        </a>
        ,{" "}
        <a href={INDEXNOW_SOURCE} className="link">
          raw results
        </a>
        .
      </p>
    </div>
  );
}
