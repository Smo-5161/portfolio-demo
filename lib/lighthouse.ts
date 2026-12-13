// Latest Lighthouse scores of the live home page, written by .github/workflows/lighthouse.yml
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
export const LIGHTHOUSE_RUNS = "https://github.com/Smo-5161/portfolio-demo/actions/workflows/lighthouse.yml";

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
