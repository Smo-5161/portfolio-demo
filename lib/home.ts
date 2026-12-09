// Texts of the home page, apart from its layout: also used for the full-site Markdown
// (/llms-full.txt, lib/site-markdown.ts).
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

/** The three skills, with what proves them. */
export const skills = [
  {
    id: "skill-search",
    label: "SEO and GEO",
    title: "Visibility on Google and in AI answers",
    text: "I structure a site so search engines and AI assistants find it, understand it and quote it.",
    proof: "Site architecture and internal linking, technical SEO, content written to be quoted by ChatGPT, Gemini or Perplexity, crawler rules and llms.txt. Applied on a 64-page redesign.",
    link: { href: "/websites", label: "See the website case" },
  },
  {
    id: "skill-tracking",
    label: "Tracking and CRO",
    title: "Measuring what visitors do",
    text: "I set up the measurement a team needs to decide: what visitors do, where they stop, what makes them act.",
    proof: "Tracking plans, Google Tag Manager, GA4 and Microsoft Clarity set up hands-on, Consent Mode v2, A/B tests from hypothesis to analysis plan.",
    link: { href: "/architecture-lab#tracking", label: "See it on this site" },
  },
  {
    id: "skill-build",
    label: "Build and transform",
    title: "Tools and prototypes for a team",
    text: "I turn a business need into a working tool quickly, and bring the people who use it along.",
    proof: "Prototypes and MVPs with Claude Code, Factorial rolled out to 73 staff, a CRM/ERP prototype, self-taught on Odoo, n8n, Claude and Mistral.",
    link: { href: "/internal-tools", label: "See the internal tools" },
  },
];
