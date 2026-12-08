import { ArrowRight, ArrowUpRight, Users } from "lucide-react";
import { Github } from "@/components/icons/BrandIcons";
import {
  ALIGN_AGENTS_LINE,
  ENGINEERS_URL,
  FOUNDERS,
  JOURNEY,
  JOURNEY_URL,
  LIGHTHOUSE_AI_HREF,
  LIGHTHOUSE_CLIENTS_URL,
  PILOT_PRICE,
  PLUGINS,
  workshopBookingUrl,
} from "@/content/aiPage";
import { founderPhoto } from "@/content/founderPhotos";
import Grain from "@/features/beam/Grain";
import {
  BEAM,
  BUTTON_PINE,
  CARD_LIGHT,
  DEEP,
  MID,
  MIST,
  NIGHT_UP,
  PAPER,
  PAPER_DOWN,
  PAPER_UP,
  PILL_OUTLINE_NIGHT,
  PINE,
  WARM,
  glow,
  gradientText,
} from "@/features/beam/light";
import { SetupLink, Wordmark } from "./parts";
import { scrollToId } from "./scroll";

// AI page B, lower half: Lighthouse in the same room, the plugins, who we are,
// the workshops and the closing offer. The words are those of page A.

const SOFT_SHADOW = "0 24px 50px -40px rgba(47,86,71,0.5)";
const NUMBER = `linear-gradient(120deg, ${DEEP} 0%, ${PINE} 45%, ${MID} 100%)`;
const SMALL_H2 = "hb-display m-0 mt-3 text-[clamp(34px,4.69vw,60px)] leading-none";

// ---- Lighthouse in the same room ----------------------------------------------
export const LighthouseRoom = () => (
  <section id="lighthouse" aria-labelledby="ab-lighthouse" style={{ background: PAPER_DOWN }} data-testid="ai-b-lighthouse">
    <div className="hb-wrap grid gap-10 pb-20 pt-16 lg:grid-cols-[minmax(0,560fr)_minmax(0,540fr)] lg:items-center lg:gap-[68px] lg:pb-24 lg:pt-[84px]">
      <div>
        <p className="hb-eyebrow" style={{ color: PINE }}>
          From our product · Lighthouse
        </p>
        <h2 id="ab-lighthouse" className={SMALL_H2}>
          Your delivery data in the same room
        </h2>
        <p className="m-0 mt-6 text-lg leading-[1.55] text-[#1f2422]">
          If your teams use Lighthouse, our flow metrics and forecasting tool, the same agents can read its metrics and forecasts through its MCP server: which team needs attention this week, whether the release still fits. Lighthouse runs inside your network as well, so the data stays there.
        </p>
        <div className="mt-3 flex flex-wrap gap-x-7">
          <a href={LIGHTHOUSE_AI_HREF} className="hb-link text-base" style={{ color: DEEP }}>
            How to connect Lighthouse
            <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
          </a>
          <a href={LIGHTHOUSE_CLIENTS_URL} target="_blank" rel="noopener noreferrer" className="hb-link text-base" style={{ color: DEEP }}>
            <Github className="mr-2 h-4 w-4" aria-hidden="true" />
            CLI and MCP servers
          </a>
        </div>
      </div>
      <figure className="m-0">
        <div
          className="rounded-[22px] p-5 font-mono text-[13px] leading-relaxed sm:p-6"
          style={{
            background: `${glow("100% 0%", "420px 300px", "74,132,112", 0.5)}, linear-gradient(160deg, #1b382e 0%, #0a1a16 100%)`,
            color: "rgba(244,242,234,0.92)",
            boxShadow: "0 34px 60px -30px rgba(23,51,42,0.7)",
          }}
        >
          <div className="mb-4 flex items-center gap-1.5">
            {[0, 1, 2].map((dot) => (
              <span key={dot} aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(244,242,234,0.22)" }} />
            ))}
            <span className="ml-2 text-[11px]" style={{ color: MIST }}>
              obAIa + Lighthouse
            </span>
          </div>
          <p className="m-0 mb-3 ml-auto max-w-[80%] rounded-xl px-3 py-2" style={{ background: "rgba(244,242,234,0.14)", color: PAPER }}>
            Which team should we talk to before Thursday's review?
          </p>
          <p className="m-0 rounded-xl px-3 py-2" style={{ background: "rgba(244,242,234,0.06)" }}>
            Team Alpha: three items have been in review longer than their usual cycle time, and the 85% date for the checkout feature moved from 12 to 19 November. Team Beta is on track.
          </p>
        </div>
        <figcaption className="mt-4 text-sm leading-[1.45] text-[#2b302d]">An example, with made-up teams.</figcaption>
      </figure>
    </div>
  </section>
);

// ---- The plugins ----------------------------------------------------------------
export const PluginsSection = () => (
  <section id="plugins" aria-labelledby="ab-plugins" style={{ background: PAPER_UP }} data-testid="ai-b-plugins">
    <div className="hb-wrap pb-20 pt-16 lg:pb-[110px] lg:pt-[92px]">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        Open source, Claude Code native
      </p>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12">
        <h2 id="ab-plugins" className="hb-display hb-h2">
          Three toolkits we built and use, free to take
        </h2>
        <p className="m-0 text-lg leading-[1.55] text-[#1f2422] lg:pt-2.5">
          Free, MIT-licensed and shaped by how we work. Read them, run them, and check them before you trust them.
        </p>
      </div>

      <ul className="m-0 mt-12 grid list-none gap-5 p-0 lg:mt-[68px] lg:grid-cols-3">
        {PLUGINS.map((plugin) => (
          <li
            key={plugin.name}
            className="flex min-w-0 flex-col overflow-hidden rounded-[22px]"
            style={{ ...CARD_LIGHT, boxShadow: SOFT_SHADOW }}
          >
            <div className="bg-white" style={{ borderBottom: "1px solid rgba(47,86,71,0.14)" }}>
              {plugin.graphic ? (
                <img src={plugin.graphic} alt={plugin.alt} width={1200} height={675} loading="lazy" className="block h-auto w-full" />
              ) : (
                <div className="grid aspect-video place-items-center px-4 text-center" style={{ color: PINE }}>
                  <div>
                    <Users className="mx-auto mb-3 h-10 w-10" aria-hidden="true" />
                    <p className="m-0 font-mono text-sm">{ALIGN_AGENTS_LINE}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col px-7 pb-4 pt-6">
              {/* A product name keeps its own capitals. */}
              <h3 className="hb-display m-0 text-[28px] leading-[1.1]" style={{ textTransform: "none" }}>
                {plugin.name}
              </h3>
              <p className="m-0 mt-3 text-[17px] leading-normal text-[#1f2422]">{plugin.description}</p>
              <ul className="m-0 mb-5 mt-4 list-none space-y-1.5 p-0 text-sm leading-[1.5] text-[#2b302d]">
                <li>{plugin.agents}</li>
                <li>{plugin.practices}</li>
              </ul>
              {plugin.install && (
                <div
                  className="mb-3 overflow-x-auto rounded-xl p-4 font-mono text-[11px] leading-relaxed"
                  style={{ background: "#0d1f1a", color: "rgba(244,242,234,0.9)" }}
                >
                  {plugin.install.map((line) => (
                    <div key={line} className="whitespace-pre">
                      <span aria-hidden="true" className="select-none" style={{ color: BEAM }}>
                        ${" "}
                      </span>
                      {line}
                    </div>
                  ))}
                </div>
              )}
              <a
                href={plugin.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="hb-link mt-auto self-start text-base"
                style={{ color: DEEP }}
              >
                <Github className="mr-2 h-4 w-4" aria-hidden="true" />
                View on GitHub
                <ArrowUpRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

// ---- Why us, with faces -----------------------------------------------------------
// The photos and their alt texts are those of the home page (founders.json);
// page A of this page shows them too. Here: which part of the photo shows, and
// the tilt of its frame.
const FRAMES: Record<string, { position: string; tilt: number }> = {
  "Peter Zylka-Greger": { position: "35% 20%", tilt: -3 },
  "Benjamin Huser-Berta": { position: "30% 25%", tilt: 3 },
};

export const WhyUsSection = () => (
  <section id="why-us" aria-labelledby="ab-why">
    <div className="hb-wrap pb-20 pt-4 lg:pb-[104px]">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        Why us
      </p>
      <div className="grid gap-6 lg:grid-cols-[1fr_470px] lg:gap-12">
        <h2 id="ab-why" className={SMALL_H2}>
          We teach and build what we use ourselves
        </h2>
        <p className="m-0 text-lg leading-[1.55] text-[#1f2422] lg:pt-5">
          Most AI training is someone reading the docs back to you. We teach it the way we use it every day, to run our own business with obAIa and to ship our own product.
        </p>
      </div>
      <ul className="m-0 mt-12 grid list-none gap-10 p-0 lg:grid-cols-2 lg:gap-16">
        {FOUNDERS.map((founder) => {
          const photo = founderPhoto(founder.name);
          const frame = FRAMES[founder.name];
          return (
            <li key={founder.name} className="flex items-start gap-6 sm:gap-7">
              {photo && (
                <div className="hb-face" style={{ transform: `rotate(${frame?.tilt ?? 0}deg)` }}>
                  <img src={photo.src} alt={photo.alt} width={112} height={112} loading="lazy" style={{ objectPosition: frame?.position }} />
                </div>
              )}
              <div className="hb-name-box min-w-0 flex-1">
                <h3 className="hb-display hb-name m-0 leading-[1.1]">{founder.name}</h3>
                <p className="m-0 mt-1 text-sm font-semibold leading-[1.4]" style={{ color: PINE }}>
                  {founder.role}
                </p>
                <p className="m-0 mt-3.5 text-[17px] leading-[1.55] text-[#1f2422]">{founder.brings}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);

// ---- The workshops: an AI journey in four steps ----------------------------------
export const WorkshopsSection = () => (
  <section id="ai-workshops" aria-labelledby="ab-workshops" style={{ background: PAPER_DOWN }} data-testid="ai-b-workshops">
    <div className="hb-wrap pb-24 pt-16 lg:pb-[150px] lg:pt-[84px]">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        AI workshops
      </p>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_424px] lg:gap-12">
        <h2 id="ab-workshops" className="hb-display hb-h2">
          Or start with your people: an AI journey in four workshops
        </h2>
        <p className="m-0 text-lg leading-[1.55] text-[#1f2422] lg:pt-2.5">
          Everyone has AI open in a tab. Almost none of it becomes work. This is the path from “huh, neat” to AI doing real work across your business. Four steps, each bookable on its own, at pilot pricing while it lasts.
        </p>
      </div>

      <ol className="m-0 mt-12 grid list-none gap-5 p-0 lg:mt-[68px] lg:grid-cols-2">
        {JOURNEY.map((step) => (
          <li
            key={step.n}
            className="flex flex-col rounded-[24px] px-7 pb-4 pt-7 sm:px-9 sm:pt-8"
            style={{ ...CARD_LIGHT, boxShadow: SOFT_SHADOW }}
            data-testid={`ai-b-workshop-${step.n}`}
          >
            <div className="flex items-center gap-4">
              <p aria-hidden="true" className="hb-display m-0 text-[56px] leading-none">
                <span style={gradientText(NUMBER)}>{step.n}</span>
              </p>
              <div>
                <p className="hb-eyebrow" style={{ color: PINE }}>
                  {step.kicker}
                </p>
                <p className="m-0 mt-1 text-sm font-semibold leading-[1.4]" style={{ color: DEEP }}>
                  Pilot price · {PILOT_PRICE} per team
                </p>
              </div>
            </div>
            {/* A workshop name keeps its own capitals ("The bAsIcs"). */}
            <h3 className="m-0 mt-5 text-[26px] font-bold leading-[1.15]">{step.title}</h3>
            <p className="m-0 mt-3 text-[17px] leading-[1.55] text-[#1f2422]">{step.loss}</p>
            <p className="m-0 mb-2 mt-3 text-[17px] leading-[1.55] text-[#2b302d]">{step.change}</p>
            <a href={workshopBookingUrl(step.title)} className="hb-link mt-auto self-start text-base" style={{ color: DEEP }}>
              Book this workshop
              <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ol>

      <div className="mt-12 grid gap-7 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12">
        <p className="m-0 max-w-[720px] text-lg leading-[1.55] text-[#1f2422]">
          Every workshop is {PILOT_PRICE} at pilot pricing, and that covers your entire team, not a seat. Pricing is subject to change once the pilot cohorts fill up. Each one stands on its own: book a single workshop, or design the whole journey with us.
        </p>
        <a href={JOURNEY_URL} className="hb-pill group justify-self-start" style={BUTTON_PINE}>
          Design your AI journey
          <ArrowRight className="ml-2 h-[18px] w-[18px] transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </a>
      </div>

      <div
        className="mt-12 flex flex-col gap-4 rounded-[22px] px-7 py-6 md:flex-row md:items-center md:justify-between md:gap-10 lg:mt-16"
        style={{ border: "2px dashed rgba(47,86,71,0.35)" }}
      >
        <div>
          <p className="hb-eyebrow" style={{ color: "#3a403d", fontSize: 12 }}>
            Separate track · coming soon
          </p>
          <h3 className="m-0 mt-2 text-[22px] font-bold leading-tight">AI for Engineers</h3>
          <p className="m-0 mt-2 max-w-[720px] text-base leading-normal text-[#2b302d]">
            Proper software engineering with agents: skills, commands, pipelines, and the dangers. Built for engineering teams, not part of the journey above.
          </p>
        </div>
        <a href={ENGINEERS_URL} className="hb-link flex-none self-start whitespace-nowrap text-base md:self-center" style={{ color: DEEP }}>
          Register interest
          <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </div>
  </section>
);

// ---- Closing offer -------------------------------------------------------------------
export const ClosingBand = () => (
  <section
    aria-labelledby="ab-closing"
    className="hb-night hb-night-fall"
    style={{ background: `${glow("50% 34%", "780px 540px", "74,132,112", 0.6)}, ${NIGHT_UP}` }}
    data-testid="ai-b-closing"
  >
    <Grain id="ab-grain-closing" />
    <div className="hb-wrap relative pb-20 pt-[calc(var(--slant)+64px)] text-center lg:pb-24 lg:pt-[calc(var(--slant)+98px)]">
      <h2 id="ab-closing" className="hb-display m-0 text-[clamp(44px,7.5vw,96px)] leading-[0.98]">
        Want an <Wordmark /> <br />
        <span className="inline-block" style={gradientText(`linear-gradient(90deg, ${BEAM} 0%, ${WARM} 50%, ${BEAM} 100%)`)}>
          of your own?
        </span>
      </h2>
      <p className="mx-auto mb-0 mt-8 max-w-[640px] text-lg leading-[1.55]" style={{ color: MIST }}>
        Write to us. We'll show you ours, live, and work out with you what yours would need.
      </p>
      <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
        <SetupLink source="ai-closing" look="light" />
        <a href="#plugins" onClick={scrollToId("plugins")} className="hb-pill group" style={PILL_OUTLINE_NIGHT}>
          Explore the plugins
          <ArrowRight className="ml-2 h-[18px] w-[18px] transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
        </a>
      </div>
    </div>
  </section>
);
