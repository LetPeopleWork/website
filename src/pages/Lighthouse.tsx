import { ArrowRight, Check, ChevronDown, Download, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Navigation from "@/components/Navigation";
import LegalInfoDialog from "@/components/LegalInfoDialog";
import SEO from "@/components/SEO";
import lighthouseLogo from "@/assets/LighthouseLogo.png";
import LighthouseTestimonials from "@/components/LighthouseTestimonials";
import FAQSection from "@/components/FAQSection";
import LighthouseLearnMore from "@/components/LighthouseLearnMore";
import LighthouseWhatsNew from "@/components/LighthouseWhatsNew";
import TrialRequestDialog from "@/features/trial/components/TrialRequestDialog";
import { LIGHTHOUSE_GITHUB_RELEASES_URL } from "@/lib/lighthouseDownloads";
import QuickDownloadBar from "@/components/QuickDownloadBar";
import CeConformityNote from "@/components/CeConformityNote";
import FilmLightbox from "@/features/film/components/FilmLightbox";
import ForecastShot from "@/features/lighthouse-page/ForecastShot";
import { CALL_LABEL, CALL_URL } from "@/lib/contact";
import DownloadCards from "@/features/lighthouse-page/DownloadCards";
import FeatureComparisonTable from "@/features/lighthouse-page/FeatureComparisonTable";
import LicenseDetails from "@/features/lighthouse-page/LicenseDetails";
import LighthouseQuestions from "@/features/lighthouse-page/LighthouseQuestions";
import PaymentResultDialog from "@/features/lighthouse-page/PaymentResultDialog";
import PurchaseForm from "@/features/lighthouse-page/PurchaseForm";
import RealityCheckSection from "@/features/lighthouse-page/RealityCheckSection";
import WhereItRuns from "@/features/lighthouse-page/WhereItRuns";
import {
	LIGHTHOUSE_SEO,
	MCP_CONFIG_EXAMPLE,
	TIERS,
	agentSkills,
	type BulletPart,
} from "@/features/lighthouse-page/pageData";
import { useLighthousePage } from "@/features/lighthouse-page/useLighthousePage";
import { LIGHTHOUSE_FILM, isFilmAvailable } from "@/features/film/lighthouseFilm";
import { trackDownload, trackEvent } from "@/lib/plausible";
import { prices } from "@/lib/pricing";

// The Lighthouse page, design A. What the page does (purchase, downloads,
// dialogs, deep links) and the facts it shows (editions, prices, feature
// comparison, download lists) live in src/features/lighthouse-page, because
// design B (src/features/lighthouse-b) uses the same ones.

// The bullets of an edition card, in the look of this page.
const tierBullets = (bullets: readonly (readonly BulletPart[])[]) =>
	bullets.map((parts, index) => (
		<li key={index} className="flex gap-2">
			<Check className="w-4 h-4 text-primary mt-1 shrink-0" />
			<span>
				{parts.map((part, i) =>
					typeof part === "string" ? (
						part
					) : "bold" in part ? (
						<span key={i} className="font-semibold">{part.bold}</span>
					) : (
						<a key={i} href={part.href} className="text-primary underline underline-offset-2" target="_blank" rel="noopener noreferrer">{part.link}</a>
					),
				)}
			</span>
		</li>
	));

const Lighthouse = () => {
	const {
		latestVersion,
		copiedCommand,
		showLicenseDetails,
		setShowLicenseDetails,
		purchaseForm,
		setPurchaseForm,
		isProcessingPayment,
		paymentResult,
		setPaymentResult,
		showLegalDialog,
		setShowLegalDialog,
		filmOpen,
		setFilmOpen,
		openFilm,
		legalTab,
		questionTab,
		setQuestionTab,
		trialSource,
		setTrialSource,
		handlePurchase,
		openTrial,
		openLegal,
		downloadRelease,
		copyServerCommand,
	} = useLighthousePage();

	// Structured data for SEO
	return (
		<div className="min-h-screen bg-background">
			<SEO {...LIGHTHOUSE_SEO} />
			<Navigation />

			{/* Hero: what it is, where it runs, what it connects to, and what it
			    costs, before anything else. Visitors evaluating a tool look for the
			    price early, so it is one click away. One download button (the
			    desktop app for the visitor's system; the rest is in Downloads), the
			    trial, a call for those not ready to install, and the forecast
			    itself, readable, with the film a click away. */}
			<section id="film" className="pt-32 pb-14 bg-gradient-subtle scroll-mt-24">
				<div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
					<div className="flex items-center justify-center gap-3 mb-6">
						<img
							src={lighthouseLogo}
							alt=""
							className="h-10 w-auto"
							width="40"
							height="40"
							loading="eager"
							fetchPriority="high"
						/>
						<span className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
							Lighthouse
						</span>
					</div>
					<h1 className="text-4xl md:text-6xl/none font-bold text-foreground tracking-tight leading-[1.08] mb-6">
						Know how likely your date is before you promise it
					</h1>
					<p className="text-lg md:text-xl/7 text-muted-foreground max-w-3xl mx-auto leading-relaxed mb-10">
						Flow metrics and Monte Carlo forecasts for one team or a whole
						portfolio. Lighthouse runs on your laptop or inside your network and
						connects to Jira Cloud and Data Center, Azure DevOps, Linear and
						ServiceNow.
					</p>

					<div className="mb-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
						<QuickDownloadBar source="lighthouse-hero" compact />
						<Button
							variant="outline"
							size="lg"
							className="rounded-full px-7"
							onClick={() => openTrial("lighthouse-hero")}
						>
							Try Premium free for 30 days
						</Button>
					</div>
					<div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-semibold mb-4">
						<a href="#lighthouse-premium" className="text-primary underline-offset-4 hover:underline">
							See pricing
						</a>
						<a href="#downloads" className="text-primary underline-offset-4 hover:underline">
							Server, Docker and all downloads
						</a>
						<a
							href={CALL_URL}
							onClick={() => trackEvent("Call link clicked", { source: "lighthouse-hero" })}
							className="text-primary underline-offset-4 hover:underline"
						>
							{CALL_LABEL}
						</a>
					</div>
					<p className="text-sm text-muted-foreground mb-12">
						Community is free for up to 3 teams and 1 portfolio. Self-Service is {prices.selfService} a year.
					</p>
					<ForecastShot
						onPlayFilm={isFilmAvailable() ? openFilm : undefined}
						filmSeconds={LIGHTHOUSE_FILM.durationSeconds}
					/>
				</div>
			</section>
			<FilmLightbox open={filmOpen} onOpenChange={setFilmOpen} />

			<LighthouseQuestions value={questionTab} onValueChange={setQuestionTab} />

			{/* Proof: live, unedited setup demo */}
			<section id="first-forecast" className="py-20 bg-gradient-subtle border-y border-border">
				<div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center mb-8">
						<span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary bg-accent px-4 py-1.5 rounded-full mb-5">
							Live demo, unedited
						</span>
						<h2 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight mb-4">
							From nothing to a forecast in under ten minutes
						</h2>
						<p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
							Gabor Bittera set out to bust the myth that probabilistic
							forecasting takes weeks to set up. He started a ten minute timer,
							downloaded Lighthouse, connected his Jira, and forecast his team's
							next ten items. Here are the final ninety seconds, with 1:25 still
							on the clock.
						</p>
					</div>

					<div className="rounded-2xl overflow-hidden border border-border shadow-medium bg-black">
						<video
							className="w-full block"
							controls
							preload="none"
							poster="/lighthouse-first-forecast-poster.jpg"
							aria-label="Live demo: setting up Lighthouse and running a first Monte Carlo forecast in under ten minutes"
							onPlay={() => trackEvent("Video play", { video: "first-forecast" })}
						>
							<source src="/lighthouse-first-forecast.mp4" type="video/mp4" />
							Your browser does not support the video tag.
						</video>
					</div>

					<p className="text-center text-sm text-muted-foreground mt-5">
						Clip from a Lighthouse Live session with Gabor Bittera, Scrum Master,
						May 2026. Shared with his permission.{" "}
						<a
							href="https://www.youtube.com/@LetPeopleWork/videos"
							target="_blank"
							rel="noopener noreferrer"
							className="text-primary hover:underline"
						>
							Watch full sessions on YouTube
						</a>
					</p>
				</div>
			</section>

			<RealityCheckSection />

			<WhereItRuns onOpenPrivacy={() => openLegal("privacy")} />

			{/* Testimonials Section */}
			<section id="lighthouse-testimonials" className="py-20 bg-background">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<LighthouseTestimonials />
				</div>
			</section>

			{/* Pricing Section — 3 tiers */}
			<section id="lighthouse-premium" className="py-24 md:py-32 bg-gradient-subtle">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center mb-16 md:mb-20">
						<span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-4 block">
							Pricing
						</span>
						<h2 className="text-4xl md:text-5xl/none font-bold text-foreground tracking-tight leading-[1.08] mb-6">
							Free for up to 3 teams
						</h2>
						<p className="text-lg md:text-xl/7 text-muted-foreground max-w-2xl mx-auto leading-relaxed">
							Every edition runs on your own systems. Self-Service lifts the Community limits and adds sign-in, rule-based deliveries and more. Enterprise adds priority support.
						</p>
					</div>

					{/* 3-tier card grid */}
					<div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 mb-16 md:mb-20 items-stretch">
						{/* Community */}
						<div className="flex flex-col rounded-3xl border border-border bg-background p-8 md:p-10">
							<div className="text-xs font-semibold uppercase tracking-[0.15em] text-primary mb-3">{TIERS.community.name}</div>
							<div className="flex items-baseline gap-2 mb-1">
								<div className="text-4xl md:text-5xl font-semibold text-foreground tracking-tight">{TIERS.community.price}</div>
							</div>
							<div className="text-sm text-muted-foreground mb-6">{TIERS.community.note}</div>
							<p className="text-base text-foreground/80 leading-relaxed mb-6">
								{TIERS.community.text}
							</p>
							<ul className="space-y-2.5 mb-8 flex-1 text-sm text-foreground/80">
								{tierBullets(TIERS.community.bullets)}
							</ul>
							<a
								href="#downloads"
								className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold text-sm bg-foreground/5 text-foreground hover:bg-foreground/10 transition-colors no-underline"
							>
								Download free
							</a>
						</div>

						{/* Self-Service — Recommended */}
						<div className="relative flex flex-col rounded-3xl border-2 border-primary/50 bg-background p-8 md:p-10 shadow-medium md:scale-[1.02] md:-translate-y-2">
							<span className="absolute -top-3 right-6 text-[11px] font-bold uppercase tracking-[0.15em] bg-primary text-primary-foreground px-3 py-1 rounded-full shadow-soft">
								Recommended
							</span>
							<div className="text-xs font-semibold uppercase tracking-[0.15em] text-primary mb-3">{TIERS.selfService.name}</div>
							<div className="flex items-baseline gap-2 mb-1">
								<div className="text-4xl md:text-5xl font-semibold text-foreground tracking-tight">{TIERS.selfService.price}</div>
								<div className="text-sm text-muted-foreground">/ year</div>
							</div>
								<div className="text-sm text-muted-foreground mb-6">{TIERS.selfService.note}</div>
							<p className="text-base text-foreground/80 leading-relaxed mb-6">
								{TIERS.selfService.text}
							</p>
							<ul className="space-y-2.5 mb-8 flex-1 text-sm text-foreground/80">
								{tierBullets(TIERS.selfService.bullets)}
							</ul>
							<a
								href="#lighthouse-license"
								className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold text-sm bg-primary text-primary-foreground hover:bg-primary-hover shadow-soft hover:shadow-medium transition-all hover:-translate-y-0.5 no-underline"
							>
								Get Self-Service <ArrowRight className="w-4 h-4" />
							</a>
							<button
								type="button"
								onClick={() => openTrial("pricing-card")}
								className="mt-3 text-sm font-medium text-primary underline underline-offset-4 hover:text-primary-hover"
							>
								or try it free for 30 days, without an account or a card
							</button>
						</div>

						{/* Enterprise */}
						<div className="flex flex-col rounded-3xl border border-border bg-background p-8 md:p-10">
							<div className="text-xs font-semibold uppercase tracking-[0.15em] text-primary mb-3">{TIERS.enterprise.name}</div>
							<div className="flex items-baseline gap-2 mb-1">
								<div className="text-4xl md:text-5xl font-semibold text-foreground tracking-tight">{TIERS.enterprise.price}</div>
								<div className="text-sm text-muted-foreground">/ year</div>
							</div>
								<div className="text-sm text-muted-foreground mb-6 mt-3">{TIERS.enterprise.note}</div>
							<p className="text-base text-foreground/80 leading-relaxed mb-6">
								{TIERS.enterprise.text}
							</p>
							<ul className="space-y-2.5 mb-8 flex-1 text-sm text-foreground/80">
								{tierBullets(TIERS.enterprise.bullets)}
							</ul>
														<a
								href="mailto:licensing@letpeople.work?subject=Lighthouse%20Enterprise%20enquiry"
								className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold text-sm border border-primary text-primary hover:bg-primary hover:text-primary-foreground transition-colors no-underline"
							>
								Talk to us
							</a>
						</div>
					</div>

					{/* No lock-in reassurance */}
					<p className="text-center text-sm md:text-base text-muted-foreground max-w-2xl mx-auto mb-16">
						In the app and the documentation, the paid features are called Premium. Self-Service and
						Enterprise both include all of them. If you stop paying, your data stays on your systems and
						Lighthouse goes back to the Community limits. We help you set it up for free, whatever edition you use.
					</p>

					{/* Full feature comparison: collapsed by default, because most
					    visitors decide on the three cards above. A native <details>
					    keeps the table in the page for search engines. */}
					<details id="feature-comparison" className="group bg-background rounded-2xl p-6 md:p-8 shadow-soft border border-border">
						<summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
							<span>
								<span className="block text-xl md:text-2xl font-bold text-foreground">Compare all features</span>
								<span className="block text-sm text-muted-foreground mt-1">
									The flow metrics and forecasts are in every edition. Paid editions add the features marked below.
								</span>
							</span>
							<ChevronDown className="h-6 w-6 shrink-0 text-primary transition-transform group-open:rotate-180" />
						</summary>
						<div className="mt-8">

						<FeatureComparisonTable />

						<div className="mt-6 p-4 bg-accent/20 rounded-lg">
							<p className="text-sm text-muted-foreground">
								<span className="font-semibold text-foreground">Note:</span> New paid-tier features may be introduced for Self-Service and Enterprise first, before being made available in the Community edition. Community customers stay on the same feature line and just get there a release or two later.
							</p>
						</div>
						</div>
					</details>
				</div>

					{/* Post-comparison trial CTA: whoever read this far is evaluating.
					    Anchored: the assessment's next-step CTA lands here. */}
					<div id="lighthouse-trial" className="text-center mt-12 scroll-mt-24">
						<p className="text-lg text-foreground font-medium mb-1">Easier to just try it?</p>
						<p className="text-sm text-muted-foreground mb-5">We&apos;ll email you a 30-day Premium license for the Self-Service edition. You don&apos;t sign up, we don&apos;t ask for a card, and after 30 days it expires on its own.</p>
						<Button
							variant="outline"
							onClick={() => openTrial("comparison")}
						>
							Try Premium free for 30 days
						</Button>
					</div>
			</section>

			{/* Buying right below the prices: the form used to sit five screens
			    further down, after the FAQ and the downloads. */}
			<section id="lighthouse-license" className="py-24 md:py-32 bg-background">
				<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center mb-12">
						<span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary mb-4 block">
							Get a license
						</span>
						<h2 className="text-4xl md:text-5xl/none font-bold text-foreground tracking-tight leading-[1.08] mb-6">
							Buy Self-Service, or talk to us about Enterprise
						</h2>
						<p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
							You can move from one edition to the other later. Just write to us.
						</p>
					</div>

					<Card className="border-0 shadow-medium hover:shadow-glow transition-all duration-300">
						<CardContent className="p-12">
							<div className="grid lg:grid-cols-2 gap-12 items-start">
								{/* License Info */}
								<div>
									<div className="w-20 h-20 bg-gradient-primary rounded-full flex items-center justify-center mb-6">
										<Shield className="h-10 w-10 text-white" />
									</div>
									<h3 className="text-2xl font-bold text-foreground mb-2">
										Self-Service License
									</h3>
									<p className="text-sm text-primary font-semibold mb-4">Annual · Self-hosted</p>
									<p className="text-muted-foreground mb-4">
										Everything in the Self-Service column above. Fill in your details and you'll have your license in minutes.
									</p>
									<div className="text-sm text-muted-foreground mb-6">
										<p className="mb-2">Or write to licensing@letpeople.work if you:</p>
										<ul className="space-y-1 ml-4">
											<li>• Want a trial license</li>
											<li>• Need a custom invoice or PO process</li>
											<li>• Want to talk Enterprise terms instead</li>
										</ul>
									</div>

									<div className="mb-6">
										<div className="flex items-baseline gap-3">
											<div className="text-4xl font-bold text-foreground">
												{prices.selfService}
											</div>
											<div className="text-lg text-muted-foreground">/ year</div>
										</div>
									</div>

									{/* License Details Collapsible */}
									<LicenseDetails
										showLicenseDetails={showLicenseDetails}
										setShowLicenseDetails={setShowLicenseDetails}
										openLegal={openLegal}
									/>
								</div>

								{/* Purchase Form */}
								<PurchaseForm
									purchaseForm={purchaseForm}
									setPurchaseForm={setPurchaseForm}
									isProcessingPayment={isProcessingPayment}
									handlePurchase={handlePurchase}
								/>
							</div>
						</CardContent>
					</Card>

					{/* Enterprise enquiry card */}
					<div className="mt-8 rounded-3xl border-2 border-primary/30 bg-linear-to-br from-white to-accent/30 p-8 md:p-12 relative overflow-hidden">
						<div className="absolute -top-20 -right-20 w-60 h-60 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
						<div className="relative grid lg:grid-cols-2 gap-10 items-center">
							<div>
								<span className="text-xs font-semibold uppercase tracking-[0.15em] text-primary mb-3 block">
									Enterprise
								</span>
								<h3 className="text-3xl md:text-4xl/10 font-bold text-foreground tracking-tight leading-tight mb-4">
										Want priority support?
								</h3>
								<p className="text-base md:text-lg/7 text-muted-foreground leading-relaxed mb-2">
									Enterprise gives you the same product as Self-Service, plus a prioritised support queue, a 24h acknowledgement on async requests, and onboarding calls.
								</p>
							</div>
							<div className="flex flex-col gap-4">
								<div className="flex items-baseline gap-3">
									<div className="text-4xl md:text-5xl font-semibold text-foreground tracking-tight">{prices.enterprise}</div>
									<div className="text-base text-muted-foreground">/ year</div>
								</div>
								<a
									href="mailto:licensing@letpeople.work?subject=Lighthouse%20Enterprise%20enquiry"
									className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full font-semibold text-sm md:text-base bg-primary text-primary-foreground hover:bg-primary-hover shadow-soft hover:shadow-medium transition-all hover:-translate-y-0.5 no-underline self-start"
								>
									Talk to us <ArrowRight className="w-4 h-4" />
								</a>
								<p className="text-xs text-muted-foreground">
									Reply within one working day. We'll set up a short call to scope the agreement and onboarding.
								</p>
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Pitch deck right after pricing: the person evaluating often has to convince someone who decides. */}
			<section id="lighthouse-convince" className="py-12 bg-gradient-card">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center mb-6">
						<h3 className="text-2xl font-semibold text-foreground">
							Need to convince someone who decides?
						</h3>
						<p className="text-muted-foreground mt-2 max-w-2xl mx-auto">
							A short deck for your manager or steering committee. It covers
							what Lighthouse does and what it costs.
						</p>
						<div className="mt-4">
							<a
								href="/Lighthouse_Pitch_Deck.pdf"
									onClick={() => trackDownload({ edition: "pitch-deck", format: "pdf", source: "convince" })}
										data-skip-autotrack
								className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-white hover:opacity-90 transition-opacity"
								target="_blank"
								rel="noopener noreferrer"
							>
								<Download className="h-4 w-4" />
								Pitch Deck (PDF)
							</a>
						</div>
					</div>
				</div>
			</section>

			{/* Downloads */}
			<section id="downloads" className="py-20 bg-background">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center mb-12">
						<h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
							Downloads
						</h2>
						{latestVersion && (
							<p className="text-sm font-medium text-primary">
								Latest: {latestVersion}
							</p>
						)}
					</div>

					<DownloadCards
						copiedCommand={copiedCommand}
						downloadRelease={downloadRelease}
						copyServerCommand={copyServerCommand}
					/>

					{latestVersion && (
						<p className="text-center text-xs text-muted-foreground mt-8">
							<a
								href={LIGHTHOUSE_GITHUB_RELEASES_URL}
								target="_blank"
								rel="noopener noreferrer"
								className="underline underline-offset-4 hover:text-foreground"
							>
								View all releases on GitHub
							</a>
						</p>
					)}

					<CeConformityNote />

					{/* Free onboarding offer */}
					<div className="max-w-3xl mx-auto mt-12 rounded-2xl border border-primary/20 bg-accent/40 p-8 text-center">
						<h3 className="text-xl font-bold text-foreground mb-3">
							Want help setting it up?
						</h3>
						<p className="text-muted-foreground leading-relaxed mb-6">
							We&apos;ll set it up with you for free, on any edition. That includes
							connecting your tracker and a first walkthrough with your team.
						</p>
						<a
							href="mailto:contact@letpeople.work?subject=Lighthouse%20onboarding"
							onClick={() => trackEvent("Onboarding enquiry", { source: "downloads-section" })}
							className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-semibold text-sm px-7 py-3.5 rounded-full shadow-soft hover:shadow-medium hover:bg-primary-hover transition-all duration-200 hover:-translate-y-0.5 no-underline"
						>
							Get free onboarding
						</a>
					</div>
				</div>
			</section>

			{/* FAQ: objections, after the downloads for those still deciding */}
			<FAQSection />

			{/* See-it-for-yourself: demo / walkthrough / community */}
			<LighthouseLearnMore />

			{/* AI Integration Section */}
			<section id="lighthouse-ai" className="py-20 bg-gradient-hero">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="text-center mb-16">
						<span className="text-xs font-semibold uppercase tracking-[0.15em] text-primary-foreground/60 mb-4 block">
							AI Integration
						</span>
						<h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-6">
							Connect your AI assistant
						</h2>
						<p className="text-xl text-primary-foreground/80 max-w-3xl mx-auto leading-relaxed">
							Lighthouse exposes your flow data through three integration points.
							Pick the one that fits your setup. Works with any AI that
							supports tool calling. No vendor lock-in.
						</p>
					</div>

					{/* Three method cards */}
					<div className="grid md:grid-cols-3 gap-6 mb-16">
						<div className="rounded-xl bg-white/10 border border-white/20 p-6">
							<div className="text-xs font-bold uppercase tracking-wider text-green-300 mb-3">
								CLI
							</div>
							<h3 className="text-lg font-semibold text-primary-foreground mb-2">
								Shell & Scripts
							</h3>
							<p className="text-primary-foreground/70 text-sm leading-relaxed mb-4">
								Use the Lighthouse CLI in shell scripts, CI jobs, or any
								terminal-capable agent. Outputs JSON for easy integration with
								existing pipelines.
							</p>
							<code className="block text-xs bg-black/30 text-green-300 rounded-lg px-3 py-2 font-mono">
								npm install -g @letpeoplework/lighthouse-cli
							</code>
						</div>

						<div className="rounded-xl bg-white/15 border border-white/30 p-6 ring-1 ring-white/20">
							<div className="text-xs font-bold uppercase tracking-wider text-green-300 mb-3">
								MCP stdio · Most Popular
							</div>
							<h3 className="text-lg font-semibold text-primary-foreground mb-2">
								Local AI Clients
							</h3>
							<p className="text-primary-foreground/70 text-sm leading-relaxed mb-4">
								Connect VS Code, GitHub Copilot, Claude Code, or any local AI
								tool via the MCP stdio package. Or drop the{" "}
								<span className="text-green-300 font-mono">.mcpb</span> bundle
								directly into your client, no npm required.
							</p>
							<code className="block text-xs bg-black/30 text-green-300 rounded-lg px-3 py-2 font-mono">
								@letpeoplework/lighthouse-mcp-stdio
							</code>
						</div>

						<div className="rounded-xl bg-white/10 border border-white/20 p-6">
							<div className="text-xs font-bold uppercase tracking-wider text-green-300 mb-3">
								MCP HTTP
							</div>
							<h3 className="text-lg font-semibold text-primary-foreground mb-2">
								Shared & Hosted
							</h3>
							<p className="text-primary-foreground/70 text-sm leading-relaxed mb-4">
								Run the HTTP server for shared team setups, container
								deployments, or remote development environments. Exposes a
								standard <span className="text-green-300 font-mono">/mcp</span>{" "}
								endpoint.
							</p>
							<code className="block text-xs bg-black/30 text-green-300 rounded-lg px-3 py-2 font-mono">
								@letpeoplework/lighthouse-mcp-http
							</code>
						</div>
					</div>

					{/* Config example + downloads */}
					<div className="grid lg:grid-cols-2 gap-10 mb-16">
						{/* VS Code config snippet + MCPB bundle */}
						<div className="space-y-4">
						<div className="rounded-xl bg-black/40 border border-white/20 overflow-hidden">
							<div className="flex items-center gap-2 px-4 py-3 bg-black/30 border-b border-white/10">
								<div className="w-3 h-3 rounded-full bg-red-400/60" />
								<div className="w-3 h-3 rounded-full bg-yellow-400/60" />
								<div className="w-3 h-3 rounded-full bg-green-400/60" />
								<span className="text-xs text-white/40 ml-2 font-mono">
									.vscode/mcp.json
								</span>
							</div>
							<pre className="p-5 text-xs text-green-300 font-mono leading-relaxed overflow-x-auto">{MCP_CONFIG_EXAMPLE}</pre>
						</div>

							<div className="rounded-xl bg-white/10 border border-white/20 p-6">
								<h4 className="text-sm font-semibold text-primary-foreground mb-1">
									MCPB Bundle
								</h4>
								<p className="text-primary-foreground/70 text-sm leading-relaxed mb-4">
									A single-file bundle for clients that support the MCPB format.
									No npm install, no configuration. Just drop it in and connect.
								</p>
								<a
									href="https://github.com/LetPeopleWork/lighthouse-clients/releases/latest/download/lighthouse-mcp-stdio.mcpb"
										onClick={() => trackDownload({ edition: "ai-mcpb", format: "mcpb", source: "ai-integration" })}
										data-skip-autotrack
									className="inline-flex items-center gap-2 text-sm font-medium text-green-300 hover:text-green-200 transition-colors"
								>
									Download lighthouse-mcp-stdio.mcpb
									<ArrowRight className="w-4 h-4" />
								</a>
							</div>
						</div>

						{/* Agent skills */}
						<div>
							<div className="h-full rounded-xl bg-white/10 border border-white/20 p-6">
								<h4 className="text-sm font-semibold text-primary-foreground mb-1">
									Agent Skills
								</h4>
								<p className="text-primary-foreground/70 text-sm leading-relaxed mb-3">
									Teach your AI agent to work with Lighthouse. Drop them into
									Claude Code, VS Code, or any skill-compatible agent.
								</p>
								<p className="text-primary-foreground/70 text-sm leading-relaxed mb-5">
									Use Claude Code or VS Code with GitHub Copilot, or another
									assistant that supports the MCP Skills extension? Connect the
									Lighthouse MCP server and all skills come with it, always
									matching your server version. For other assistants, download
									the zips below.
								</p>
								<ul className="space-y-5">
									{agentSkills.map((skill) => (
										<li key={skill.zip}>
											<div className="flex items-center gap-2 mb-1">
												<span className="text-sm font-semibold text-primary-foreground">
													{skill.name}
												</span>
												{!skill.released && (
													<span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-primary-foreground/80 border border-white/30 rounded-full px-2 py-0.5">
														Coming soon
													</span>
												)}
											</div>
											<p className="text-primary-foreground/70 text-sm leading-relaxed">
												{skill.description}
											</p>
											{skill.released && (
												<a
													href={`https://github.com/LetPeopleWork/lighthouse-clients/releases/latest/download/${skill.zip}`}
													onClick={() => trackDownload({ edition: skill.edition, format: "zip", source: "ai-integration" })}
													data-skip-autotrack
													className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-green-300 hover:text-green-200 transition-colors"
												>
													Download {skill.zip}
													<ArrowRight className="w-4 h-4" />
												</a>
											)}
										</li>
									))}
								</ul>
							</div>

						</div>
					</div>

					<div className="text-center">
						<a
							href="https://docs.lighthouse.letpeople.work/aiintegration.html"
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-2 bg-white text-primary font-semibold px-6 py-3 rounded-lg hover:bg-white/90 transition-all duration-200 hover:-translate-y-0.5 no-underline"
						>
							Full setup guide
							<ArrowRight className="w-4 h-4" />
						</a>
					</div>
				</div>
			</section>

			{/* Recently shipped / what's new */}
			<LighthouseWhatsNew />

			{/* Payment Result Dialog */}
			<PaymentResultDialog
				result={paymentResult}
				onClose={() => setPaymentResult({ ...paymentResult, show: false })}
			/>

			{/* Legal Information Dialog */}
			<TrialRequestDialog
				open={trialSource !== null}
				onOpenChange={(open) => { if (!open) setTrialSource(null); }}
				source={trialSource ?? "pricing-card"}
			/>

			<LegalInfoDialog
				open={showLegalDialog}
				onOpenChange={setShowLegalDialog}
				defaultTab={legalTab}
			/>
		</div>
	);
};

export default Lighthouse;
