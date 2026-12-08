import { useRef, useState } from "react";
import QuickDownloadBar from "@/components/QuickDownloadBar";
import LighthouseTestimonials from "@/components/LighthouseTestimonials";
import { testimonials } from "@/content/testimonials";
import Grain from "@/features/beam/Grain";
import PageHero, { HeroMark } from "@/features/beam/PageHero";
import { BEAM, BUTTON_PINE, DEEP, MIST, NIGHT_DOWN, PAPER, PILL_OUTLINE, glow, gradientText } from "@/features/beam/light";
import { LIGHTHOUSE_FILM, isFilmAvailable } from "@/features/film/lighthouseFilm";
import ForecastShot from "@/features/lighthouse-page/ForecastShot";
import { PRICE_LINE } from "@/features/lighthouse-page/pageData";
import { CALL_LABEL, CALL_URL } from "@/lib/contact";
import { trackEvent } from "@/lib/plausible";

// Lighthouse page B, upper half: the first screen, the forecast itself, the
// unedited demo and what teams say. The words are those of page A
// (src/pages/Lighthouse.tsx), word for word.

interface TrialProps {
  onTrial: (source: string) => void;
}

// ---- First screen: what it is, where it runs, what it connects to, the price
export const HeroLb = ({ onTrial }: TrialProps) => (
  <PageHero
    sceneId="lhb"
    testId="lighthouse-b-hero"
    titleUnits={92}
    title={
      <>
        Know how likely <br />
        your date is <br />
        before you <br />
        <HeroMark>promise it</HeroMark>
      </>
    }
  >
    <p className="hb-hero-sub">
      Flow metrics and Monte Carlo forecasts for one team or a whole portfolio. Lighthouse runs on your laptop or inside your network and connects to Jira Cloud and Data Center, Azure DevOps, Linear and ServiceNow.
    </p>

    {/* The trial is the button and the free download is the second action, as
        on home page B (Peter, 8 Dec 2026: "trial first"): the trial shows the
        paid features and gives us an address to write to; a download gives no
        address. Page A has the opposite order. The download is one button (the
        desktop app for the visitor's system; the rest is in Downloads). Then
        three quiet links. */}
    <div className="hb-hero-cta">
      <button type="button" className="hb-pill" style={BUTTON_PINE} onClick={() => onTrial("lighthouse-hero")}>
        Try Premium free for 30 days
      </button>
      <span className="hb-download">
        <QuickDownloadBar source="lighthouse-hero" compact />
      </span>
    </div>
    <div className="hb-hero-links">
      <a href="#lighthouse-premium" className="hb-link" style={{ color: DEEP }}>
        See pricing
      </a>
      <a href="#downloads" className="hb-link" style={{ color: DEEP }}>
        Server, Docker and all downloads
      </a>
      <a
        href={CALL_URL}
        onClick={() => trackEvent("Call link clicked", { source: "lighthouse-hero" })}
        className="hb-link"
        style={{ color: DEEP }}
      >
        {CALL_LABEL}
      </a>
    </div>

    <p className="hb-hero-note">{PRICE_LINE}</p>
  </PageHero>
);

// ---- The forecast itself, readable, with the film a click away -------------
// On page A this picture closes the first screen. Here the lighthouse has that
// place, so the picture is the next thing the visitor sees.
export const ShotSection = ({ onPlayFilm }: { onPlayFilm: () => void }) => (
  <section id="film" aria-label="A forecast in Lighthouse" className="relative overflow-hidden" data-testid="lighthouse-b-shot">
    <div
      aria-hidden="true"
      className="absolute left-1/2 top-0 hidden h-[640px] w-[1100px] -translate-x-1/2 md:block"
      style={{ background: glow("50% 46%", "520px 300px", "157,194,187", 0.6) }}
    />
    <div className="hb-wrap beam-legacy hb-forecast-shot relative pb-16 pt-10 lg:pb-[104px] lg:pt-[76px]">
      <ForecastShot onPlayFilm={isFilmAvailable() ? onPlayFilm : undefined} filmSeconds={LIGHTHOUSE_FILM.durationSeconds} />
    </div>
  </section>
);

// ---- Proof: the live, unedited setup demo ----------------------------------
export const FirstForecastBand = () => (
  <section
    id="first-forecast"
    aria-labelledby="lb-first"
    className="hb-night hb-night-rise"
    style={{ background: `${glow("100% 0%", "760px 560px", "74,132,112", 0.55)}, ${NIGHT_DOWN}` }}
    data-testid="lighthouse-b-first"
  >
    <Grain id="lb-grain-first" />
    <div className="hb-wrap relative pb-20 pt-[calc(var(--slant)+64px)] lg:pb-[120px] lg:pt-[calc(var(--slant)+110px)]">
      <p className="hb-eyebrow" style={{ color: BEAM }}>
        Live demo, unedited
      </p>
      <h2 id="lb-first" className="hb-display hb-h2 mt-3">
        From nothing to a forecast <br className="hidden md:inline" />
        <span className="inline-block" style={gradientText(`linear-gradient(90deg, ${PAPER} 0%, ${BEAM} 100%)`)}>
          in under ten minutes
        </span>
      </h2>
      <p className="m-0 mt-8 max-w-[760px] text-lg leading-[1.55]" style={{ color: MIST }}>
        Gabor Bittera set out to bust the myth that probabilistic forecasting takes weeks to set up. He started a ten minute timer, downloaded Lighthouse, connected his Jira, and forecast his team's next ten items. Here are the final ninety seconds, with 1:25 still on the clock.
      </p>

      <figure className="m-0 mt-12 lg:mt-16">
        <div
          className="overflow-hidden rounded-[18px] bg-black"
          style={{
            border: "1px solid rgba(157,194,187,0.35)",
            boxShadow: "0 0 0 8px rgba(157,194,187,0.12), 0 44px 80px -36px rgba(0,0,0,0.85)",
          }}
        >
          <video
            className="block w-full"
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
        <figcaption className="mt-5 text-sm leading-[1.5]" style={{ color: MIST }}>
          Clip from a Lighthouse Live session with Gabor Bittera, Scrum Master, May 2026. Shared with his permission.{" "}
          <a
            href="https://www.youtube.com/@LetPeopleWork/videos"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline underline-offset-4"
            style={{ color: PAPER }}
          >
            Watch full sessions on YouTube
          </a>
        </figcaption>
      </figure>
    </div>
  </section>
);

// ---- What teams say: every quote in full, as on page A ----------------------
// On a phone the first three show and a button brings the rest (the rule is
// in beam.css). The button is not there from 768 px, where all quotes show.
const QUOTES_ON_A_PHONE = 3;

export const TestimonialsLb = () => {
  const [showAll, setShowAll] = useState(false);
  const section = useRef<HTMLElement>(null);
  const more = testimonials.length > QUOTES_ON_A_PHONE && !showAll;

  return (
    <section id="lighthouse-testimonials" ref={section} tabIndex={-1} className="beam-legacy outline-none" data-testid="lighthouse-b-testimonials">
      <div className={`hb-wrap pb-20 pt-16 lg:pb-[104px] lg:pt-[84px] ${more ? "hb-quotes-short" : ""}`}>
        <LighthouseTestimonials />
        {more && (
          <p className="m-0 mt-7 text-center md:hidden">
            <button
              type="button"
              className="hb-pill text-base"
              style={PILL_OUTLINE}
              onClick={() => {
                setShowAll(true);
                // The button goes away; the focus stays in this section.
                section.current?.focus({ preventScroll: true });
              }}
            >
              Show all {testimonials.length} quotes
            </button>
          </p>
        )}
      </div>
    </section>
  );
};
