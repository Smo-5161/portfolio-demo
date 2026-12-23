// Architecture & SEO/GEO/CRO Lab: how this site is built, section by section (content lives in data/lab.ts and lib/).
import LatestLighthouse from "@/components/LatestLighthouse";
import LatestIndexNow from "@/components/LatestIndexNow";
import LabSection from "@/components/LabSection";
import LabToggleAll from "@/components/LabToggleAll";
import { pageMetadata } from "@/lib/seo";
import { REPO_URL, formatDate, pageUpdated, repoFile } from "@/lib/site";
import { publishedRoutes } from "@/lib/portfolio-data";
import { aiBotCategories, aiBots } from "@/lib/ai-bots";
import { faq, faqJsonLd } from "@/lib/faq";
import {
  JsonLd,
  breadcrumbJsonLd,
  labArticleJsonLd,
  profilePageJsonLd,
  projectListJsonLd,
  websiteJsonLd,
} from "@/lib/jsonld";
import { trackingEvents, screenshots, type Status, type EventType } from "@/data/lab";
import { GTM_ID, CLARITY_ID, GA4_ID } from "@/lib/tracking";
import sites from "@/data/sites.json";
import type { Project } from "@/lib/types";

export const metadata = pageMetadata("/architecture-lab");

// FAQ entry used to illustrate the answer anatomy.
const sample = faq.find((q) => q.question.startsWith("Does SEO")) ?? faq[0];

const toc = [
  { id: "architecture", label: "Architecture" },
  { id: "stack", label: "Code & stack" },
  { id: "markup", label: "Markup & JSON-LD" },
  { id: "robots", label: "AI crawlers" },
  { id: "faq-structure", label: "FAQ for GEO" },
  { id: "tracking", label: "Analytics" },
  { id: "server-side", label: "Server-side" },
  { id: "dashboards", label: "Dashboards" },
  { id: "ab-test", label: "A/B test" },
  { id: "variant-demo", label: "Variant demo" },
];

const pageDetails: Record<string, { rendering: string; content: string }> = {
  "/": { rendering: "Static (SSG)", content: "Hero, selected work, expertise and CV in native <details>, portfolio; the footer quotes a recommendation" },
  "/websites": { rendering: "Static (SSG)", content: "Projects from data/sites.json" },
  "/saas": { rendering: "Static (SSG)", content: "Projects from data/saas.json" },
  "/internal-tools": { rendering: "Static (SSG)", content: "Projects from data/tools.json" },
  "/workshops": { rendering: "Static (SSG)", content: "Talks from data/workshops.json" },
  "/research": { rendering: "Static (SSG)", content: "Projects from data/research.json" },
  "/hackathons": { rendering: "Static (SSG)", content: "Hackathons from data/hackathons.json" },
  "/traditional-marketing": { rendering: "Static (SSG)", content: "Campaigns from data/traditional-marketing.json" },
  "/architecture-lab": { rendering: "Static (SSG)", content: "This report" },
  "/faq": { rendering: "Static (SSG)", content: "Sourced FAQ, built for GEO" },
  "/resume": { rendering: "Static (SSG)", content: "CV as a web page, from lib/documents.ts" },
  "/recommendation-letters": { rendering: "Static (SSG)", content: "Full text of the letters, from lib/documents.ts" },
};

const machineFiles = [
  { path: "/robots.txt", role: "Crawl rules, AI crawlers allowed, sitemap link" },
  { path: "/sitemap.xml", role: "Every page with its last update" },
  { path: "/llms.txt", role: "Markdown summary for LLMs (emerging convention, use by AI engines unproven)" },
  { path: "/llms-full.txt", role: "The whole site in one Markdown file, built from the same data as the pages; linked from the home page and its <head>. The text is not repeated inside the home page: that doubled its weight, and some AI readers stop before the end of long pages" },
];

const stack = [
  { name: "Next.js (App Router)", why: "Server rendering: the full HTML is in the first response." },
  { name: "React Server Components", why: "Content ships as HTML; interactive parts get their text from the server." },
  { name: "TypeScript (strict)", why: "Typed content: a broken entry fails the build, not the page." },
  { name: "Tailwind CSS v4", why: "Design tokens in one file." },
  { name: "JSON & TS data files", why: "Content apart from layout, reused for HTML, JSON-LD, sitemap and llms.txt." },
  { name: "three.js", why: "The 3D city walk (/experience), loaded on that page only, skipped without hardware graphics; its text is plain HTML." },
  { name: "Vercel", why: "CDN, HTTPS, a deploy on every push." },
];

const landmarks = [
  { tag: "<header> + <nav>", use: "Site name and links to the profile, the portfolio and the contact details" },
  { tag: "<main>", use: "One per page, holds the page content" },
  { tag: "<section aria-labelledby>", use: "Each section is named by its own heading" },
  { tag: "<article>", use: "Self-contained units: skill, project, FAQ entry" },
  { tag: "<address>", use: "Contact details, in the contact block on every page" },
  { tag: "<footer>", use: "Utility links: Lab, FAQ, source code, cookie settings" },
];

const jsonLdBlocks = [
  { type: "WebSite", where: "Every page", why: "Names the site and its author.", data: websiteJsonLd },
  {
    type: "ProfilePage + Person",
    where: "Home page",
    why: "Who the site is about: contacts, education, skills.",
    data: profilePageJsonLd,
  },
  { type: "FAQPage", where: "FAQ page (/faq)", why: `The ${faq.length} visible questions and answers.`, data: faqJsonLd },
  {
    type: "ItemList + CreativeWork",
    where: "Project pages",
    why: "Each project, credited to me.",
    data: projectListJsonLd("Websites", sites as Project[]),
  },
  {
    type: "TechArticle",
    where: "This Lab page",
    why: "This report, with author and dates.",
    data: labArticleJsonLd,
  },
  {
    type: "BreadcrumbList",
    where: "Every inner page",
    why: "The page's place in the site.",
    data: breadcrumbJsonLd("/websites", "Websites"),
  },
];

/** Distinct schema.org types named above ("ProfilePage + Person" counts as two). */
const jsonLdTypes = [...new Set(jsonLdBlocks.flatMap((b) => b.type.split(" + ")))];

const faqRules = [
  { title: "Natural phrasing", text: "As someone would ask ChatGPT, not keywords." },
  { title: "Answer first", text: "The first sentence answers, with a figure." },
  { title: "Sourced", text: "Every figure links to its source." },
  { title: "Visible", text: "Its own page: hidden text breaks Google’s spam policies." },
];

const tones = ["bg-brand-100", "bg-accent-100", "bg-accent-50", "bg-brand-50"];

function StatusChip({ status }: { status: Status }) {
  if (status === "live") return <span className="chip bg-brand-50! border-transparent!">● Live</span>;
  if (status === "datalayer") return <span className="chip bg-brand-50! border-transparent!">◐ In dataLayer</span>;
  return <span className="chip bg-accent-50! border-transparent!">○ Planned</span>;
}

function TypeChip({ type }: { type: EventType }) {
  if (type === "conversion") return <span className="chip bg-accent-100! border-transparent!">★ Conversion</span>;
  if (type === "key_event") return <span className="chip bg-brand-100! border-transparent!">◆ Key event</span>;
  return <>—</>;
}

function Section({
  id,
  eyebrow,
  title,
  intro,
  plain,
  cta,
  code,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro?: React.ReactNode;
  /** Plain-language explanation for non-technical readers (recruiters, clients). */
  plain?: string;
  /** Repository paths shown as "See the code" links. */
  code?: string[];
  cta?: { label: string; href: string };
  children: React.ReactNode;
}) {
  // Collapsible card: title + plain words always visible; details expand on click,
  // but are rendered here on the server and always present in the HTML.
  return (
    <LabSection
      id={id}
      eyebrow={eyebrow}
      title={title}
      plain={plain}
      cta={cta}
      code={code?.map((path) => ({ label: path, href: repoFile(path) }))}
    >
      {intro && <div className="text-ink-700 leading-relaxed max-w-3xl mb-6">{intro}</div>}
      {children}
    </LabSection>
  );
}

function FlowNode({ title, detail, tone }: { title: string; detail?: string; tone: string }) {
  return (
    <li className={`px-4 py-3 ${tone}`}>
      <span className="block font-bold">{title}</span>
      {detail && <span className="block text-xs text-ink-700 mt-0.5">{detail}</span>}
    </li>
  );
}

function Arrow() {
  return (
    <li aria-hidden="true" className="grid place-items-center text-ink-300 text-xl rotate-90 md:rotate-0">
      →
    </li>
  );
}

export default function ArchitectureLabPage() {
  const stats = [
    { value: publishedRoutes.length, label: "pages" },
    { value: jsonLdTypes.length, label: "JSON-LD types" },
    { value: aiBots.length, label: "AI crawlers allowed" },
    { value: faq.length, label: "sourced FAQ answers" },
    { value: trackingEvents.length, label: "tracked events" },
  ];

  return (
    <main>
      <JsonLd data={breadcrumbJsonLd("/architecture-lab", "Architecture & SEO/GEO/CRO Lab")} />
      <JsonLd data={labArticleJsonLd} />
      <div className="page-band">
        <div className="max-w-6xl mx-auto px-6 py-14">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-500 mb-4">
            <a href="/" className="link">Home</a> <span aria-hidden="true">›</span> Lab
          </nav>
          <p className="eyebrow mb-2">Proof of work</p>
          <h1 className="text-4xl sm:text-6xl mb-4">Architecture &amp; SEO/GEO/CRO Lab</h1>
          <p className="text-lg text-ink-700 max-w-3xl mb-8">
            How this site is built to be found by Google, quoted by AI engines and measured. Numbers
            are read from the site&apos;s configuration.
          </p>
          <p className="text-sm text-ink-500 -mt-6 mb-8">
            By Antoine Smolar · Last updated <time dateTime={pageUpdated("/architecture-lab")}>{formatDate(pageUpdated("/architecture-lab"))}</time>{" "}
            · Dates are written “as of”.
          </p>
          <div className="theme-light bg-panel mb-8 max-w-3xl border border-stroke p-5">
            <p className="text-ink-900 mb-4 border-l-2 border-brand-700 pl-4">
              <strong className="font-bold">I am not a developer or an engineer.</strong> I bridge
              business and tech: I build working prototypes fast, and I can run and follow tech
              projects with a business view. I would not ship a production app for the public in two
              weeks with Claude.
            </p>
            <p className="text-sm text-ink-700 mb-3">
              <strong className="font-bold text-ink-900">Built with AI, directed by me.</strong> Claude
              wrote the code. I set the architecture, markup, robots.txt and AI crawler policy,
              structured data, llms.txt, the FAQ, the stack and the tracking plan, in a written brief
              and project rules. One folder per role, content in data files, a comment atop every file.
            </p>
            <p className="text-sm text-ink-700 mb-3">
              <strong className="font-bold text-ink-900">Small on purpose.</strong> Declared in Search
              Console and Bing Webmaster Tools; Google indexed the home page the next day. Visitors come
              from my CV and LinkedIn, so no custom domain yet (one variable switches every URL) and no
              live server-side tracking (no useful data at this traffic). Both are designed, not deployed.
            </p>
            <p className="text-sm text-ink-700 mb-4">
              Each card has an <span className="bg-brand-50 px-1.5 py-0.5">In plain words</span> summary;
              click it for the technical details.
            </p>
            <div className="flex flex-wrap gap-2">
              <a href={REPO_URL} target="_blank" rel="noopener" className="btn btn-primary">
                View the source code on GitHub ↗
              </a>
              <a href={repoFile("docs/PRD.md")} target="_blank" rel="noopener" className="btn btn-secondary">
                Initial brief (PRD) ↗
              </a>
              <a href={repoFile("PROJECT_RULES.md")} target="_blank" rel="noopener" className="btn btn-secondary">
                Project rules for the AI ↗
              </a>
            </div>
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {stats.map((s) => (
              <li key={s.label} className="theme-light bg-panel p-4">
                <span className="block text-3xl font-bold text-brand-700">{s.value}</span>
                <span className="block text-sm text-ink-700">{s.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <nav aria-label="Report sections" className="sticky top-16 z-40 bg-surface border-b border-stroke">
        <ul className="max-w-6xl mx-auto px-6 py-2 flex gap-1 overflow-x-auto text-sm whitespace-nowrap">
          {toc.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="block px-3 py-1.5 text-ink-700 hover:bg-brand-100">
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-14 space-y-6">
        <div className="flex justify-end">
          <LabToggleAll />
        </div>
        {/* 1. Architecture */}
        <Section
          id="architecture"
          code={["lib/site.ts", "app/sitemap.ts", "app/llms.txt/route.ts", "lib/site-markdown.ts", "next.config.ts"]}
          plain="Every page is one click from the home page, so neither visitors nor search engines get lost. Robots also get a site map, house rules and a summary."
          eyebrow="01"
          title="Site architecture"
          intro="Flat structure, an anchor per section, content in data files reused everywhere."
        >
          <div className="lab-block">
            <p className="font-mono text-sm mb-4">
              <span className="chip chip-tonal">{publishedRoutes[0].path}</span> Home
            </p>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 border-l-2 border-ink-100 pl-4 ml-4">
              {publishedRoutes.slice(1).map((r, i) => (
                <li key={r.path} className={`p-4 ${tones[i % tones.length]}`}>
                  <a href={r.path} className="font-mono text-sm link">
                    {r.path}
                  </a>
                  <span className="block font-bold mt-1">{r.label}</span>
                  <span className="block text-xs text-ink-700 mt-1">{pageDetails[r.path]?.content}</span>
                  <span className="block text-xs text-ink-500 mt-2">{pageDetails[r.path]?.rendering}</span>
                </li>
              ))}
            </ul>
            <h3 className="text-base mt-8 mb-3">Files for crawlers and LLMs</h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {machineFiles.map((f) => (
                <li key={f.path} className="flex gap-3 items-baseline text-sm">
                  <a href={f.path} className="font-mono link shrink-0">
                    {f.path}
                  </a>
                  <span className="text-ink-700">{f.role}</span>
                </li>
              ))}
            </ul>
            <p className="text-sm text-ink-700 mt-6">
              Old French URLs (<code>/sites-web</code>, <code>/outils-internes</code>) redirect (301) to the English ones.
            </p>
          </div>
        </Section>

        {/* 2. Stack */}
        <Section
          id="stack"
          code={["package.json", "app/layout.tsx", "app/globals.css"]}
          plain="The server sends the finished page, so Google and AI assistants read every word without running scripts."
          eyebrow="02"
          title="Code & stack"
        >
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stack.map((s, i) => (
              <li key={s.name} className="lab-block">
                <span
                  aria-hidden="true"
                  className={`inline-block w-3 h-3 mb-3 ring-1 ring-ink-100 ${tones[i % tones.length]}`}
                />
                <h3 className="text-base mb-1">{s.name}</h3>
                <p className="text-sm text-ink-700">{s.why}</p>
              </li>
            ))}
          </ul>
          <ol className="mt-6 grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
            <FlowNode title="Request" detail="Googlebot, GPTBot, a visitor…" tone="bg-brand-100" />
            <Arrow />
            <FlowNode title="Vercel edge" detail="Pre-rendered HTML served from cache" tone="bg-accent-100" />
            <Arrow />
            <FlowNode title="Complete HTML" detail="Text, headings, links and JSON-LD in the first byte" tone="bg-brand-50" />
          </ol>
        </Section>

        {/* 3. Markup */}
        <Section
          id="markup"
          code={["lib/jsonld.tsx", "lib/seo.ts"]}
          plain="Tags label each part of a page; JSON-LD is an ID card machines read directly."
          eyebrow="03"
          title="Semantic markup & structured data"
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="lab-block">
              <h3 className="text-base mb-4">HTML landmarks</h3>
              <ul className="space-y-2 text-sm">
                {landmarks.map((l) => (
                  <li key={l.tag} className="flex gap-3">
                    <code className="shrink-0 bg-surface px-2 py-0.5">{l.tag}</code>
                    <span className="text-ink-700">{l.use}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lab-block">
              <h3 className="text-base mb-4">Heading hierarchy</h3>
              <ul className="space-y-2 text-sm font-mono">
                <li className="bg-brand-100 px-3 py-2">H1 · one per page (page subject)</li>
                <li className="bg-accent-100 px-3 py-2 ml-6">H2 · each section (CV, Skills, Portfolio…)</li>
                <li className="bg-accent-50 px-3 py-2 ml-12">H3 · each card (a skill, a project, a question)</li>
                <li className="bg-brand-50 px-3 py-2 ml-18">H4 · details inside a project</li>
              </ul>
            </div>
          </div>

          <h3 className="text-lg mt-10 mb-4">JSON-LD on this site</h3>
          <ul className="space-y-4">
            {jsonLdBlocks.map((b, i) => (
              <li key={b.type} className="lab-item">
                <div className={`flex flex-wrap items-baseline justify-between gap-2 px-6 py-4 ${tones[i % tones.length]}`}>
                  <span className="font-bold">{b.type}</span>
                  <span className="text-sm text-ink-700">{b.where}</span>
                </div>
                <p className="px-6 pt-4 text-sm text-ink-700">{b.why}</p>
                <pre className="m-6 mt-3 max-h-64 overflow-auto border border-stroke bg-surface p-4 text-xs font-mono">
                  {JSON.stringify(b.data, null, 2)}
                </pre>
              </li>
            ))}
          </ul>
        </Section>

        {/* 4. robots.txt */}
        <Section
          id="robots"
          code={["lib/ai-bots.ts", "app/robots.txt/route.ts", "scripts/indexnow.mjs"]}
          plain="robots.txt tells robots what they may read. AI companies send robots to train models, to index pages for AI search, or to open a page when asked. All are allowed: I want this portfolio found and quoted."
          eyebrow="04"
          title="robots.txt & AI crawlers"
          intro={
            <>
              One group per job, each allowable on its own (a site protecting its content would usually
              block training only), plus GoogleOther and undocumented tokens; deprecated ones removed. Live
              file:{" "}
              <a href="/robots.txt" className="link">
                /robots.txt
              </a>
              .
            </>
          }
        >
          <ul className="grid gap-4 md:grid-cols-2">
            {aiBotCategories.map((c, i) => (
              <li key={c.id} className="lab-item">
                <div className={`px-5 py-3 ${tones[i % tones.length]}`}>
                  <span className="font-bold">{c.label}</span>
                  <span className="block text-sm text-ink-700">{c.what}</span>
                </div>
                <ul className="flex flex-wrap gap-2 px-5 pt-4">
                  {c.bots.map((b) => (
                    <li key={b.name} className="chip font-mono" title={b.vendor}>
                      {b.name}
                    </li>
                  ))}
                </ul>
                <p className="px-5 py-4 text-sm text-ink-700">
                  <span className="font-bold text-ink-900">Decision: </span>
                  {c.decision}
                </p>
              </li>
            ))}
          </ul>
          <pre className="mt-6 overflow-auto border border-stroke bg-surface p-4 text-xs font-mono">
            {`${aiBotCategories
              .map((c) => `# ${c.label}\nUser-Agent: ${c.bots.map((b) => b.name).join("\nUser-Agent: ")}\nAllow: /`)
              .join("\n\n")}

User-Agent: *
Allow: /

Sitemap: /sitemap.xml`}
          </pre>
          <LatestIndexNow />
        </Section>

        {/* 5. FAQ */}
        <Section
          id="faq-structure"
          code={["lib/faq.ts", "app/faq/page.tsx"]}
          plain="Short, sourced answers AI can quote: answer first, then context, then source. On its own visible page, never hidden."
          eyebrow="05"
          title="FAQ for GEO"
          intro={<>On <a href="/faq" className="link">/faq</a>, linked from the footer, with three questions about me first. Google limits FAQ rich results to government and health sites since 2023, so the markup targets LLMs. Observed data only, with an update date.</>}
        >
          <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
            <div className="lab-block">
              <h3 className="text-base mb-4">Answer structure</h3>
              <ol className="space-y-3">
                <li className="bg-brand-100 p-4">
                  <span className="block text-xs text-ink-500 mb-1">① Question, phrased naturally</span>
                  <span className="font-bold">{sample.question}</span>
                </li>
                <li className="bg-accent-100 p-4">
                  <span className="block text-xs text-ink-500 mb-1">② Direct answer + figure in the first sentence</span>
                  {sample.answer.split(". ")[0]}.
                </li>
                <li className="bg-accent-50 p-4">
                  <span className="block text-xs text-ink-500 mb-1">③ Context in one or two sentences</span>
                  {sample.answer.split(". ").slice(1).join(". ")}
                </li>
                <li className="bg-brand-50 p-4">
                  <span className="block text-xs text-ink-500 mb-1">④ Source at the end</span>
                  {sample.sources[0].label}
                </li>
              </ol>
            </div>
            <ul className="space-y-3">
              {faqRules.map((r) => (
                <li key={r.title} className="lab-block">
                  <h3 className="text-base mb-1">{r.title}</h3>
                  <p className="text-sm text-ink-700">{r.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </Section>

        {/* 6. Tracking */}
        <Section
          id="tracking"
          code={["components/Analytics.tsx", "components/ConsentBanner.tsx", "data/lab.ts"]}
          plain="GA4 counts what happens, Clarity shows how (heatmaps, replays), Tag Manager switches them on. Nothing runs before consent. I set it up myself; using real traffic to make decisions is my next step."
          eyebrow="06"
          title="Analytics & tracking"
          intro="Live since 13 November 2026. The site pushes events to the dataLayer; GTM sends them to GA4, each checked in real time. Before consent (Consent Mode v2, Clarity Consent API v2), GA4 gets only cookieless pings and Clarity does not load."
        >
          <ol className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
            <FlowNode title="Browser + consent banner" detail="Consent Mode v2: denied by default" tone="bg-brand-100" />
            <Arrow />
            <FlowNode title="Google Tag Manager" detail={`Web container ${GTM_ID}`} tone="bg-accent-100" />
            <Arrow />
            <li className="grid gap-3">
              <span className="px-4 py-3 bg-accent-50">
                <span className="block font-bold">Google Analytics 4</span>
                <span className="block text-xs text-ink-700 mt-0.5">Property {GA4_ID} · {trackingEvents.filter((e) => e.type === "conversion").length} conversion, {trackingEvents.filter((e) => e.type === "key_event").length} key events</span>
              </span>
              <span className="px-4 py-3 bg-brand-50">
                <span className="block font-bold">Microsoft Clarity</span>
                <span className="block text-xs text-ink-700 mt-0.5">Project {CLARITY_ID} · loads only after consent</span>
              </span>
            </li>
          </ol>

          <h3 className="text-lg mt-10 mb-2">Tracking plan</h3>
          <p className="text-sm text-ink-700 mb-4 max-w-3xl">
            One conversion, being contacted, and the key events that lead there. GA4 no longer separates
            conversions from key events, so the hierarchy lives in this plan: only{" "}
            <code>generate_lead</code> would go to Google Ads as a conversion.
          </p>
          <div className="mb-4 max-w-3xl bg-accent-50 p-4 text-sm text-ink-700">
            <p className="font-bold text-ink-900">What testing caught</p>
            <p className="mt-1">
              After Accept, hits still read &ldquo;consent denied&rdquo;: the banner pushed the update as a
              plain array, which gtag.js ignores (it only reads <code>arguments</code> objects), and saved
              choices were not re-applied to returning visitors. Fixed and re-tested.
            </p>
          </div>
          <div className="lab-table">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-ink-500">
                <tr>
                  <th className="p-3 font-bold">Event</th>
                  <th className="p-3 font-bold">Trigger</th>
                  <th className="p-3 font-bold">Parameters</th>
                  <th className="p-3 font-bold">Type</th>
                  <th className="p-3 font-bold">Sent to</th>
                  <th className="p-3 font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {trackingEvents.map((e) => (
                  <tr key={e.name} className="border-t border-stroke align-top">
                    <td className="p-3 font-mono">{e.name}</td>
                    <td className="p-3 text-ink-700">{e.trigger}</td>
                    <td className="p-3 font-mono text-xs text-ink-700">{e.params.join(", ")}</td>
                    <td className="p-3">
                      <TypeChip type={e.type} />
                    </td>
                    <td className="p-3 text-ink-700">{e.tool}</td>
                    <td className="p-3">
                      <StatusChip status={e.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* 7. Server-side */}
        <Section
          id="server-side"
          plain="Ad blockers hide part of browser tracking. Server-side tracking routes data through my own server: more complete and lighter, and refusals still hold. Not deployed on purpose: at this traffic it costs more than it tells."
          eyebrow="07"
          title="Server-side tracking with Stape"
          intro={
            <>
              <p className="mb-3">
                <StatusChip status="planned" />
              </p>
              Ad blockers and browser privacy features (Safari ITP) block tracking scripts or cut their
              cookies short. Tags move to a server container on a first-party subdomain (needs a custom domain).
            </>
          }
        >
          <ol className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
            <FlowNode title="Browser" detail="One lightweight request" tone="bg-brand-100" />
            <Arrow />
            <FlowNode title="sgtm.mydomain.com" detail="First-party subdomain" tone="bg-accent-100" />
            <Arrow />
            <FlowNode title="Server GTM on Stape" detail="Cleans, enriches, filters" tone="bg-accent-50" />
            <Arrow />
            <FlowNode title="GA4 · Google Ads · Meta CAPI" detail="Server-to-server" tone="bg-brand-50" />
          </ol>

          <div className="grid gap-4 mt-8 md:grid-cols-2">
            <div className="lab-block">
              <h3 className="text-base mb-2">Custom Loader</h3>
              <p className="text-sm text-ink-700">
                GTM and GA4 served from my domain under a modified path, so ad blockers no longer recognise them.
              </p>
            </div>
            <div className="lab-block">
              <h3 className="text-base mb-2">First-party cookies</h3>
              <p className="text-sm text-ink-700">
                Set by my server; Cookie Keeper restores them where browsers shorten their life.
              </p>
            </div>
            <div className="lab-block">
              <h3 className="text-base mb-2">Page speed</h3>
              <p className="text-sm text-ink-700">
                Vendors get data server-to-server, not through their own scripts.
              </p>
            </div>
            <div className="lab-block">
              <h3 className="text-base mb-2">Data control</h3>
              <p className="text-sm text-ink-700">
                Personal data stripped and bots filtered before anything leaves.
              </p>
            </div>
          </div>

          <div className="lab-block mt-8">
            <h3 className="text-base mb-2">Visitors who refuse cookies</h3>
            <p className="text-sm text-ink-700 leading-relaxed">
              Never overridden. With Consent Mode v2 (advanced), a refusal leaves only anonymous pings
              (no identifiers, no cookies) that GA4 and Google Ads use to model conversions; the data stays aggregated. Clarity waits for Accept, since French guidance treats session
              recording as needing consent: GTM consent check on <code>analytics_storage</code>, firing on
              page load or on <code>consent_update</code>. Checked with cookies cleared.
            </p>
          </div>
        </Section>

        {/* 8. Dashboards */}
        <Section
          id="dashboards"
          code={["data/lab.ts"]}
          plain="Screenshots taken on this site. They prove the setup works; with this little traffic they illustrate the tools, not trends."
          eyebrow="08"
          title="Dashboards, heatmaps & reports"
        >
          <ul className="grid gap-4 sm:grid-cols-2">
            {screenshots.map((s, i) => (
              <li key={s.id} className="lab-item">
                <figure>
                  {s.image ? (
                    <a href={s.image} target="_blank" rel="noopener" className="block bg-panel">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={s.image}
                        alt={s.alt ?? `${s.title}: ${s.description}`}
                        width={s.width}
                        height={s.height}
                        loading="lazy"
                        className="h-auto w-full"
                      />
                    </a>
                  ) : (
                    <div
                      className={`grid place-items-center aspect-video border-b border-dashed border-ink-300 ${tones[i % tones.length]}`}
                    >
                      <span className="text-sm text-ink-500">Screenshot coming soon</span>
                    </div>
                  )}
                  <figcaption className="p-4">
                    <h3 className="text-base">{s.title}</h3>
                    <p className="text-sm text-ink-700">{s.description}</p>
                    {s.note && <p className="mt-2 text-sm text-ink-700">{s.note}</p>}
                    {s.id === "pagespeed" && <LatestLighthouse />}
                    {s.date && (
                      <p className="mt-2 text-xs text-ink-500">
                        Captured on <time dateTime={s.date}>{new Date(s.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time>
                      </p>
                    )}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </Section>

        {/* 9. A/B test */}
        <Section
          id="ab-test"
          eyebrow="09"
          title="A/B test: wording of a button"
          code={["lib/ab-test.ts", "app/page.tsx", "components/TrackingEvents.tsx", "components/ConsentBanner.tsx"]}
          plain="Half the visitors see “Get in touch”, half “Work with me”, and I count who gets in touch. Far too little traffic for a result: the setup is the point."
          intro={
            <>
              <p className="mb-3">
                <StatusChip status="live" />{" "}
                <span className="chip bg-accent-50! border-transparent!">Demonstration: no usable data</span>
              </p>
              Live, but this traffic can never tell the variants apart from chance.
            </>
          }
        >
          <div className="mb-8 grid gap-2 md:grid-cols-[12rem_1fr] md:gap-6">
            <h3 className="text-lg">Hypothesis</h3>
            <p className="text-lg leading-relaxed">
              “Work with me” names what a recruiter wants to do, so it should bring more leads than the
              generic “Get in touch”.
            </p>
          </div>

          <div className="lab-table mb-8">
            <table className="w-full text-sm">
              <caption className="sr-only">Design of the A/B test</caption>
              <tbody>
                {[
                  ["Variant A (control)", "“Get in touch”, the hero’s second call to action."],
                  ["Variant B", "“Work with me”, same button."],
                  ["Split", "50/50 at random; stored only after cookie consent."],
                  ["Primary metric", "generate_lead: a click on my phone, email or LinkedIn."],
                  ["Secondary metric", "cta_click on the tested button."],
                  ["Result", "Leads ÷ visitors, per variant."],
                ].map(([k, v]) => (
                  <tr key={k} className="border-t border-stroke first:border-t-0 align-top">
                    <th scope="row" className="p-3 text-left font-bold w-48">{k}</th>
                    <td className="p-3 text-ink-700">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ol className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
            <FlowNode title="Inline script" detail="Draws A or B before the first paint" tone="bg-brand-100" />
            <Arrow />
            <FlowNode title="Second inline script" detail="Sets the button's wording" tone="bg-accent-100" />
            <Arrow />
            <FlowNode title="dataLayer → GTM" detail="Variant, impression and clicks" tone="bg-accent-50" />
            <Arrow />
            <FlowNode title="GA4 · Clarity" detail="Leads and heatmaps per variant" tone="bg-brand-50" />
          </ol>

          <div className="grid gap-4 mt-8 md:grid-cols-3">
            <div className="lab-block">
              <h3 className="text-base mb-2">Inline script</h3>
              <p className="text-sm text-ink-700">
                Picks the variant before the first paint and sets the wording: no flicker, no testing tool.
              </p>
            </div>
            <div className="lab-block">
              <h3 className="text-base mb-2">SEO impact</h3>
              <p className="text-sm text-ink-700">
                One URL, one canonical; the server HTML holds variant A.
              </p>
            </div>
            <div className="lab-block">
              <h3 className="text-base mb-2">Consent</h3>
              <p className="text-sm text-ink-700">
                Saved only after “Accept”. Visitors who refuse get a new draw each visit, which weakens their data.
              </p>
            </div>
          </div>

          <div className="lab-block mt-8">
            <h3 className="text-base mb-2">Tags, events and analysis</h3>
            <ul className="plain-list text-sm text-ink-700 leading-relaxed">
              <li>
                GA4: <code>experience_impression</code> with <code>exp_variant_string</code> (custom
                dimension), then a two-proportion z-test on <code>generate_lead</code> per variant.
              </li>
              <li>
                <code>cta_click</code> with <code>ab_variant</code>: sent to GA4 by GTM since 4 December
                2026, real-time check still to do.
              </li>
              <li>
                Clarity: tag <code>cta_variant</code> and events <code>cta_variant_A/B</code>,{" "}
                <code>cta_click_A/B</code> to filter recordings and heatmaps.
              </li>
              <li>Forced visits are flagged <code>_forced</code> and excluded.</li>
              <li>
                <strong>Why it can&apos;t conclude:</strong> detecting 2% → 3% (95% confidence, 80%
                power) needs about 3,800 visitors per variant.
              </li>
            </ul>
          </div>

          <p className="text-sm text-ink-700 mt-6">
            See both variants:{" "}
            <a href="/?cta=A" className="link">variant A</a> ·{" "}
            <a href="/?cta=B" className="link">variant B</a> (forced, not counted).
          </p>
        </Section>

        {/* 10. Variant selector demo */}
        <Section
          id="variant-demo"
          eyebrow="10"
          title="Demo: variant selector and faceted URLs"
          cta={{ label: "Open the demo", href: "/lab/variant-selector" }}
          code={["components/VariantSelector.tsx", "app/lab/variant-selector/page.tsx", "data/demo-product.ts"]}
          plain="On shops, each colour or size can create a new URL, and near-duplicates confuse Google. The demo keeps the selector smooth, tells Google which version counts and tracks each choice."
          intro="The selection lives in the URL; a live inspector shows the canonical and robots tags for each state."
        >
          <div className="lab-table mb-8">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-ink-500">
                <tr>
                  <th className="p-3 font-bold">Parameter</th>
                  <th className="p-3 font-bold">Indexable?</th>
                  <th className="p-3 font-bold">Canonical</th>
                  <th className="p-3 font-bold">Why</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["color", "Yes", "?color=sand (itself)", "Own images, real searches."],
                  ["size", "No", "?color=sand", "Same content for a searcher."],
                  ["sort, combined filters", "No", "?color=sand", "Avoids near-duplicate URLs."],
                ].map(([param, idx, canon, why]) => (
                  <tr key={param} className="border-t border-stroke align-top">
                    <td className="p-3 font-mono">{param}</td>
                    <td className="p-3">{idx}</td>
                    <td className="p-3 font-mono text-xs">{canon}</td>
                    <td className="p-3 text-ink-700">{why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="lab-block">
              <h3 className="text-base mb-2">Structured data</h3>
              <p className="text-sm text-ink-700">
                <code>ProductGroup</code>, <code>hasVariant</code>, <code>variesBy</code>.
              </p>
            </div>
            <div className="lab-block">
              <h3 className="text-base mb-2">Conversion tracking</h3>
              <p className="text-sm text-ink-700">
                <code>view_item</code> and <code>select_variant</code> pushed to the dataLayer, shown live.
              </p>
            </div>
            <div className="lab-block">
              <h3 className="text-base mb-2">Indexing</h3>
              <p className="text-sm text-ink-700">
                Fictional product: noindex, outside the sitemap and llms.txt, JSON-LD shown as code, not injected.
              </p>
            </div>
          </div>
        </Section>
      </div>
    </main>
  );
}
