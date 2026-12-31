// The full feature comparison of the three editions. One list for both designs
// of the Lighthouse page. Never write an edition's features anywhere else from
// memory: read them from here.

export type ComparisonCell = boolean | string | { label: string; tooltip: string };
export type ComparisonRow = {
	feature: ComparisonCell;
	community: ComparisonCell;
	self: ComparisonCell;
	enterprise: ComparisonCell;
};
export type ComparisonGroup = { title: string; rows: ComparisonRow[] };

export const COMPARISON_GROUPS: ComparisonGroup[] = [
	{
		title: "Base Functionality",
		rows: [
			{ feature: "Flow Metrics for Teams", community: true, self: true, enterprise: true },
			{ feature: "Flow Metrics for Portfolios", community: true, self: true, enterprise: true },
			{
				feature: { label: "Team Forecasts: how many, when, and backtests", tooltip: "Ask when a number of Work Items will be done, or how many will be done by a date, and check how past forecasts would have held up against what your Team then delivered." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "Continuous Forecasts for Portfolios", tooltip: "Every Feature is re-forecast on every refresh, so the dates move as soon as the work or the Throughput does." },
				community: true, self: true, enterprise: true,
			},
			{ feature: "Source available: read and audit the code", community: true, self: true, enterprise: true },
			{ feature: "Connection to Jira, Azure DevOps, Linear & ServiceNow", community: true, self: true, enterprise: true },
			{
				feature: { label: "Refinement: need & sizing votes", tooltip: "See how many Work Items your team should have ready before the next Refinement, and size each one by voting whether it fits your SLE: Yes, Yes if…, or No. No story points." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "Reporting", tooltip: "A Reports tab on every Team and Portfolio. The first report type, Then & Now, sets Cycle Time, Throughput, WIP and Work Item Age from before a change beside the same metrics today, with a summary of what changed. More report types are coming." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "Export any report as a branded PDF", tooltip: "One click turns a report into a dated PDF for people who never open Lighthouse: its Team or Portfolio, both windows and when it was produced on every page, with the Lighthouse mark. Anyone who can read the report can export it." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "Every report in one place", tooltip: "A Reports page lists every report across your Teams and Portfolios. Pick several and print them into one PDF, or remove them in one go." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "Forecast Reality Check", tooltip: "Forecast weeks that already happened and compare with what your Team finished. You see whether your history window and percentiles hold up." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "Forecasted Start Dates", tooltip: "See when work on each Feature is forecast to begin, next to when it finishes. Both come from the same simulation." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "Multi-Team Forecasts", tooltip: "Forecast Features that several Teams work on together, with one likelihood that accounts for every Team involved." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "Dependencies, read from your tracker", tooltip: "Blockers from Jira, Azure DevOps and Linear links show on every Feature, with warnings for cycles and waits that cannot be forecast. No setup." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "SLE Risk", tooltip: "The chance each in-progress Work Item misses your SLE, worked out from your Team's own history, with a view of the ones already at risk." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "AI & LLM Integration", tooltip: "Connect Lighthouse to Claude, ChatGPT, or any MCP-compatible AI assistant. Query metrics, run forecasts, and explore delivery data through natural language, no dashboard required." },
				community: true, self: true, enterprise: true,
			},
			{
				feature: { label: "CLI & Automation", tooltip: "Automate metrics collection and forecasting via the lh CLI or the MCP server. Integrate Lighthouse data into scripts, CI/CD pipelines, and custom tooling." },
				community: true, self: true, enterprise: true,
			},
		],
	},
	{
		title: "Usage Limits",
		rows: [
			{ feature: "Number of Teams", community: "Max 3", self: "Unlimited", enterprise: "Unlimited" },
			{ feature: "Number of Portfolios", community: "Max 1", self: "Unlimited", enterprise: "Unlimited" },
			{ feature: "CSV Support", community: "Max 1 Team", self: "Unlimited", enterprise: "Unlimited" },
			{ feature: "Demo Data", community: "Basic Scenarios", self: "Advanced Scenarios", enterprise: "Advanced Scenarios" },
			{ feature: "Deliveries", community: "1 per Portfolio", self: "Unlimited", enterprise: "Unlimited" },
			{ feature: "Reports", community: "1 per type per Team / Portfolio", self: "Unlimited", enterprise: "Unlimited" },
			{
				feature: { label: "Additional Fields", tooltip: "Add custom fields to capture additional metadata specific to your workflow and requirements." },
				community: "1 Field", self: "Unlimited", enterprise: "Unlimited",
			},
		],
	},
	{
		title: "Paid-tier Features",
		rows: [
			{
				feature: { label: "Programs, initiatives and more above your Portfolios", tooltip: "Add as many levels as you need above your Teams and Portfolios and name them in your own words. Forecasts, Deliveries, metrics and reports work on every one of them. Teams and Portfolios are in every edition. The levels above them need Jira, Azure DevOps or CSV." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Authentication & RBAC", tooltip: "Secure your Lighthouse instance with any OIDC-compatible identity provider (Microsoft Entra, Google, Keycloak, Auth0, etc.) and control access with Role Based Access Control across four roles and SSO group mappings, including rules that reach all Teams and Portfolios at once. For server installs (Docker, Kubernetes); not available in the standalone desktop apps." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "OAuth for Jira & Azure DevOps", tooltip: "Connect to Jira (Atlassian 3LO) and Azure DevOps (Microsoft Entra ID) via OAuth, with automatic token refresh and guided reconnect, alongside the standard Personal Access Token flow." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Exclude Items for Throughput", tooltip: "Keep maintenance, support and unplanned work out of your throughput, so forecasts are based on the work you plan for. The filter applies to every forecast and metric." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Rule-Based Deliveries", tooltip: "Define rules that pick Features by label or custom field. The delivery updates itself as Features come and go." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Manual Feature Ordering", tooltip: "Decide the order Lighthouse forecasts your Features in, independent of the rank in your work tracking system. Move any Feature to the top, up, down or to the bottom, and the forecast updates straight away." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Blackout Days & Recurring Rules", tooltip: "Define days that do not count as working days, one-off like bank holidays or recurring like weekends. Throughput leaves them out and forecast dates skip them." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Data Export & Sharing", tooltip: "Export flow metrics data to CSV or clipboard for sharing via email or custom analysis." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Data Sync Mappings", tooltip: "Write metrics and forecasts, including forecasted start dates and their likelihoods, back to fields in Jira and Azure DevOps." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Delivery Timeline", tooltip: "One bar per Feature from forecast start to finish, in order, with dependencies drawn between them and the Features that will not start before the target date called out." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Dependency-aware Forecasts", tooltip: "The forecast waits for a blocker to finish before the blocked Feature starts, so the dates reflect what your tracker says is in the way." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Named Cycle Times", tooltip: "Measure any start-to-end window, such as a full lead time from backlog to done, right next to the default Cycle Time." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Follow a Jira Release", tooltip: "A Delivery that follows a Jira Release (fixVersion), picks up its Features by itself, and writes the forecast back to it." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Create reports in bulk", tooltip: "Create reports for many Teams and Portfolios at once, with the same settings for each, and see which were created and why any were not." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Archive Deliveries", tooltip: "Keep a finished Delivery exactly as it was, so what you forecast in August still reads the same in October." },
				community: false, self: true, enterprise: true,
			},
			{
				feature: { label: "Custom Terminology", tooltip: "Use your words for Feature, Work Item, Team, Portfolio, SLE and more, everywhere in Lighthouse." },
				community: false, self: true, enterprise: true,
			},
		],
	},
	{
		title: "Support & Onboarding",
		rows: [
			{ feature: "Community Slack", community: true, self: true, enterprise: true },
			{ feature: "Feature requests (ideas.letpeople.work)", community: true, self: true, enterprise: true },
			{ feature: "Best-effort help from the team", community: false, self: true, enterprise: true },
			{ feature: "Prioritised support queue", community: false, self: false, enterprise: true },
			{ feature: "24h acknowledgement (async)", community: false, self: false, enterprise: true },
			{ feature: "Onboarding calls (2×60 min in first 90 days)", community: false, self: false, enterprise: true },
			{ feature: "Named contacts for support", community: false, self: false, enterprise: true },
		],
	},
];
