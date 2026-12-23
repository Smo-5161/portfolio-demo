# Project rules

*Standing instructions set by Antoine Smolar for this project. The site is built with an AI coding assistant (Claude); these rules define what it must and must not do. Architecture, SEO/GEO requirements, content and final decisions are the author's.*

## 1. Purpose

This site is a portfolio and a live demonstration of web architecture, SEO, GEO and CRO tooling. It is not built to rank or to attract traffic: every technical choice must be correct, verifiable and explainable to a recruiter.

## 2. Code and rendering

- Next.js App Router, TypeScript in strict mode, Tailwind CSS v4.
- Pages are rendered on the server: the complete content must be present in the HTML of the first response, readable without JavaScript.
- Client-side JavaScript only for interaction: cookie banner, collapsible sections, the 3D city walk on its own page (/experience, three.js), the CV-to-skills scroll, the letter reader. Interactive components receive their content from the server, so their text is in the HTML of the first response.
- Content lives in data files (`data/`, `lib/`) and is reused for the HTML, the JSON-LD, the sitemap and `llms.txt`. No duplicated copies of the same fact.

## 3. Content visibility for crawlers and LLMs

- Text may be collapsed for readability (cards, accordions, hover, a reader that opens on click), but must stay in the HTML at all times and be reachable by visitors in one click or less: never removed, never hidden with no way to reveal it.
- Never show crawlers text that visitors cannot reach. Hidden text and cloaking are excluded, even for content that is "only for SEO": such content gets its own visible page instead (see `/faq`).
- Structured data only describes content that is visible on the page.

## 4. Semantic markup

- Landmarks: `header`, `nav`, `main`, `section` with `aria-labelledby`, `article`, `address`, `footer`.
- One `h1` per page and a strict `h2` → `h3` → `h4` hierarchy.
- JSON-LD: `WebSite` on every page, `ProfilePage` + `Person` on the home page, `BreadcrumbList` on inner pages, `ItemList` / `CreativeWork` for projects (`PresentationDigitalDocument` for slide decks), `FAQPage` on `/faq`, `TechArticle` on the Lab.
- Every page has its own title, meta description, canonical URL and Open Graph / Twitter tags.

## 5. Crawlability

- `robots.txt` groups AI crawlers by job (model training, AI search indexing, user-triggered fetch) and states a decision for each group; on this public portfolio all are allowed. Deprecated or undocumented tokens are labelled as such.
- `sitemap.xml` lists indexable pages with a real last-update date.
- `llms.txt` provides a Markdown summary of the site for LLMs.
- A portfolio page with no entry yet is `noindex` and left out of the sitemap until content is added.

## 6. Writing

- The site is in English only.
- GEO format for answers: natural phrasing, a direct answer with a figure in the first sentence, then context, then sources linked at the end.
- Every figure has a source. Numbers about projects are aligned with what can be verified on the live sites (e.g. page counts read from sitemaps).
- Never invent skills, tools, roles or results. When information is missing, ask the author.
- Team projects are presented as team work; limits and unfinished parts are stated openly.
- Explanations for non-technical readers accompany every technical section ("In plain words").

## 7. Design and accessibility

- White pages, deep navy ink (`#0f1b2d`) and one navy accent (`#1f3a5f`); navy sections for the home portfolio and the footer. Source Serif 4 for headings, Inter for text, both self-hosted with next/font. Square corners, thin rules. No orange, no neon on the interface itself (neon stays in the 3D city walk).
- Motion stays light: home page blocks rising into place once, on first scroll, and then staying, a carousel for selected work, expertise cards that appear once on scroll and then stay, with looping line drawings and native <details> holding each skill's sentence and cases, and the city walk's pointer distortion (WebGL) on the hero's fine grid and the footer's large name. Everything is static with reduced motion or without WebGL, and the content never depends on it.
- Illustrations that are not project screenshots are small line drawings in SVG, drawn for this site, that animate in CSS. No stock or AI-generated images.
- On phones, long lists (expertise, portfolio, CV) become swipe rows to keep the page short; on larger screens they are grids.
- Collapsed content uses native <details>/<summary> only (home expertise and CV): the text stays in the HTML. No tabs with hidden panels, no text revealed only on hover.
- Team projects are marked `contributor`, never `creator`, in the JSON-LD (scope "Team work" or `team: true`).
- Third-party logos are not used as decoration: brand guidelines (Google, Anthropic, OpenAI) require permission and forbid effects. Tool names, when needed, appear as plain text.
- Every text/background pair meets WCAG AA contrast (≥ 4.5:1).
- Keyboard and screen-reader support for every interactive element.

## 8. Tracking and privacy

- Google Tag Manager drives GA4 and Microsoft Clarity.
- Consent first: Google Consent Mode v2 (advanced) and Clarity Consent API v2, denied by default; a visible banner with equal "Accept" / "Refuse" choices.
- Server-side tracking may make measurement more complete, but never overrides a visitor's refusal.

## 9. Workflow

- Every change is deployed, then checked on the live site (rendered HTML, tags, sitemap, build status).
- After every deploy to production, a GitHub Actions workflow (`after-deploy.yml`) runs Lighthouse on the live home page (mobile and desktop) and sends the pages whose sitemap date changed to IndexNow (Bing and partners); both results go to the `lab-results` branch, which the Lab displays.
- Changes are explained to the author in plain language, including what was not done and why.
- When a request conflicts with search-engine guidelines or with the facts, the assistant flags it and proposes compliant options; the author decides.
