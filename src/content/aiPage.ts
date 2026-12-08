import { FileText, Layers, LibraryBig, MessageSquareText, Radar, Scale, type LucideIcon } from "lucide-react";
import workshopGraphic from "@/assets/ai/letpeopleworkshop.svg";
import growGraphic from "@/assets/ai/letpeoplegrow.svg";
import journeyData from "@/content/ai-journey.json";
import { prices } from "@/lib/pricing";

// The facts, lists and links of the AI page. Both designs of the page use
// them (A: src/pages/AI.tsx, B: src/features/ai-b), so the two cannot say
// different things.
//
// Every claim is grounded in the founders' blog, the "Let People Behind the
// Scenes" Lighthouse Live session or the public plugin repositories. Rules
// that come from that research (October 2026), keep them when editing:
// - obAIa is not a product, a template or a download, and it has only run at
//   LetPeopleWork so far. Setups elsewhere are pilots. No setup price exists
//   yet; CHF 2,500 is the workshop price, not a build price.
// - The three lenses are marketing, social and commercial.
// - No speed-up, savings or client results: there are none to quote.
// - Agents prepare and propose; people decide, post, publish and book.

export const AI_SEO = {
  title: "Run your company with AI, in your own environment",
  description:
    "obAIa is how LetPeopleWork runs itself: decisions and work as files in git, AI agents that argue the hard calls, people who decide. We help companies set it up in their own environment.",
  keywords:
    "obAIa, AI Obeya, AI for business, run a company with AI, Claude Code, AI agents, AI workshops, LetPeopleWorkShop, LetPeopleGrow, LetPeopleAlign, Claude Code plugins",
} as const;

export const CONTACT_URL = "mailto:contact@letpeople.work";
export const SETUP_URL = `${CONTACT_URL}?subject=${encodeURIComponent("An obAIa setup for our company")}`;
export const BLOG_OBAIA = "https://blog.letpeople.work/p/our-obeya-lives-in-git-now-and-it";
export const SESSION_URL = "https://www.youtube.com/watch?v=9Hu0DwLBddE";

export const LIGHTHOUSE_AI_HREF = "/lighthouse#lighthouse-ai";
export const LIGHTHOUSE_CLIENTS_URL = "https://github.com/LetPeopleWork/lighthouse-clients";

/** The mail draft that books one workshop of the journey. */
export const workshopBookingUrl = (title: string) =>
  `${CONTACT_URL}?subject=${encodeURIComponent(`Workshop booking: ${title}`)}`;
export const JOURNEY_URL = `${CONTACT_URL}?subject=${encodeURIComponent("Design our AI journey")}`;
export const ENGINEERS_URL = `${CONTACT_URL}?subject=${encodeURIComponent("AI for Engineers workshop interest")}`;

// How a thought travels through obAIa.
export const FLOW_STEPS = [
  "You type a thought",
  "obAIa proposes a record",
  "You confirm",
  "It lands in git",
  "Agents read it",
  "Views and the weekly review",
  "You decide",
] as const;

export type BuildingBlock = { icon: LucideIcon; title: string; text: string };

// The parts of obAIa, in the order a thought travels through them.
export const BUILDING_BLOCKS: BuildingBlock[] = [
  {
    icon: FileText,
    title: "Records, not slides",
    text: "Decisions, cards, contacts, notes, themes and dates are plain Markdown files in a private git repository. The git history is the audit trail.",
  },
  {
    icon: MessageSquareText,
    title: "A front door for thoughts",
    text: "You type what's on your mind. obAIa proposes where it belongs and writes it down only after you say yes.",
  },
  {
    icon: Layers,
    title: "Views computed, not maintained",
    text: "The board, the pipeline and the trends come from the records by a script, so nobody keeps a second copy up to date.",
  },
  {
    icon: Scale,
    title: "Three lenses on every hard call",
    text: "Marketing, social and commercial agents argue a decision side by side. What comes out is a record with its reasoning and a date to look at it again.",
  },
  {
    icon: Radar,
    title: "Agents on a schedule",
    text: "A radar reads discussions worth answering every day and turns the best one into a card. It may add one card per run, and nothing else.",
  },
  {
    icon: LibraryBig,
    title: "Knowledge it loads",
    text: "Product facts, offerings and messaging rules live as skills the agents read before they write, so they don't have to guess.",
  },
];

export const WEEK = [
  {
    when: "All week",
    what: "Thoughts, calls and ideas go in by typing. Each one becomes a record after a yes, or nothing.",
  },
  {
    when: "Every day, unattended",
    what: "The radar looks for discussions worth joining and promotes the best one to a card.",
  },
  {
    when: "When a decision is hard",
    what: "The lens panel argues it. On whether to give a talk at a conference, marketing and commercial said no and social said yes, with conditions. We declined, and the record says why.",
  },
  {
    when: "Once a week",
    what: "The review agenda is drafted from the state of things. We decide, carry or drop each point.",
  },
  {
    when: "Weeks later",
    what: "Decisions come back on their revisit date, with what actually happened next to what we expected.",
  },
];

export const GUARDRAILS = [
  "People make every decision, and everything that gets posted, published or booked.",
  "Agents never commit to the repository on their own, and publishing tools are blocked for them.",
  "A demo mode hides customer names and amounts, so obAIa can be shown without exposing anyone.",
  "Meetings are only analysed with documented consent, and the notes stay on the machine.",
];

export const SETUP_STEPS = [
  {
    title: "Start with one kind of record",
    text: "Decisions are a good first one, with one agent that reads them.",
  },
  {
    title: "Design day",
    text: "Together we decide which records matter, who decides what, and which lenses your company needs. Yours won't be our marketing, social and commercial.",
  },
  {
    title: "Build day",
    text: "With Claude Code we set up the repository, its templates and checks, the front door, the computed views, the lens agents and the knowledge they load.",
  },
  {
    title: "Connect and schedule",
    text: "One or two tools your team already uses, and one unattended agent with a hard limit on what it may change.",
  },
  {
    title: "The weekly habit",
    text: "The first reviews and revisits with you, and a follow-up once it has run for a few weeks.",
  },
];

export const NEEDS = [
  "Claude Code for everyone who works in it. The pattern itself works with other models too.",
  "A private git repository with access control, on the git host you already use.",
  "Each person's own logins for the tools obAIa connects to. Secrets stay out of the repository.",
  "A decision about which data may live in the repository, and written consent before any meeting is analysed.",
];

export type Plugin = {
  name: string;
  graphic?: string;
  alt: string;
  description: string;
  agents: string;
  practices: string;
  repo: string;
  install?: string[];
};

export const PLUGINS: Plugin[] = [
  {
    name: "LetPeopleWorkShop",
    graphic: workshopGraphic,
    alt: "LetPeopleWorkShop plugin overview: design, prep, and learn agents for running workshops in markdown.",
    description: "Design, prepare and learn from workshops, all in Markdown.",
    agents: "Agents: designer, executor, feedback.",
    practices: "Facilitation practices: Liberating Structures, Training from the BACK of the Room.",
    repo: "https://github.com/LetPeopleWork/LetPeopleWorkShop",
    install: [
      "/plugin marketplace add LetPeopleWork/LetPeopleWorkShop",
      "/plugin install let-people-workshop@letpeoplework",
    ],
  },
  {
    name: "LetPeopleGrow",
    graphic: growGraphic,
    alt: "LetPeopleGrow plugin overview: prep, capture, growth, and patterns agents for 1:1s.",
    description: "Prepare for, capture and learn from 1:1s. Coaching support, never a performance dossier.",
    agents: "Agents: prep, capture, growth, patterns.",
    practices: "Conversation practices: GROW, SBI, NVC, career conversations.",
    repo: "https://github.com/LetPeopleWork/LetPeopleGrow",
  },
  {
    name: "LetPeopleAlign",
    alt: "",
    description:
      "Turn transcribed meetings into grounded notes: owned actions, missing-action flags, follow-up drafts and how positions moved across meetings.",
    agents: "Agents: analyze, drift, improve, prep, decisions.",
    practices: "Consent first, local only, no network. It refuses to build a case against anyone.",
    repo: "https://github.com/LetPeopleWork/LetPeopleAlign",
    install: [
      "claude plugin marketplace add LetPeopleWork/LetPeopleAlign",
      "claude plugin install let-people-align",
    ],
  },
];

/** What the picture of a plugin without a graphic says in its place. */
export const ALIGN_AGENTS_LINE = "analyze · drift · improve · prep · decisions";

export const FOUNDERS = [
  {
    name: "Peter Zylka-Greger",
    role: "Flow, coaching, and the people side",
    brings:
      "Peter makes AI land with the people who run the work. Years of coaching teams means he turns the technical into something non-technical people actually adopt, so it still works after we leave.",
  },
  {
    name: "Benjamin Huser-Berta",
    role: "Engineering and the tools",
    brings:
      "Benjamin builds the agents, plugins, and tooling we teach. What you learn is technically real and safe to rely on, because the person teaching it is the person who writes it.",
  },
];

export const PILOT_PRICE = prices.aiWorkshopPilot;

export type JourneyStep = {
  n: string;
  kicker: string;
  title: string;
  loss: string;
  change: string;
};

// One progressive AI journey. Every step is equal, all at pilot price.
// The steps live in src/content/ai-journey.json so the build can describe
// them in the static structured data (scripts/seo-schema.mjs).
export const JOURNEY: JourneyStep[] = journeyData;
