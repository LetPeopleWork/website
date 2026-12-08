import SEO from "@/components/SEO";
import SimpleFooter from "@/components/SimpleFooter";
import { AI_SEO } from "@/content/aiPage";
import { AiHero, ObaiaSection, SetupSection, WeekBand } from "./SectionsObaia";
import { ClosingBand, LighthouseRoom, PluginsSection, WhyUsSection, WorkshopsSection } from "./SectionsMore";
import "@/features/beam/beam.css";

// AI page B, "the beam": the AI page in the design of home page B (Peter,
// 8 Dec 2026: "build the Lighthouse page and the AI page the same way"). It is
// shown in place of the current page (A, src/pages/AI.tsx) only through the
// A/B switch in src/lib/homeVariant.ts.
//
// Same sections in the same order, with the same ids, links, mail drafts and
// Plausible events as A. The lists, links and prices come from
// src/content/aiPage.ts, which also holds the content rules of this page; the
// running text is that of A, word for word (AiB.test.tsx checks it).
const AiB = () => (
  <div className="beam min-h-screen" data-testid="ai-b">
    <SEO {...AI_SEO} />
    <main>
      <AiHero />
      <ObaiaSection />
      <WeekBand />
      <SetupSection />
      <LighthouseRoom />
      <PluginsSection />
      <WhyUsSection />
      <WorkshopsSection />
      <ClosingBand />
    </main>
    <SimpleFooter />
  </div>
);

export default AiB;
