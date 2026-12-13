// Texts of the home page, apart from its layout: also used for the full-site Markdown
// (/llms-full.txt, lib/site-markdown.ts).
import type { Motif } from "@/components/SkillMotif";
import type { WorkSlide } from "@/components/WorkCarousel";

export const HERO = {
  line: "I make sites visible on Google and in AI answers, measure what visitors do, and build the tools a business runs on.",
  next: "Next: Management Trainee at AK Company, January to July 2027.",
  today: "Today: AI Division at Kryptosphere, and a Bachelor of Business Administration at NEOMA Business School.",
};

/** Selected work (home carousel); the screenshots are attached in app/page.tsx. */
export const selectedWork: Omit<WorkSlide, "image">[] = [
  {
    id: "helmo-renovation",
    name: "Helmo Rénovation",
    meta: "Website, June to August 2026",
    text: "A two-month redesign of a renovation company’s WordPress site: SEO, UI and UX for its 64 pages, each with its own desktop and mobile layout, with an assistant I trained. The 83 blog articles weren’t my work.",
    href: "/websites#helmo-renovation",
    cta: "Read the Helmo case",
  },
  {
    id: "fobbs",
    name: "FOBBS",
    meta: "SaaS, since October 2026",
    text: "AI onboarding platform, built as a working prototype with Claude Code.",
    href: "/saas#fobbs",
    cta: "Read the FOBBS case",
  },
  {
    id: "sirtom-factorial",
    name: "SIRTOM",
    meta: "Internal tools, May to August 2024",
    text: "Internship at a public waste authority: I rolled out the Factorial HR software for all 73 staff, replacing paper and Excel, and got everyone on board, including field teams with little or no digital literacy.",
    href: "/internal-tools#sirtom-factorial",
    cta: "Read the SIRTOM case",
    fact: { value: "73 staff", label: "moved from paper and Excel to Factorial, the HR software I rolled out" },
  },
];

/** The four skills: a name, one plain sentence, an animated drawing and the cases that show it. */
export const skills = [
  {
    id: "skill-strategy",
    label: "Strategy and marketing",
    text: "With my class teams, I study a market and write the plan a company can follow to enter it or launch a product.",
    motif: "strategy" as Motif,
    cases: [
      { label: "Airbus in Botswana", href: "/research#airbus-botswana" },
      { label: "Devinci in Asia-Pacific", href: "/research#devinci-apac" },
      { label: "REHAU", href: "/traditional-marketing#rehau-recycle-for-good" },
      { label: "SIRTOM composters", href: "/traditional-marketing#sirtom-shared-composters" },
    ],
  },
  {
    id: "skill-build",
    label: "Build and transform",
    text: "I build tools and prototypes for a team’s daily work, and I train the people who use them.",
    motif: "build" as Motif,
    cases: [
      { label: "FOBBS", href: "/saas#fobbs" },
      { label: "SIRTOM Factorial", href: "/internal-tools#sirtom-factorial" },
      { label: "Formation DABI", href: "/internal-tools#dabi-revision-course" },
      { label: "ChauffeChauffe", href: "/internal-tools#chauffechauffe-crm" },
    ],
  },
  {
    id: "skill-search",
    label: "SEO and GEO",
    text: "I organise a site so Google and AI assistants can find it, understand it and quote it.",
    motif: "search" as Motif,
    cases: [
      { label: "Helmo Rénovation", href: "/websites#helmo-renovation" },
      { label: "This site", href: "/architecture-lab" },
    ],
  },
  {
    id: "skill-tracking",
    label: "Tracking and CRO",
    text: "I set up the measurement that shows what visitors do and where they leave.",
    motif: "tracking" as Motif,
    cases: [{ label: "The Lab", href: "/architecture-lab#tracking" }],
  },
];
