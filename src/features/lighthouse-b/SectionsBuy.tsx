import type { ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Download } from "lucide-react";
import {
  BEAM,
  BUTTON_LIGHT,
  BUTTON_PINE,
  CARD_LIGHT,
  DEEP,
  LIT_CARD,
  MIST,
  PAPER,
  PAPER_DOWN,
  PAPER_UP,
  PILL_OUTLINE,
  PINE,
  WARM,
  glow,
  gradientText,
} from "@/features/beam/light";
import DownloadCards from "@/features/lighthouse-page/DownloadCards";
import FeatureComparisonTable from "@/features/lighthouse-page/FeatureComparisonTable";
import LicenseDetails from "@/features/lighthouse-page/LicenseDetails";
import PurchaseForm from "@/features/lighthouse-page/PurchaseForm";
import {
  ENTERPRISE_MAIL_URL,
  LICENSING_MAIL,
  TIERS,
  type BulletPart,
  type Tier,
} from "@/features/lighthouse-page/pageData";
import type { LighthousePage } from "@/features/lighthouse-page/useLighthousePage";
import { LIGHTHOUSE_GITHUB_RELEASES_URL } from "@/lib/lighthouseDownloads";
import { trackDownload, trackEvent } from "@/lib/plausible";

// Lighthouse page B, the buying half: the three editions, the purchase, the
// deck for the person who decides, and the downloads. The reader here is the
// person with the budget (Peter, 7 Dec 2026: the page must sell licenses).
//
// The editions, their bullets, the feature comparison, the purchase form, the
// license terms and the download lists are the same modules as on page A
// (src/features/lighthouse-page). Only the frame around them is new.

interface TrialProps {
  onTrial: (source: string) => void;
}

// ---- The three editions: the one to sell is the lit card -------------------
const bulletParts = (parts: readonly BulletPart[], lit: boolean) =>
  parts.map((part, index) =>
    typeof part === "string" ? (
      part
    ) : "bold" in part ? (
      <strong key={index} className="font-semibold">
        {part.bold}
      </strong>
    ) : (
      <a
        key={index}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold underline underline-offset-2"
        style={{ color: lit ? "#ffffff" : DEEP }}
      >
        {part.link}
      </a>
    ),
  );

interface TierCardProps {
  tier: Tier;
  testId: string;
  lit?: boolean;
  children: ReactNode;
}

const TierCard = ({ tier, testId, lit = false, children }: TierCardProps) => (
  <div
    className={`relative flex flex-col overflow-hidden rounded-[28px] px-[30px] py-[34px] ${lit ? "lg:-my-3 lg:py-[46px]" : ""}`}
    style={lit ? LIT_CARD : CARD_LIGHT}
    data-testid={testId}
  >
    {lit && (
      <p
        className="absolute right-[22px] top-[22px] m-0 rounded-full px-3 py-[5px] text-[11px] font-bold uppercase leading-[1.4] tracking-[0.14em]"
        style={{ background: BUTTON_LIGHT.background, color: DEEP }}
      >
        Recommended
      </p>
    )}
    <h3 className="hb-eyebrow" style={{ color: lit ? BEAM : PINE }}>
      {tier.name}
    </h3>
    <p className="hb-display hb-caps m-0 mt-3.5 text-[clamp(50px,5vw,64px)] leading-none">
      {lit ? <span style={gradientText(`linear-gradient(100deg, #dfeae5 0%, #ffffff 55%, ${WARM} 100%)`)}>{tier.price}</span> : tier.price}
    </p>
    <p className="m-0 mt-2 text-sm leading-[1.4]" style={{ color: lit ? MIST : "#2b302d" }}>
      {tier.perYear ? `/ year · ${tier.note}` : tier.note}
    </p>
    <p className="m-0 mt-[18px] text-[17px] leading-normal">{tier.text}</p>
    <ul className="m-0 mt-6 flex-1 list-none space-y-2.5 p-0 text-[15px] leading-[1.45]" style={{ color: lit ? "#eef3f0" : "#1f2422" }}>
      {tier.bullets.map((parts, index) => (
        <li key={index} className="flex gap-2.5">
          <Check className="mt-[3px] h-4 w-4 flex-none" style={{ color: lit ? BEAM : PINE }} aria-hidden="true" />
          <span>{bulletParts(parts, lit)}</span>
        </li>
      ))}
    </ul>
    <div className="mt-8 flex flex-col items-start">{children}</div>
  </div>
);

export const PricingLb = ({ onTrial }: TrialProps) => (
  <section id="lighthouse-premium" aria-labelledby="lb-pricing" style={{ background: PAPER_DOWN }} data-testid="lighthouse-b-pricing">
    <div className="hb-wrap pb-20 pt-16 lg:pb-24 lg:pt-[84px]">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        Pricing
      </p>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_376px]">
        <h2 id="lb-pricing" className="hb-display hb-h2">
          Free for up to 3 teams
        </h2>
        <p className="m-0 text-[17px] leading-[1.55] text-[#1f2422] lg:-mt-3">
          Every edition runs on your own systems. Self-Service lifts the Community limits and adds sign-in, rule-based deliveries and more. Enterprise adds priority support.
        </p>
      </div>

      <div className="mt-12 grid gap-5 lg:mt-[76px] lg:grid-cols-3 lg:items-stretch">
        <TierCard tier={TIERS.community} testId="lighthouse-b-tier-community">
          <a href="#downloads" className="hb-pill text-base" style={PILL_OUTLINE}>
            Download free
          </a>
        </TierCard>
        <TierCard lit tier={TIERS.selfService} testId="lighthouse-b-tier-self-service">
          <a href="#lighthouse-license" className="hb-pill group text-base" style={BUTTON_LIGHT}>
            Get Self-Service
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
          </a>
          <button
            type="button"
            className="mt-1.5 flex min-h-11 items-center text-left text-sm font-medium leading-[1.4] underline underline-offset-4"
            style={{ color: PAPER }}
            onClick={() => onTrial("pricing-card")}
          >
            or try it free for 30 days, without an account or a card
          </button>
        </TierCard>
        <TierCard tier={TIERS.enterprise} testId="lighthouse-b-tier-enterprise">
          <a href={ENTERPRISE_MAIL_URL} className="hb-pill text-base" style={PILL_OUTLINE}>
            Talk to us
          </a>
        </TierCard>
      </div>

      {/* No lock-in */}
      <p className="mx-auto mb-0 mt-14 max-w-[760px] text-center text-base leading-[1.55] text-[#2b302d] lg:mt-[76px]">
        In the app and the documentation, the paid features are called Premium. Self-Service and Enterprise both include all of them. If you stop paying, your data stays on your systems and Lighthouse goes back to the Community limits. We help you set it up for free, whatever edition you use.
      </p>

      {/* The full comparison: folded, because most visitors decide on the three
          cards. A native <details> keeps the table in the page for search
          engines. */}
      <details
        id="feature-comparison"
        className="beam-legacy group mt-12 rounded-[22px] px-6 py-6 md:px-8 md:py-7"
        style={{ ...CARD_LIGHT, boxShadow: "0 24px 50px -40px rgba(47,86,71,0.5)" }}
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="hb-display block text-[clamp(26px,2.8vw,36px)] leading-[1.05]">Compare all features</span>
            <span className="mt-1.5 block text-sm leading-[1.45] text-[#2b302d]">
              The flow metrics and forecasts are in every edition. Paid editions add the features marked below.
            </span>
          </span>
          <ChevronDown className="h-6 w-6 flex-none transition-transform group-open:rotate-180 motion-reduce:transition-none" style={{ color: PINE }} aria-hidden="true" />
        </summary>
        <div className="mt-8">
          <FeatureComparisonTable />
          <p className="m-0 mt-6 rounded-xl p-4 text-sm leading-[1.5] text-[#2b302d]" style={{ background: "rgba(157,194,187,0.22)" }}>
            <strong className="font-semibold text-[#0b0b0b]">Note:</strong> New paid-tier features may be introduced for Self-Service and Enterprise first, before being made available in the Community edition. Community customers stay on the same feature line and just get there a release or two later.
          </p>
        </div>
      </details>

      {/* Whoever read this far is evaluating. Anchored: the assessment's
          next-step button lands here. */}
      <div id="lighthouse-trial" className="mt-14 text-center">
        <p className="hb-display m-0 text-[clamp(28px,3.1vw,40px)] leading-[1.05]">Easier to just try it?</p>
        <p className="mx-auto mb-0 mt-3 max-w-[640px] text-base leading-[1.55] text-[#2b302d]">
          We'll email you a 30-day Premium license for the Self-Service edition. You don't sign up, we don't ask for a card, and after 30 days it expires on its own.
        </p>
        <button type="button" className="hb-pill mt-6 text-base" style={PILL_OUTLINE} onClick={() => onTrial("comparison")}>
          Try Premium free for 30 days
        </button>
      </div>
    </div>
  </section>
);

// ---- The purchase, right below the prices -----------------------------------
type LicenseProps = Pick<
  LighthousePage,
  | "purchaseForm"
  | "setPurchaseForm"
  | "isProcessingPayment"
  | "handlePurchase"
  | "showLicenseDetails"
  | "setShowLicenseDetails"
  | "openLegal"
>;

export const LicenseLb = (page: LicenseProps) => (
  <section id="lighthouse-license" aria-labelledby="lb-license" style={{ background: PAPER_UP }} data-testid="lighthouse-b-license">
    <div className="hb-wrap pb-20 pt-16 lg:pb-[104px] lg:pt-[92px]">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        Get a license
      </p>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_376px]">
        <h2 id="lb-license" className="hb-display hb-h2">
          Buy Self-Service, <br className="hidden sm:inline" />
          or talk to us about Enterprise
        </h2>
        <p className="m-0 text-[17px] leading-[1.55] text-[#1f2422] lg:pt-2.5">You can move from one edition to the other later. Just write to us.</p>
      </div>

      <div
        className="mt-12 grid gap-10 rounded-[28px] p-7 sm:p-9 lg:mt-16 lg:grid-cols-[minmax(0,480fr)_minmax(0,520fr)] lg:gap-14 lg:p-12"
        style={{
          ...CARD_LIGHT,
          background: `${glow("0% 0%", "520px 380px", "157,194,187", 0.5)}, linear-gradient(150deg, #ffffff 0%, #f1f3ec 100%)`,
        }}
      >
        <div>
          <p className="hb-eyebrow" style={{ color: PINE }}>
            Annual · Self-hosted
          </p>
          <h3 className="hb-display m-0 mt-3 text-[clamp(32px,3.6vw,46px)] leading-[1.02]">Self-Service License</h3>
          <p className="m-0 mt-5 flex items-baseline gap-3">
            <span className="hb-display hb-caps text-[clamp(56px,6vw,76px)] leading-none">
              <span style={gradientText(`linear-gradient(120deg, ${DEEP} 0%, ${PINE} 55%, #4a8470 100%)`)}>{TIERS.selfService.price}</span>
            </span>
            <span className="text-lg text-[#2b302d]">/ year</span>
          </p>
          <p className="m-0 mt-6 text-[17px] leading-[1.55] text-[#1f2422]">
            Everything in the Self-Service column above. Fill in your details and you'll have your license in minutes.
          </p>
          <div className="mt-6 text-[15px] leading-[1.5] text-[#2b302d]">
            <p className="m-0">Or write to {LICENSING_MAIL} if you:</p>
            <ul className="m-0 mt-2 list-none space-y-1 p-0 pl-4">
              <li>• Want a trial license</li>
              <li>• Need a custom invoice or PO process</li>
              <li>• Want to talk Enterprise terms instead</li>
            </ul>
          </div>
          <div className="beam-legacy mt-7">
            <LicenseDetails
              showLicenseDetails={page.showLicenseDetails}
              setShowLicenseDetails={page.setShowLicenseDetails}
              openLegal={page.openLegal}
            />
          </div>
        </div>

        <div className="beam-legacy hb-purchase min-w-0">
          <PurchaseForm
            purchaseForm={page.purchaseForm}
            setPurchaseForm={page.setPurchaseForm}
            isProcessingPayment={page.isProcessingPayment}
            handlePurchase={page.handlePurchase}
          />
        </div>
      </div>

      {/* Enterprise enquiry */}
      <div
        className="mt-6 grid gap-8 rounded-[28px] p-7 sm:p-9 lg:grid-cols-[minmax(0,560fr)_minmax(0,440fr)] lg:items-center lg:gap-14 lg:p-12"
        style={{ ...CARD_LIGHT, boxShadow: "0 24px 50px -40px rgba(47,86,71,0.5)" }}
        data-testid="lighthouse-b-enterprise"
      >
        <div>
          <p className="hb-eyebrow" style={{ color: PINE }}>
            Enterprise
          </p>
          <h3 className="hb-display m-0 mt-3 text-[clamp(32px,3.6vw,46px)] leading-[1.02]">Want priority support?</h3>
          <p className="m-0 mt-5 text-[17px] leading-[1.55] text-[#1f2422]">
            Enterprise gives you the same product as Self-Service, plus a prioritised support queue, a 24h acknowledgement on async requests, and onboarding calls.
          </p>
        </div>
        <div className="flex flex-col items-start gap-4">
          <p className="m-0 flex items-baseline gap-3">
            <span className="hb-display hb-caps text-[clamp(44px,4.7vw,60px)] leading-none">{TIERS.enterprise.price}</span>
            <span className="text-base text-[#2b302d]">/ year</span>
          </p>
          <a href={ENTERPRISE_MAIL_URL} className="hb-pill group text-base" style={BUTTON_PINE}>
            Talk to us
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
          </a>
          <p className="m-0 text-sm leading-[1.45] text-[#2b302d]">
            Reply within one working day. We'll set up a short call to scope the agreement and onboarding.
          </p>
        </div>
      </div>
    </div>
  </section>
);

// ---- The deck: the person evaluating often has to convince someone who decides
export const ConvinceLb = () => (
  <section id="lighthouse-convince" aria-labelledby="lb-convince" style={{ background: PAPER }}>
    <div className="hb-wrap pb-14 pt-2 lg:pb-20">
      <div
        className="overflow-hidden rounded-[28px] px-7 py-8 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12 lg:px-12 lg:py-10"
        style={{
          ...CARD_LIGHT,
          background: `${glow("100% 0%", "520px 300px", "157,194,187", 0.65)}, linear-gradient(140deg, #ffffff 0%, #eef1ea 100%)`,
        }}
      >
        <div>
          <h2 id="lb-convince" className="hb-display m-0 text-[clamp(30px,3.44vw,44px)] leading-[1.04]">
            Need to convince someone who decides?
          </h2>
          <p className="m-0 mt-3 max-w-[620px] text-[17px] leading-[1.55] text-[#2b302d]">
            A short deck for your manager or steering committee. It covers what Lighthouse does and what it costs.
          </p>
        </div>
        <a
          href="/Lighthouse_Pitch_Deck.pdf"
          onClick={() => trackDownload({ edition: "pitch-deck", format: "pdf", source: "convince" })}
          data-skip-autotrack
          className="hb-pill mt-6 text-base lg:mt-0"
          style={BUTTON_PINE}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          Pitch Deck (PDF)
        </a>
      </div>
    </div>
  </section>
);

// ---- Downloads ----------------------------------------------------------------
type DownloadsProps = Pick<LighthousePage, "latestVersion" | "copiedCommand" | "downloadRelease" | "copyServerCommand">;

export const DownloadsLb = ({ latestVersion, copiedCommand, downloadRelease, copyServerCommand }: DownloadsProps) => (
  <section id="downloads" aria-labelledby="lb-downloads" style={{ background: PAPER }} data-testid="lighthouse-b-downloads">
    <div className="hb-wrap pb-20 pt-10 lg:pb-[104px] lg:pt-14">
      <p className="hb-eyebrow min-h-[1.4em]" style={{ color: PINE }}>
        {latestVersion ? `Latest: ${latestVersion}` : "Lighthouse"}
      </p>
      <h2 id="lb-downloads" className="hb-display hb-h2 mt-3">
        Downloads
      </h2>

      <div className="beam-legacy hb-downloads mt-10 lg:mt-12">
        <DownloadCards copiedCommand={copiedCommand} downloadRelease={downloadRelease} copyServerCommand={copyServerCommand} />
      </div>

      {latestVersion && (
        <p className="m-0 mt-6 text-sm">
          <a
            href={LIGHTHOUSE_GITHUB_RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hb-link"
            style={{ color: DEEP }}
          >
            View all releases on GitHub
          </a>
        </p>
      )}

      {/* Free onboarding offer */}
      <div
        className="mt-10 rounded-[28px] px-7 py-8 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12 lg:px-12 lg:py-10"
        style={{ ...CARD_LIGHT, boxShadow: "0 24px 50px -40px rgba(47,86,71,0.5)" }}
      >
        <div>
          <h3 className="hb-display m-0 text-[clamp(28px,3.1vw,40px)] leading-[1.05]">Want help setting it up?</h3>
          <p className="m-0 mt-3 max-w-[620px] text-[17px] leading-[1.55] text-[#2b302d]">
            We'll set it up with you for free, on any edition. That includes connecting your tracker and a first walkthrough with your team.
          </p>
        </div>
        <a
          href="mailto:contact@letpeople.work?subject=Lighthouse%20onboarding"
          onClick={() => trackEvent("Onboarding enquiry", { source: "downloads-section" })}
          className="hb-pill mt-6 text-base lg:mt-0"
          style={PILL_OUTLINE}
        >
          Get free onboarding
        </a>
      </div>
    </div>
  </section>
);
