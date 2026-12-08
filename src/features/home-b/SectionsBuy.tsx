import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import PeterImage from "@/assets/Peter.png";
import BenjiImage from "@/assets/Benji.png";
import foundersData from "@/content/founders.json";
import { friends } from "@/content/friends";
import { CALL_LABEL, CALL_URL } from "@/lib/contact";
import { prices } from "@/lib/pricing";
import { trackEvent } from "@/lib/plausible";
import Grain from "@/features/beam/Grain";
import {
  BEAM,
  BUTTON_LIGHT,
  CARD_LIGHT,
  DEEP,
  LIT_CARD,
  MIST,
  NIGHT_UP,
  PAPER,
  PAPER_DOWN,
  PAPER_UP,
  PILL_OUTLINE,
  PILL_OUTLINE_NIGHT,
  PINE,
  WARM,
  glow,
  gradientText,
} from "@/features/beam/light";
import { ANSWERS, FORWARD_URL, FOUNDER_LINES, LICENSING_MAIL, SIGN_OFF_ID } from "./copy";

// Home page B, lower half: the price, the answers for the person who signs,
// AI assistants, the founders, and the closing offer. The reader here is the
// person with the budget (Peter, 7 Dec 2026: the page must sell licenses).

interface TrialProps {
  onTrial: (source: string) => void;
}

// ---- Price: the edition to sell is the lit card ----------------------------
interface TierProps {
  name: string;
  price: string;
  note: string;
  text: string;
  lit?: boolean;
  children: ReactNode;
}

const Tier = ({ name, price, note, text, lit = false, children }: TierProps) => (
  <div
    className={`relative flex flex-col overflow-hidden rounded-[28px] px-[34px] ${lit ? "py-[34px] lg:py-[46px]" : "py-[34px]"}`}
    style={lit ? LIT_CARD : CARD_LIGHT}
    data-testid={`home-b-tier-${name.toLowerCase()}`}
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
      {name}
    </h3>
    <p className="hb-display hb-caps m-0 mt-3.5 text-[clamp(52px,5.3vw,68px)] leading-none">
      {lit ? <span style={gradientText(`linear-gradient(100deg, #dfeae5 0%, #ffffff 55%, ${WARM} 100%)`)}>{price}</span> : price}
    </p>
    <p className="m-0 mt-2 text-sm leading-[1.4]" style={{ color: lit ? MIST : "#2b302d" }}>
      {note}
    </p>
    <p className="m-0 mt-[18px] text-[17px] leading-normal">{text}</p>
    <div className="mt-7 flex flex-col items-start">{children}</div>
  </div>
);

const pricingClick = (edition: string) => () => trackEvent("Home pricing click", { edition });

export const PricingB = ({ onTrial }: TrialProps) => (
  <section id="pricing" aria-labelledby="hb-pricing" style={{ background: PAPER_DOWN }} data-testid="home-b-pricing">
    <div className="hb-wrap pb-20 pt-16 lg:pb-24 lg:pt-[84px]">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        Pricing
      </p>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_376px]">
        <h2 id="hb-pricing" className="hb-display hb-h2">
          Free for up to 3 teams
        </h2>
        <p className="m-0 text-[17px] leading-[1.55] text-[#1f2422] lg:-mt-3">
          Every edition runs on your own systems. Self-Service lifts the Community limits and adds sign-in, rule-based deliveries and more. Enterprise adds priority support.
        </p>
      </div>

      <div className="mt-12 grid gap-5 lg:mt-[72px] lg:grid-cols-3 lg:items-center">
        <Tier name="Community" price="Free" note="Free, with no time limit." text="Everything you need to forecast and see your flow, up to a few teams.">
          <Link to="/lighthouse#downloads" className="hb-pill text-base" style={PILL_OUTLINE} onClick={pricingClick("community")}>
            Download free
          </Link>
        </Tier>
        <Tier
          lit
          name="Self-Service"
          price={prices.selfService}
          note="/ year · Annual license. Self-hosted."
          text="Everything Lighthouse can do, for as many teams as you have."
        >
          <Link to="/lighthouse#lighthouse-license" className="hb-pill group text-base" style={BUTTON_LIGHT} onClick={pricingClick("self-service")}>
            Get Self-Service
            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="mt-1.5 flex min-h-11 items-center text-left text-sm font-medium leading-[1.4] underline underline-offset-4"
            style={{ color: PAPER }}
            onClick={() => onTrial("home-pricing")}
          >
            or try it free for 30 days, without an account or a card
          </button>
        </Tier>
        <Tier
          name="Enterprise"
          price={prices.enterprise}
          note="/ year · For teams that want priority."
          text="Everything in Self-Service, plus a faster line to us when you need help."
        >
          <a
            href={`mailto:${LICENSING_MAIL}?subject=Lighthouse%20Enterprise%20enquiry`}
            className="hb-pill text-base"
            style={PILL_OUTLINE}
            onClick={pricingClick("enterprise")}
          >
            Talk to us
          </a>
        </Tier>
      </div>
    </div>
  </section>
);

// ---- For whoever signs it off (the four answers from the budget page) ------
export const SignOffB = () => (
  <section id={SIGN_OFF_ID} aria-labelledby="hb-signoff" style={{ background: PAPER_UP }} data-testid="home-b-signoff">
    <div className="hb-wrap grid gap-10 pb-20 pt-16 lg:grid-cols-[400fr_684fr] lg:gap-[84px] lg:pb-[104px] lg:pt-[92px]">
      <div>
        <h2 id="hb-signoff" className="hb-display hb-h2">
          For whoever <br />
          signs it off
        </h2>
        <p className="m-0 mt-6 max-w-[400px] text-lg leading-[1.55] text-[#1f2422]">
          Four answers, so you don't have to read the whole product page.
        </p>
        {/* data-skip-autotrack: the draft has no address of ours, so the general
            mail-link counter would send an empty row. As on /budget. */}
        <a
          href={FORWARD_URL}
          data-skip-autotrack
          className="hb-pill mt-7 py-3 text-center text-base"
          style={PILL_OUTLINE}
          onClick={() => trackEvent("Home sign-off", { action: "forward" })}
        >
          Send this page to whoever holds the budget
        </a>
        <p className="m-0 mt-4 max-w-[400px] text-sm leading-[1.45] text-[#2b302d]">
          Opens an email draft in your own mail program. You choose who gets it.
        </p>
      </div>
      <dl className="m-0 grid gap-5 sm:grid-cols-2">
        {ANSWERS.map((item) => (
          <div key={item.question} className="rounded-[22px] px-7 py-[26px]" style={{ ...CARD_LIGHT, boxShadow: "0 24px 50px -40px rgba(47,86,71,0.5)" }}>
            <dt className="text-xl font-bold leading-tight">{item.question}</dt>
            <dd className="m-0 mt-2 text-base leading-normal text-[#2b302d]">
              {item.answer}
              {"mail" in item && (
                <>
                  {" "}
                  <a
                    href={`mailto:${item.mail}?subject=${encodeURIComponent("Lighthouse Self-Service")}`}
                    className="font-semibold underline underline-offset-4"
                    style={{ color: DEEP }}
                  >
                    {item.mail}
                  </a>
                  .
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  </section>
);

// ---- AI assistants: one quiet band -----------------------------------------
export const AiBandB = () => (
  <section aria-labelledby="hb-ai" style={{ background: PAPER_DOWN }}>
    <div className="hb-wrap pb-12 pt-6">
      <div
        className="overflow-hidden rounded-[28px] px-7 py-8 lg:grid lg:grid-cols-[1fr_368px] lg:items-center lg:gap-10 lg:px-10 lg:py-9"
        style={{
          ...CARD_LIGHT,
          background: `${glow("100% 0%", "520px 300px", "157,194,187", 0.65)}, linear-gradient(140deg, #ffffff 0%, #eef1ea 100%)`,
        }}
      >
        <div>
          <p className="hb-eyebrow" style={{ color: PINE }}>
            AI assistants
          </p>
          <h2 id="hb-ai" className="hb-display m-0 mt-3 text-[clamp(30px,3.44vw,44px)] leading-[1.04]">
            Ask your AI assistant about your flow
          </h2>
        </div>
        <div className="mt-5 lg:mt-0">
          <p className="m-0 text-base leading-normal text-[#2b302d]">
            Lighthouse has an MCP server. Connect Claude, Copilot or any other assistant that can call tools.
          </p>
          <a
            href="https://docs.lighthouse.letpeople.work/aiintegration.html"
            target="_blank"
            rel="noopener noreferrer"
            className="hb-link mt-1 text-base"
            style={{ color: DEEP }}
          >
            How to connect
            <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  </section>
);

// ---- Who builds this, with faces: a buyer wants to see who is behind it -----
const PHOTOS: Record<string, string> = { "Peter.png": PeterImage, "Benji.png": BenjiImage };

export const FoundersB = () => (
  <section id="about" aria-labelledby="hb-founders" style={{ background: `linear-gradient(180deg, #ebe8dd 0%, ${PAPER} 60%)` }}>
    <div className="hb-wrap pb-16 pt-[52px] lg:pb-24">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        Who builds this
      </p>
      <h2 id="hb-founders" className="hb-display m-0 mt-3 text-[clamp(34px,4.69vw,60px)] leading-none">
        The practitioners behind the tools
      </h2>
      <div className="mt-12 grid gap-10 lg:grid-cols-[540fr_564fr] lg:gap-16">
        {foundersData.map((founder) => {
          const own = FOUNDER_LINES[founder.photo];
          return (
            <figure key={founder.name} className="m-0 flex items-start gap-6 sm:gap-7">
              <div className="hb-face" style={{ transform: `rotate(${own?.tilt ?? 0}deg)` }}>
                <img
                  src={PHOTOS[founder.photo]}
                  alt={founder.alt}
                  width={112}
                  height={112}
                  loading="lazy"
                  style={{ objectPosition: own?.position }}
                />
              </div>
              <div className="hb-name-box min-w-0 flex-1">
                {own && <blockquote className="m-0 text-[clamp(19px,1.72vw,22px)] font-semibold leading-[1.35]">“{own.line}”</blockquote>}
                <figcaption className="mt-3.5">
                  <span className="hb-display hb-name block leading-[1.1]">{founder.name}</span>
                  <span className="mt-1 block text-sm leading-[1.4] text-[#2b302d]">{founder.role}</span>
                </figcaption>
              </div>
            </figure>
          );
        })}
      </div>
    </div>
  </section>
);

// ---- Friends: the partners we recommend -------------------------------------
// The same partners and the same words as on page A (src/content/friends.json).
// Each logo sits on a white tile, because the logos bring their own colours.
export const FriendsB = () => (
  <section id="friends" aria-labelledby="hb-friends" style={{ background: PAPER }} data-testid="home-b-friends">
    <div className="hb-wrap pb-24 lg:pb-[150px]">
      <div className="grid gap-5 lg:grid-cols-[540fr_564fr] lg:items-end lg:gap-16">
        <div>
          <p className="hb-eyebrow" style={{ color: PINE }}>
            Friends of LetPeopleWork
          </p>
          <h2 id="hb-friends" className="hb-display m-0 mt-3 text-[clamp(34px,4.69vw,60px)] leading-none">
            People we like to work with
          </h2>
        </div>
        <p className="m-0 text-[17px] leading-[1.55] text-[#1f2422]">
          Our friends are partners we know, trust and enjoy working with. We have shared workshops, classes and ideas with them, and we recommend them without hesitation. If one of them fits what you need, reach out and say hi from us.
        </p>
      </div>
      <ul className="m-0 mt-12 grid list-none gap-5 p-0 md:grid-cols-3">
        {friends.map((friend) => (
          <li
            key={friend.name}
            className="flex flex-col rounded-[22px] px-7 pb-4 pt-7"
            style={{ ...CARD_LIGHT, boxShadow: "0 24px 50px -40px rgba(47,86,71,0.5)" }}
          >
            <div className="flex h-24 items-center justify-center rounded-2xl bg-white p-4" style={{ border: "1px solid rgba(47,86,71,0.12)" }}>
              <img src={friend.image} alt={friend.alt} className="max-h-16 max-w-[60%] object-contain" loading="lazy" />
            </div>
            <h3 className="hb-display m-0 mt-6 text-2xl leading-[1.1]">{friend.name}</h3>
            <p className="hb-eyebrow mt-2.5" style={{ color: PINE, fontSize: 12 }}>
              {friend.location}
            </p>
            <p className="m-0 mb-2 mt-4 text-base leading-normal text-[#2b302d]">{friend.description}</p>
            <a
              href={friend.link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="hb-link mt-auto self-start text-base"
              style={{ color: DEEP }}
            >
              {friend.link.label}
              <ArrowUpRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

// ---- Closing offer ----------------------------------------------------------
export const ClosingB = ({ onTrial }: TrialProps) => (
  <section
    id="get-started"
    aria-labelledby="hb-closing"
    className="hb-night hb-night-fall"
    style={{
      background: `${glow("50% 34%", "780px 540px", "74,132,112", 0.6)}, ${NIGHT_UP}`,
    }}
    data-testid="home-b-closing"
  >
    <Grain id="hb-grain-closing" />
    <div className="hb-wrap relative pb-20 pt-[calc(var(--slant)+64px)] text-center lg:pb-24 lg:pt-[calc(var(--slant)+98px)]">
      <h2 id="hb-closing" className="hb-display m-0 text-[clamp(44px,7.5vw,96px)] leading-[0.98]">
        Try it on your own <br />
        <span className="inline-block" style={gradientText(`linear-gradient(90deg, ${BEAM} 0%, ${WARM} 50%, ${BEAM} 100%)`)}>
          team's data
        </span>
      </h2>
      <p className="mx-auto mb-0 mt-8 max-w-[640px] text-lg leading-[1.55]" style={{ color: MIST }}>
        Point the free Community edition at your own Jira or Azure DevOps and look at your forecast before you decide anything. Want to try everything? We'll email you a 30-day Premium license. You don't sign up, and we don't ask for a card.
      </p>
      <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
        <Link to="/lighthouse#downloads" className="hb-pill group" style={BUTTON_LIGHT}>
          Get Lighthouse free
          <ArrowRight className="ml-2 h-[18px] w-[18px] transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </Link>
        <button
          type="button"
          className="hb-pill"
          style={PILL_OUTLINE_NIGHT}
          onClick={() => onTrial("home-closing")}
        >
          Try Premium free for 30 days
        </button>
      </div>
      {/* The link is a block of its own with room above and below: 45 px to
          hit on a phone, and it does not break in the middle. */}
      <p className="m-0 mt-5 text-sm leading-[1.5]" style={{ color: MIST }}>
        Rather talk it through first?{" "}
        <a
          href={CALL_URL}
          onClick={() => trackEvent("Call link clicked", { source: "home-closing" })}
          className="inline-block py-3 font-semibold underline underline-offset-4"
          style={{ color: PAPER }}
        >
          {CALL_LABEL}
        </a>
      </p>
    </div>
  </section>
);
