import FAQSection from "@/components/FAQSection";
import LegalInfoDialog from "@/components/LegalInfoDialog";
import LighthouseLearnMore from "@/components/LighthouseLearnMore";
import LighthouseWhatsNew from "@/components/LighthouseWhatsNew";
import SEO from "@/components/SEO";
import SimpleFooter from "@/components/SimpleFooter";
import FilmLightbox from "@/features/film/components/FilmLightbox";
import { RealityCheckB } from "@/features/home-b/SectionsTop";
import LighthouseQuestions from "@/features/lighthouse-page/LighthouseQuestions";
import PaymentResultDialog from "@/features/lighthouse-page/PaymentResultDialog";
import WhereItRuns from "@/features/lighthouse-page/WhereItRuns";
import { LIGHTHOUSE_SEO } from "@/features/lighthouse-page/pageData";
import { useLighthousePage } from "@/features/lighthouse-page/useLighthousePage";
import TrialRequestDialog from "@/features/trial/components/TrialRequestDialog";
import { AiBandLb } from "./SectionsAi";
import { ConvinceLb, DownloadsLb, LicenseLb, PricingLb } from "./SectionsBuy";
import { FirstForecastBand, HeroLb, ShotSection, TestimonialsLb } from "./SectionsTop";
import "@/features/beam/beam.css";

// Lighthouse page B, "the beam": the Lighthouse page in the design of home
// page B (Peter, 8 Dec 2026: "build the Lighthouse page and the AI page the
// same way"). It is shown in place of the current page (A,
// src/pages/Lighthouse.tsx) only through the A/B switch in
// src/lib/homeVariant.ts.
//
// WHAT IS THE SAME AS ON A
// - What the page does: the purchase, the return from Stripe, the downloads,
//   the trial and legal dialogs, the deep links (?question=, ?for=, ?payment=,
//   the form prefill) and every Plausible event with its source. All of it is
//   the one hook useLighthousePage.
// - The facts: editions, prices, bullets, the feature comparison, the license
//   terms, the download lists and the agent skills (src/features/lighthouse-page).
// - The sections and their ids, so every link to the page works.
// - The long reference parts (questions, where it runs, FAQ, ways to learn
//   more, release notes) are the same components, shown in the colours of this
//   design (.beam-legacy in beam.css).
//
// WHAT IS DIFFERENT
// - The look, and the place of the forecast picture: on A it closes the first
//   screen, here it is the next section (id "film").
// - "Lighthouse checks its own forecasts" has no anecdote of our own, as on
//   home page B (Peter, 7 Dec 2026).
// - The order: "Runs where your data lives" comes after the order form, next
//   to Downloads (both answer "how do I run it"). On A it stands before the
//   quotes, which put the price 8 screens down on a desktop and 13 on a phone
//   (Peter, 8 Dec 2026: "Kommt das mit dem Pricing zu spät?"). The quotes now
//   lead straight into the price.
// - The page ends with the site footer.
const LighthouseB = () => {
  const page = useLighthousePage();

  return (
    <div className="beam min-h-screen" data-testid="lighthouse-b">
      <SEO {...LIGHTHOUSE_SEO} />
      <main>
        <HeroLb onTrial={page.openTrial} />
        <ShotSection onPlayFilm={page.openFilm} />
        <div className="beam-legacy">
          <LighthouseQuestions value={page.questionTab} onValueChange={page.setQuestionTab} />
        </div>
        <FirstForecastBand />
        <RealityCheckB id="reality-check" testId="lighthouse-b-check" />
        <TestimonialsLb />
        <PricingLb onTrial={page.openTrial} />
        <LicenseLb
          purchaseForm={page.purchaseForm}
          setPurchaseForm={page.setPurchaseForm}
          isProcessingPayment={page.isProcessingPayment}
          handlePurchase={page.handlePurchase}
          showLicenseDetails={page.showLicenseDetails}
          setShowLicenseDetails={page.setShowLicenseDetails}
          openLegal={page.openLegal}
        />
        <ConvinceLb />
        <div className="beam-legacy">
          <WhereItRuns onOpenPrivacy={() => page.openLegal("privacy")} />
        </div>
        <DownloadsLb
          latestVersion={page.latestVersion}
          copiedCommand={page.copiedCommand}
          downloadRelease={page.downloadRelease}
          copyServerCommand={page.copyServerCommand}
        />
        <div className="beam-legacy">
          {/* Objections, for those still deciding; then demo, walkthrough, community. */}
          <FAQSection />
          <LighthouseLearnMore />
        </div>
        <AiBandLb />
        <div className="beam-legacy">
          <LighthouseWhatsNew />
        </div>
      </main>
      <SimpleFooter />

      <FilmLightbox open={page.filmOpen} onOpenChange={page.setFilmOpen} />
      <PaymentResultDialog
        result={page.paymentResult}
        onClose={() => page.setPaymentResult({ ...page.paymentResult, show: false })}
      />
      <TrialRequestDialog
        open={page.trialSource !== null}
        onOpenChange={(open) => {
          if (!open) page.setTrialSource(null);
        }}
        source={page.trialSource ?? "pricing-card"}
      />
      <LegalInfoDialog open={page.showLegalDialog} onOpenChange={page.setShowLegalDialog} defaultTab={page.legalTab} />
    </div>
  );
};

export default LighthouseB;
