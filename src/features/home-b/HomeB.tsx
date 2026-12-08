import { useState } from "react";
import SEO from "@/components/SEO";
import SimpleFooter from "@/components/SimpleFooter";
import TrialRequestDialog from "@/features/trial/components/TrialRequestDialog";
import { HOME_SEO } from "@/lib/homeSeo";
import { trackEvent } from "@/lib/plausible";
import HeroB from "./HeroB";
import { ForecastBand, RealityCheckB, ResultsStrip, TrackerSection } from "./SectionsTop";
import { AiBandB, ClosingB, FoundersB, FriendsB, PricingB, SignOffB } from "./SectionsBuy";
import "@/features/beam/beam.css";

// Home page B, "the beam": the design Peter chose on 7 Dec 2026, built to sell
// Lighthouse licenses to the person with the budget. It is shown in place of
// the current home page (A) only through the A/B switch in
// src/lib/homeVariant.ts.
//
// The buttons do the same as on A and send the same Plausible events with the
// same source names ("hero", "home-closing"), so the two pages compare.
const HomeB = () => {
  // One trial dialog for the page; the source says which button opened it.
  const [trial, setTrial] = useState({ open: false, source: "hero" });
  const openTrial = (source: string) => {
    trackEvent("Trial dialog opened", { source });
    setTrial({ open: true, source });
  };

  return (
    <div className="beam min-h-screen" data-testid="home-b">
      <SEO {...HOME_SEO} />
      <main>
        <HeroB onTrial={openTrial} />
        <ResultsStrip />
        <TrackerSection />
        <ForecastBand />
        <RealityCheckB />
        <PricingB onTrial={openTrial} />
        <SignOffB />
        <AiBandB />
        <FoundersB />
        <FriendsB />
        <ClosingB onTrial={openTrial} />
      </main>
      <SimpleFooter />
      <TrialRequestDialog
        open={trial.open}
        onOpenChange={(open) => setTrial((current) => ({ ...current, open }))}
        source={trial.source}
      />
    </div>
  );
};

export default HomeB;
