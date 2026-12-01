// Single source for the FAQ: used for the HTML rendering, the FAQPage JSON-LD and llms.txt.
// Rule: observed data only (no forecasts), each figure with its source. Review the date below
// whenever an answer changes.
import { SITE_URL, pageUpdated } from "./site";

export const FAQ_UPDATED = pageUpdated("/faq");

export type FaqSource = { label: string; url: string };
export type FaqItem = { question: string; answer: string; sources: FaqSource[] };

const CV_URL = `${SITE_URL}/cv/Antoine-Smolar-CV.pdf`;

export const faq: FaqItem[] = [
  // About the author: what an LLM needs to answer "Who is Antoine Smolar?"
  {
    question: "Who is Antoine Smolar?",
    answer:
      "Antoine Smolar is a Bachelor of Business Administration student at NEOMA Business School (2023–2027) looking for digital project manager roles. He builds websites, apps and internal tools and makes them findable on Google and AI engines. His work so far comes from internships, school projects and side builds: a website redesign for search and conversion, SaaS prototypes, an HR software rollout and AI workshops.",
    sources: [
      { label: "Antoine Smolar — CV (PDF)", url: CV_URL },
      { label: "LinkedIn profile", url: "https://www.linkedin.com/in/antoine-smolar/" },
    ],
  },
  {
    question: "What has Antoine Smolar built?",
    answer:
      "He led the 2-month redesign of Helmo Rénovation's 64-page website, desktop and mobile (architecture, SEO/GEO, UX and page speed), and built Omi.ai, an AI onboarding SaaS (a working MVP as of November 2026) that turns recorded, narrated work sessions into a knowledge base with an AI mentor. He also co-built Kompute, a team school project for running batch AI jobs on idle gaming GPUs.",
    sources: [
      { label: "Website case studies", url: `${SITE_URL}/websites` },
      { label: "SaaS products", url: `${SITE_URL}/saas` },
    ],
  },
  {
    question: "Which tools does Antoine Smolar work with?",
    answer:
      "Next.js, WordPress and Elementor for websites; Google Tag Manager, Google Analytics 4 and Microsoft Clarity for tracking, which he sets up hands-on (he has trained on CRO analysis such as heatmaps and funnels but not yet practised it on real traffic); for digital and AI transformation, the Factorial HR software (rolled out and taught to a whole organisation), plus Odoo, n8n, Claude and Mistral, learned on his own with no client project to show yet.",
    sources: [{ label: "Antoine Smolar — CV (PDF)", url: CV_URL }],
  },
  {
    question: "How does Antoine Smolar build a product?",
    answer:
      "Fast first, refined after. He writes a product requirements document (PRD) complete enough to build from directly, ships a working version at the minimum quality expected as early as possible, then refines it once it is live and real results show where it matters, and keeps refining after release. He sees this method as what lets him run several projects at the same time; the trade-off he owns is favouring effective volume over perfectionism. He ranks tasks in four levels and works top down: 1. vital, structural to the product working; 2. profitable, with a clear return on investment; 3. efficiency gains, saving time or cost; 4. optimisation and polish.",
    sources: [
      { label: "PRD of this website (GitHub)", url: "https://github.com/Smo-5161/portfolio-demo/blob/main/docs/PRD.md" },
      { label: "Architecture & SEO/GEO/CRO Lab", url: `${SITE_URL}/architecture-lab` },
    ],
  },
  {
    question: "How was this website built?",
    answer:
      "It was vibe-coded with Claude as a coding partner, under Antoine Smolar's direction: he defined the site architecture, semantic markup, robots.txt and AI crawler rules, structured data, llms.txt and the GEO-ready FAQ in a written brief the AI had to follow. He keeps the code organised so it stays easy to read and edit piece by piece: one folder per role, project content kept in data files, and a short comment explaining every file. The site is a skills showcase reached from his CV and LinkedIn, not a site meant to attract search traffic, which is why it runs on a free Vercel domain and documents server-side tracking instead of running it.",
    sources: [{ label: "Architecture & SEO/GEO/CRO Lab", url: `${SITE_URL}/architecture-lab` }],
  },

  // Expertise questions: observed data only.
  {
    question: "Does SEO still matter now that everyone uses AI?",
    answer:
      "Yes, even though it is shrinking: across 10,000 US sites tracked by Similarweb, organic search still brought 18.3% of all visits as of August 2026 (down from 20.5% in September 2023), and AI referrals amounted to less than 3% of that organic traffic. Organic visits fell 13% in two years, but search remains far larger than AI, and well-ranked pages are also what AI engines draw on.",
    sources: [
      {
        label: "Search Engine Land – Kevin Indig, organic traffic is down, but not all because of AI (Similarweb data, 2026)",
        url: "https://searchengineland.com/organic-traffic-down-not-all-ai-499133",
      },
    ],
  },
  {
    question: "What is GEO, and why should I care about it now?",
    answer:
      "GEO (Generative Engine Optimization) means making a site quotable by AI engines like ChatGPT, Gemini or Perplexity, and that channel already drove an average of 770.7 million visits per month between June 2025 and May 2026, more than double the previous year (+117%). In practice, it comes down to clear answers, hard numbers, sources and structured data that models can extract easily.",
    sources: [
      {
        label: "Similarweb – AI Referral Traffic by Industry",
        url: "https://aisearch.similarweb.com/blog/ai-referral-traffic-by-industry/",
      },
    ],
  },
  {
    question: "Do I have to choose between SEO and GEO?",
    answer:
      "No: as of 2026, AI platforms account for only 0.32% of all website traffic, even though that share grew 16x since 2024. Meanwhile, organic search traffic to the 40,000 largest US sites fell only 2.5% in 2025, so the smart move is to strengthen SEO while preparing for GEO.",
    sources: [
      {
        label: "SE Ranking – AI traffic grew 16x from 2024 to 2026",
        url: "https://seranking.com/blog/ai-traffic-study/",
      },
      {
        label: "Graphite – Debunking the myth that SEO traffic has dramatically declined (Similarweb data)",
        url: "https://graphite.io/five-percent/debunking-the-myth-that-seo-traffic-has-dramatically-declined",
      },
    ],
  },
  {
    question: "Why optimize conversion instead of buying more traffic?",
    answer:
      "Because most visitors leave without buying: benchmarks put the average e-commerce conversion rate at roughly 2–3%, depending on the panel and on how it is measured. Going from 2% to 3% increases revenue by 50% with the same traffic, without spending an extra cent on ads.",
    sources: [
      {
        label: "eMarketer Industry KPIs – Conversion rate (Dynamic Yield benchmark data)",
        url: "https://www.emarketer.com/industry-kpis/conversion-rate",
      },
    ],
  },
  {
    question: "Does UI/UX have a measurable impact on sales?",
    answer:
      "Yes: the Baymard Institute estimates that the average large e-commerce site could increase its conversion rate by 35.26% through better checkout design alone. About 70% of shopping carts are abandoned (70.22% on average across 50 studies). Some of that is unavoidable, such as shoppers who are just browsing, but many causes, like a long or confusing checkout, can be fixed through design.",
    sources: [
      {
        label: "Baymard Institute – Cart abandonment rate: 50 statistics and why people abandon",
        url: "https://baymard.com/blog/cart-abandonment-rate-statistics",
      },
      {
        label: "Baymard Institute – Cart & Checkout Usability Research",
        url: "https://baymard.com/research/checkout-usability",
      },
    ],
  },
  {
    question: "Does a company really need custom internal tools?",
    answer:
      "Often, yes: in Atlassian's own 2025 survey of 12,000 knowledge workers and 200 executives, teams spent 25% of their time just searching for answers. An internal tool that centralizes information and automates repetitive tasks gives that time straight back to the team.",
    sources: [
      {
        label: "Atlassian – State of Teams 2025",
        url: "https://www.atlassian.com/blog/state-of-teams-2025",
      },
    ],
  },
  {
    question: "Is no-code serious enough to build business applications?",
    answer:
      "Yes: in a 2025 survey of 300 US tech leaders, conducted by Dynata for the low-code vendor App Builder, 95% of companies had used low-code or no-code tools for software development in the past year, and 78% reported saving up to 50% of development time. That makes it well suited to testing a product or equipping a business team quickly.",
    sources: [
      {
        label: "Infragistics press release – App Builder 2025 App Development Trends Report",
        url: "https://www.globenewswire.com/news-release/2025/04/03/3055200/0/en/84-of-Tech-Leaders-Say-AI-Won-t-Replace-Low-Code-and-No-Code-Tools.html",
      },
    ],
  },
];

export const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  url: `${SITE_URL}/faq`,
  dateModified: FAQ_UPDATED,
  mainEntity: faq.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: { "@type": "Answer", text: item.answer },
  })),
};
