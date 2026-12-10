// Portfolio project shape. Every field except id/name is optional.
export type ColorToken = { name: string; hex: string; role: string };

export type DesignSystem = {
  summary: string;
  palette: ColorToken[];
  fontFamily?: string;
};

export type WorkBlock = { title: string; text: string; points?: string[] };

export type SeoScore = { label: string; before?: string; after?: string; image?: string };

export type Project = {
  id: string;
  name: string;
  url?: string;
  /** Label of the main button (defaults to "Visit <host>"). */
  urlLabel?: string;
  /** Extra secondary buttons. */
  links?: { label: string; url: string }[];
  /** Main image shown beside the project (a screenshot); falls back to the first gallery image or slide. */
  cover?: { src: string; alt: string };
  description?: string;
  context?: string[];
  scope?: string[];
  stack?: string[];
  duration?: string;
  /** When the project ran: "2026", "2026-06" or "2026-04-02"; ongoing = still in progress. */
  period?: { start: string; end?: string; ongoing?: boolean };
  work?: WorkBlock[];
  design?: DesignSystem;
  seoScores?: SeoScore[];
  /** Not public yet: instead of a screenshot, a black metal panel where the pointer brings out
   *  `mark` in glass (components/MetalTeaser.tsx). */
  teaser?: { mark: string };
  /** Short, discreet note shown at the end of the details (e.g. why no screenshots). */
  note?: string;
  /** Image gallery; an item without src is shown as a placeholder slot. */
  gallery?: { title: string; items: { src?: string; alt: string; caption?: string; width?: number; height?: number }[] };
  /** Presentation deck shown in a slide viewer (images) with a downloadable PDF. */
  slides?: {
    title: string;
    images: string[];
    pdf?: string;
    /** Text of each slide, in order, rendered as HTML so crawlers and LLMs can read the deck. */
    transcript?: SlideText[];
  };
};

/** Text version of one slide: a title plus paragraphs (or an ordered list) and an optional table. */
export type SlideText = {
  title: string;
  text: string[];
  list?: "ol";
  table?: { head: string[]; rows: string[][] };
};
