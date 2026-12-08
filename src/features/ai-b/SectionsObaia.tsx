import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { BLOG_OBAIA, BUILDING_BLOCKS, FLOW_STEPS, GUARDRAILS, NEEDS, SESSION_URL, SETUP_STEPS, WEEK } from "@/content/aiPage";
import Grain from "@/features/beam/Grain";
import PageHero, { HeroMark } from "@/features/beam/PageHero";
import {
  BEAM,
  BUTTON_PINE,
  CARD_LIGHT,
  DEEP,
  INK,
  LIT_CARD,
  MID,
  MIST,
  NIGHT_DOWN,
  PAPER,
  PINE,
  glow,
  gradientText,
  rule,
} from "@/features/beam/light";
import { DotList, SetupLink } from "./parts";
import { scrollToId } from "./scroll";

// AI page B, upper half: the first screen, what obAIa is, a week with it, and
// how we set one up. The words are those of page A (src/pages/AI.tsx); where a
// text is shorter here, the comment says so.

const SOFT_SHADOW = "0 24px 50px -40px rgba(47,86,71,0.5)";
const NUMBER = `linear-gradient(120deg, ${DEEP} 0%, ${PINE} 45%, ${MID} 100%)`;
const ICON_TILE = { background: `linear-gradient(150deg, #eafff5 0%, ${BEAM} 100%)`, color: DEEP } as const;

// ---- First screen -----------------------------------------------------------
// The line breaks hold from 1024 px, where the type scales with the picture.
// Below that the headline wraps by itself.
export const AiHero = () => (
  <PageHero
    sceneId="aib"
    testId="ai-b-hero"
    titleUnits={84}
    title={
      <>
        We run our company <br className="hidden lg:inline" />
        with AI. We can help <br className="hidden lg:inline" />
        you set it up <br className="hidden lg:inline" />
        <HeroMark>in yours.</HeroMark>
      </>
    }
  >
    {/* Page A, without its last sentence ("We help companies build the same
        thing inside their own environment, with their own tools and data."):
        the headline says it, and the setup section below says how. */}
    <p className="hb-hero-sub">
      obAIa is the big room of LetPeopleWork, kept as plain files in a private git repository. AI agents read it, argue the hard decisions and prepare the weekly review. The two of us decide.
    </p>
    <div className="hb-hero-cta">
      <SetupLink source="ai-hero" look="pine" />
      <a href="#obaia" onClick={scrollToId("obaia")} className="hb-link text-base">
        See how it works
      </a>
    </div>
    <p className="hb-hero-note">Less hype, more working AI: everything on this page is something we run ourselves.</p>
  </PageHero>
);

// ---- What obAIa is ------------------------------------------------------------
export const ObaiaSection = () => (
  <section id="obaia" aria-labelledby="ab-obaia" data-testid="ai-b-obaia">
    <div className="hb-wrap pb-24 pt-14 lg:pb-[150px] lg:pt-[92px]">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        obAIa, how we run ourselves
      </p>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_470px] lg:gap-12">
        <h2 id="ab-obaia" className="hb-display hb-h2">
          An Obeya that lives in git and thinks along
        </h2>
        <p className="m-0 text-lg leading-[1.55] text-[#1f2422] lg:pt-2.5">
          Obeya is the lean “big room” where work, decisions and problems stay visible. Ours used to be a Miro board. Now it is a folder of Markdown files, and a Claude Code session on top of it is how we work with it, by typing. The name is Obeya with AI in the middle, and it's pronounced the same.
        </p>
      </div>

      <ol
        aria-label="How a thought travels through obAIa"
        className="m-0 mt-12 flex list-none flex-wrap items-center gap-x-1.5 gap-y-2.5 p-0 text-sm font-semibold lg:mt-[68px]"
      >
        {FLOW_STEPS.map((step, i, all) => {
          const end = i === 0 || i === all.length - 1;
          return (
            <li key={step} className="flex items-center gap-1.5">
              <span
                className="rounded-full px-3 py-2 leading-[1.3]"
                style={
                  end
                    ? { background: BUTTON_PINE.background, color: PAPER }
                    : { background: "#ffffff", border: "1px solid rgba(47,86,71,0.22)" }
                }
              >
                {step}
              </span>
              {i < all.length - 1 && <ArrowRight className="h-3.5 w-3.5 flex-none" style={{ color: MID }} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>

      <ul className="m-0 mt-10 grid list-none gap-5 p-0 md:grid-cols-2 lg:grid-cols-3">
        {BUILDING_BLOCKS.map((block) => (
          <li key={block.title} className="rounded-[22px] px-7 py-[26px]" style={{ ...CARD_LIGHT, boxShadow: SOFT_SHADOW }}>
            <div aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-xl" style={ICON_TILE}>
              <block.icon className="h-5 w-5" />
            </div>
            <h3 className="m-0 mt-5 text-xl font-bold leading-tight">{block.title}</h3>
            <p className="m-0 mt-2 text-base leading-normal text-[#2b302d]">{block.text}</p>
          </li>
        ))}
      </ul>

      <p className="m-0 mt-9 text-base leading-normal text-[#2b302d]">
        Peter wrote about how it came about:{" "}
        <a
          href={BLOG_OBAIA}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline underline-offset-4"
          style={{ color: DEEP }}
        >
          Our Obeya lives in git now, and it thinks along
          <ArrowUpRight className="ml-1 inline h-4 w-4 align-[-2px]" aria-hidden="true" />
        </a>
      </p>
    </div>
  </section>
);

// ---- A week with obAIa, at night; what stays human is the lit card ----------
const NIGHT_LINE = "rgba(244,242,234,0.28)";
const LIT_PAPER = {
  background: "linear-gradient(160deg, #ffffff 0%, #eef1ea 100%)",
  color: INK,
  boxShadow: "0 0 0 1px rgba(157,194,187,0.5), 0 0 90px rgba(157,194,187,0.25), 0 40px 80px -30px rgba(0,0,0,0.6)",
} as const;

export const WeekBand = () => (
  <section
    id="week"
    aria-labelledby="ab-week"
    className="hb-night hb-night-rise"
    style={{ background: `${glow("0% 100%", "820px 620px", "47,86,71", 0.7)}, ${NIGHT_DOWN}` }}
    data-testid="ai-b-week"
  >
    <Grain id="ab-grain-week" />
    <div className="hb-wrap relative grid gap-12 pb-20 pt-[calc(var(--slant)+64px)] lg:grid-cols-[minmax(0,640fr)_minmax(0,444fr)] lg:gap-[84px] lg:pb-[120px] lg:pt-[calc(var(--slant)+120px)]">
      <div>
        <p className="hb-eyebrow" style={{ color: BEAM }}>
          A week with obAIa
        </p>
        <h2 id="ab-week" className="hb-display hb-h2 mt-3">
          What it does while <br className="hidden sm:inline" />
          <span className="inline-block" style={gradientText(`linear-gradient(90deg, ${PAPER} 0%, ${BEAM} 100%)`)}>
            we do the work
          </span>
        </h2>
        <ol className="m-0 mt-10 list-none border-b p-0 lg:mt-12" style={{ borderColor: NIGHT_LINE }}>
          {WEEK.map((item) => (
            <li
              key={item.when}
              className="grid gap-1.5 border-t py-5 sm:grid-cols-[184px_1fr] sm:gap-6"
              style={{ borderColor: NIGHT_LINE }}
            >
              <p className="hb-eyebrow sm:pt-[5px]" style={{ color: BEAM }}>
                {item.when}
              </p>
              <p className="m-0 text-[17px] leading-[1.55]" style={{ color: "#e3ebe7" }}>
                {item.what}
              </p>
            </li>
          ))}
        </ol>
        <p className="m-0 mt-7 text-sm leading-[1.5]" style={{ color: MIST }}>
          We showed it live, weekly review included:{" "}
          <a
            href={SESSION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline underline-offset-4"
            style={{ color: PAPER }}
          >
            Let People Behind the Scenes, a Lighthouse Live session
            <ArrowUpRight className="ml-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
          </a>
        </p>
      </div>

      <div className="lg:pt-2">
        <div className="rounded-[28px] px-7 py-8 lg:px-9 lg:py-10" style={LIT_PAPER}>
          <div aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-xl" style={ICON_TILE}>
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="hb-display m-0 mt-5 text-[clamp(30px,3.13vw,40px)] leading-[1.04]">The agents prepare, people decide</h3>
          <DotList items={GUARDRAILS} dot={PINE} className="mt-6 text-[#1f2422]" />
          <blockquote className="relative m-0 mt-7 pl-[22px]">
            <span aria-hidden="true" className="absolute bottom-[5px] left-0 top-[5px] w-1" style={{ background: rule(BEAM) }} />
            <p className="m-0 text-[17px] font-semibold leading-[1.4]">
              “Nothing here needs Claude specifically; the idea works with any model.”
            </p>
            <footer className="mt-2 text-sm leading-[1.4] text-[#2b302d]">From our session Let People Behind the Scenes</footer>
          </blockquote>
        </div>
      </div>
    </div>
  </section>
);

// ---- Set it up in your environment ------------------------------------------
export const SetupSection = () => (
  <section id="setup" aria-labelledby="ab-setup" data-testid="ai-b-setup">
    <div className="hb-wrap pb-20 pt-20 lg:pb-[110px] lg:pt-[104px]">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        obAIa for your company
      </p>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_470px] lg:gap-12">
        <h2 id="ab-setup" className="hb-display hb-h2">
          We build yours with you, inside your environment
        </h2>
        <p className="m-0 text-lg leading-[1.55] text-[#1f2422] lg:pt-2.5">
          obAIa isn't software you buy. It's a way of working, and every company needs a different one: which records matter, who decides what, which perspectives are missing when you decide. We set it up with you, on your accounts and in your repository, and hand it over.
        </p>
      </div>

      <div className="mt-12 grid gap-12 lg:mt-[68px] lg:grid-cols-[minmax(0,620fr)_minmax(0,464fr)] lg:gap-[84px]">
        <ol className="m-0 list-none p-0">
          {SETUP_STEPS.map((step, i) => (
            <li
              key={step.title}
              className="grid grid-cols-[60px_1fr] gap-x-4 border-t py-6 first:border-t-0 first:pt-0 sm:grid-cols-[84px_1fr] sm:gap-x-6"
              style={{ borderColor: "rgba(47,86,71,0.2)" }}
            >
              <p aria-hidden="true" className="hb-display m-0 text-[44px] leading-none sm:text-[56px]">
                <span style={gradientText(NUMBER)}>{String(i + 1).padStart(2, "0")}</span>
              </p>
              <div>
                <h3 className="m-0 text-[22px] font-bold leading-tight">{step.title}</h3>
                <p className="m-0 mt-2 text-base leading-normal text-[#2b302d]">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="grid content-start gap-5">
          <div className="rounded-[22px] px-7 py-[26px]" style={{ ...CARD_LIGHT, boxShadow: SOFT_SHADOW }}>
            <h3 className="m-0 text-[22px] font-bold leading-tight">What you need</h3>
            <DotList items={NEEDS} dot={PINE} className="mt-4 text-[#1f2422]" />
            <p className="m-0 mt-4 text-sm leading-[1.45] text-[#2b302d]">On Windows, it runs most smoothly through WSL.</p>
          </div>
          <div className="rounded-[28px] px-7 py-8 lg:px-[34px] lg:py-9" style={LIT_CARD}>
            <h3 className="m-0 text-[22px] font-bold leading-tight">What we bring</h3>
            <p className="m-0 mt-3 text-base leading-normal">
              Our own setup as a live reference, the open-source plugins below, and both sides of the work: Peter makes it land with the people who use it, Benjamin builds the agents.
            </p>
            <p className="m-0 mt-4 text-base leading-normal" style={{ color: MIST }}>
              So far obAIa runs at LetPeopleWork only. The first setups elsewhere run as pilots, scoped with you on a call.
            </p>
            <div className="mt-7">
              <SetupLink source="ai-setup" look="light" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
);
