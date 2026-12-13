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

/** A free photo from Unsplash (Unsplash License: free use, no credit required), cropped to 4:3. */
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?w=900&h=675&fit=crop&q=70&auto=format`;

/** The four skills: a name, one plain sentence, a photo and the cases on this site that show it. */
export const skills = [
  {
    id: "skill-strategy",
    label: "Strategy and marketing",
    text: "With my class teams, I study a market and write the plan a company can follow to enter it or launch a product.",
    photo: { src: unsplash("1519992599773-1e1d4029929d"), alt: "A compass and a ruler on a hiking map" },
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
    photo: { src: unsplash("1426927308491-6380b6a9936f"), alt: "Hand tools hanging on a workshop rack" },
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
    photo: { src: unsplash("1511721285502-9f81e79be874"), alt: "Wooden card catalogue drawers in a library" },
    cases: [
      { label: "Helmo Rénovation", href: "/websites#helmo-renovation" },
      { label: "This site", href: "/architecture-lab" },
    ],
  },
  {
    id: "skill-tracking",
    label: "Tracking and CRO",
    text: "I set up the measurement that shows what visitors do and where they leave.",
    photo: { src: unsplash("1570986154189-13ca71517714"), alt: "Footprints in the sand near rocks" },
    cases: [{ label: "The Lab", href: "/architecture-lab#tracking" }],
  },
];
