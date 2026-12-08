// Title and description of the home page. Both designs of the page (A and B,
// see src/lib/homeVariant.ts) use the same ones, so the A/B test changes
// nothing for search engines.
export const HOME_SEO = {
  title: "LetPeopleWork - Lighthouse flow metrics and delivery forecasts",
  description:
    "Lighthouse forecasts when work will be done from what your teams have already finished in Jira, Azure DevOps, Linear or ServiceNow. It runs on your own systems and is free for up to 3 teams. Also from LetPeopleWork: Sizing Poker.",
  keywords:
    "flow metrics, delivery forecasting, lighthouse tool, flow metrics tool, Monte Carlo forecasting, predictability, throughput, cycle time, lead time, sizing poker, right sizing, no estimates, backlog refinement",
} as const;
