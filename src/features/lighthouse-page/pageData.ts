import { LIGHTHOUSE_DOCKER_COMMAND, LIGHTHOUSE_HELM_COMMAND } from "@/lib/lighthouseDownloads";
import { prices } from "@/lib/pricing";

// Facts of the Lighthouse page that both designs of the page show (A in
// src/pages/Lighthouse.tsx, B in src/features/lighthouse-b). They live here
// once, so the two pages cannot say different things about prices, editions,
// downloads or license terms.

// Title and description: the same for A and B, so the A/B test changes nothing
// for search engines.
export const LIGHTHOUSE_SEO = {
	title: "Lighthouse - Flow Metrics & Forecasting Tool for Agile Teams",
	description:
		"Lighthouse is a source-available, self-hosted tool for visualizing flow metrics and forecasting delivery dates using Monte Carlo simulations. Connects to Jira, Azure DevOps, Linear, and ServiceNow. AI integration via MCP, so you can ask Claude or Copilot questions about your delivery data. Free community version available.",
	keywords:
		"lighthouse flow metrics, agile forecasting tool, Monte Carlo simulation, delivery forecasting, when will it be done, how much can we do, Jira flow metrics, Azure DevOps metrics, Linear integration, ServiceNow integration, ITSM flow metrics, AI integration, MCP, Model Context Protocol, agile AI assistant, throughput, cycle time, lead time, WIP, work in progress, team velocity, sprint forecasting, agile metrics dashboard, kanban metrics, scrum metrics, project forecasting, portfolio forecasting, source available, Jira Data Center, predictability, self-hosted forecasting, agile analytics",
	ogImage: "https://letpeople.work/lighthouse-forecast.png",
	ogType: "website",
	canonicalUrl: "https://letpeople.work/lighthouse/",
} as const;

/** The line under the first buttons: what it costs, in one sentence. */
export const PRICE_LINE = `Community is free for up to 3 teams and 1 portfolio. Self-Service is ${prices.selfService} a year.`;

// ---- Downloads -------------------------------------------------------------

export type DownloadEntry = {
	os: "windows" | "macos" | "linux" | "docker" | "helm";
	label: string;
	tooltip: string;
	command?: string;
	assetPattern?: string;
	format?: string;
};

export const standaloneDownloads: DownloadEntry[] = [
	{
		os: "windows",
		label: "Windows Installer (.exe)",
		tooltip: "Recommended NSIS installer for Windows. Code signed.",
		assetPattern: "installer.exe",
		format: "exe",
	},
	{
		os: "windows",
		label: "Windows Installer (.msi)",
		tooltip:
			"MSI installer for Windows, useful for enterprise deployment. Code signed.",
		assetPattern: "installer.msi",
		format: "msi",
	},
	{
		os: "macos",
		label: "macOS Disk Image (.dmg)",
		tooltip: "Standard macOS disk image. Signed and notarized by Apple.",
		assetPattern: "osx.dmg",
		format: "dmg",
	},
	{
		os: "macos",
		label: "macOS App Bundle (.zip)",
		tooltip:
			"The macOS app bundle as a zip archive. Signed and notarized by Apple.",
		assetPattern: "osx.app.zip",
		format: "app.zip",
	},
	{
		os: "linux",
		label: "Linux App (.AppImage)",
		tooltip:
			"Portable AppImage that runs on most Linux distributions without installation.",
		assetPattern: ".appimage",
		format: "appimage",
	},
];

export const serverDownloads: DownloadEntry[] = [
	{
		os: "windows",
		label: "Windows Binaries (.zip)",
		tooltip:
			"Server binaries for Windows (x64). Extract and run as a background service.",
		assetPattern: "server-win",
		format: "server-zip",
	},
	{
		os: "linux",
		label: "Linux Binaries (.zip)",
		tooltip:
			"Server binaries for Linux (x64). Extract and run as a background service.",
		assetPattern: "server-linux",
		format: "server-zip",
	},
	{
		os: "docker",
		label: "Docker Container",
		tooltip:
			"Copies the docker run command to your clipboard. Runs the server edition as a container.",
		command: LIGHTHOUSE_DOCKER_COMMAND,
	},
	{
		os: "helm",
		label: "Kubernetes (Helm Chart)",
		tooltip:
			"Copies the Helm quick-start to your clipboard: bundled PostgreSQL, no Ingress. Keep the generated encryption key. For production, follow the Kubernetes guide.",
		command: LIGHTHOUSE_HELM_COMMAND,
	},
];

// ---- AI integration --------------------------------------------------------

export const CLIENTS_RELEASE_URL =
	"https://github.com/LetPeopleWork/lighthouse-clients/releases/latest/download";
export const AI_SETUP_GUIDE_URL =
	"https://docs.lighthouse.letpeople.work/aiintegration.html";

/** The example for .vscode/mcp.json. */
export const MCP_CONFIG_EXAMPLE = `{
  "servers": {
    "lighthouse": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@letpeoplework/lighthouse-mcp-stdio"],
      "env": {
        "LIGHTHOUSE_URL": "https://your-lighthouse-instance",
        "LIGHTHOUSE_API_KEY": "your-api-key"
      }
    }
  }
}`;

// The skills ship as assets of the clients release. Set released once a
// release carries the zip, or the download link would 404.
export const agentSkills = [
	{
		name: "Lighthouse",
		description: "When and how to use the Lighthouse tools, with fallbacks, authentication, and how to read flow metrics and forecasts.",
		zip: "lighthouse-skill.zip",
		edition: "ai-skill",
		released: true,
	},
	{
		name: "Refinement",
		description: "Get a Team ready for its next Refinement: whether to refine more or stop, which Work Items are worth the time, and the votes still missing.",
		zip: "lighthouse-refinement-skill.zip",
		edition: "ai-skill-refinement",
		released: true,
	},
	{
		name: "Daily Flow Review",
		description: "Open the daily with what the Team should decide and discuss today: blocked work, SLE risk, WIP over its limit.",
		zip: "lighthouse-daily-flow-review-skill.zip",
		edition: "ai-skill-daily-flow-review",
		released: true,
	},
	{
		name: "Reports",
		description: "Turn a saved report into a dashboard, slide or document for someone outside Lighthouse, with every number, date and word as Lighthouse shows it.",
		zip: "lighthouse-reports-skill.zip",
		edition: "ai-skill-reports",
		released: true,
	},
];

// ---- Editions ---------------------------------------------------------------

/** A piece of a bullet: plain words, bold words, or a link. */
export type BulletPart = string | { bold: string } | { link: string; href: string };

export interface Tier {
	name: string;
	price: string;
	/** True where the price is per year. */
	perYear: boolean;
	note: string;
	text: string;
	bullets: readonly (readonly BulletPart[])[];
}

export const TIERS = {
	community: {
		name: "Community",
		price: "Free",
		perYear: false,
		note: "Free, with no time limit.",
		text: "Everything you need to forecast and see your flow, up to a few teams.",
		bullets: [
			["All core flow metrics & Monte Carlo forecasts"],
			["Jira, Azure DevOps, Linear, ServiceNow, CSV"],
			["AI / MCP integration"],
			["Up to 3 teams · 1 portfolio · 1 delivery"],
			["Community Slack support"],
		],
	},
	selfService: {
		name: "Self-Service",
		price: prices.selfService,
		perYear: true,
		note: "Annual license. Self-hosted.",
		text: "Everything Lighthouse can do, for as many teams as you have.",
		bullets: [
			[{ bold: "Everything in Community" }, ", no caps"],
			["Unlimited teams, portfolios, deliveries"],
			// The levels feature in the buyer's words, not ours ("levels"). The
			// trackers are named because Linear and ServiceNow cannot fill a third level.
			["Forecasts for programs and initiatives above your portfolios (Jira, Azure DevOps)"],
			["Auth & RBAC, rule-based deliveries, data sync mappings"],
			["Community Slack, alongside our team"],
			["Feature requests via ", { link: "ideas.letpeople.work", href: "https://ideas.letpeople.work/" }],
			["Best-effort help from us when we have capacity"],
		],
	},
	enterprise: {
		name: "Enterprise",
		price: prices.enterprise,
		perYear: true,
		note: "For teams that want priority.",
		text: "Everything in Self-Service, plus a faster line to us when you need help.",
		bullets: [
			[{ bold: "Everything in Self-Service" }],
			[{ bold: "Prioritised support." }, " Your questions and feature requests jump the queue"],
			["24h acknowledgement on async requests"],
			["2 × 60-min onboarding calls in your first 90 days"],
			["Named contacts for flow, coaching, and technical questions"],
			["Data Processing Agreement (minimal, since you self-host)"],
		],
	},
} as const satisfies Record<string, Tier>;

export const LICENSING_MAIL = "licensing@letpeople.work";
export const ENTERPRISE_MAIL_URL = `mailto:${LICENSING_MAIL}?subject=Lighthouse%20Enterprise%20enquiry`;

// The short form of the license terms next to the purchase form. The full
// text is in the Terms & Conditions dialog.
export const LICENSE_TERMS = [
	"License valid for 365 days from purchase date",
	"Maximum 50 concurrent Lighthouse instances per organization and license",
	"Non-transferable, non-sublicensable license",
	"Commercial use permitted within licensed organization only",
	"License termination for violations or misuse",
	'Software provided "as is" without warranties',
] as const;
