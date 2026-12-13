// Latest Lighthouse scores of the live home page and latest IndexNow submission, written by .github/workflows/after-deploy.yml
// after every deploy to production, on the lab-results branch. Read at most every 10 minutes,
// so the Lab shows a new result without a new deploy.
export type LighthouseScores = {
  performance: number;
  accessibility: number;
  bestPractices: number;
  seo: number;
  lcp: string | null;
  tbt: string | null;
  cls: string | null;
};
export type LighthouseRun = { date: string; commit: string; url: string; lighthouse: string; mobile: LighthouseScores; desktop: LighthouseScores };

export const LIGHTHOUSE_SOURCE = "https://raw.githubusercontent.com/Smo-5161/portfolio-demo/lab-results/lighthouse.json";
export const LIGHTHOUSE_RUNS = "https://github.com/Smo-5161/portfolio-demo/actions/workflows/after-deploy.yml";

export async function latestLighthouse(): Promise<LighthouseRun | null> {
  try {
    const res = await fetch(LIGHTHOUSE_SOURCE, { next: { revalidate: 600 } });
    if (!res.ok) return null;
    const data = (await res.json()) as { runs?: LighthouseRun[] };
    return data.runs?.[0] ?? null;
  } catch {
    return null;
  }
}

export type IndexNowRun = { date: string; status: number | null; submitted: string[] };
export const INDEXNOW_SOURCE = "https://raw.githubusercontent.com/Smo-5161/portfolio-demo/lab-results/indexnow.json";

/** The last IndexNow submission that sent pages (runs where no page changed are skipped). */
export async function latestIndexNow(): Promise<IndexNowRun | null> {
  try {
    const res = await fetch(INDEXNOW_SOURCE, { next: { revalidate: 600 } });
    if (!res.ok) return null;
    const data = (await res.json()) as { runs?: IndexNowRun[] };
    return data.runs?.find((r) => r.submitted.length > 0) ?? null;
  } catch {
    return null;
  }
}
