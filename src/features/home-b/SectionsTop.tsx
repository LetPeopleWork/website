import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { testimonials } from "@/content/testimonials";
import { lighthouseAsset } from "@/lib/lighthouseAsset";
import Grain from "@/features/beam/Grain";
import { BEAM, DEEP, INK, MID, MIST, NIGHT_DOWN, PAPER, PINE, WARM, fall, glow, gradientText, rule, type Stop } from "@/features/beam/light";
import { FORECAST_LIT, FORECAST_ROWS, SEVERAL_TEAMS, STEPS, shortQuote } from "./copy";

// Home page B, upper half: what teams say, how it works with the real product,
// the forecast, and the check of the forecast.

// ---- Named results, word for word from the quotes on the site -------------
export const ResultsStrip = () => (
  <section aria-labelledby="hb-results" data-testid="home-b-results">
    <div className="hb-wrap pb-16 pt-12 lg:pb-[72px] lg:pt-16">
      <h2 id="hb-results" className="hb-eyebrow" style={{ color: PINE }}>
        What teams say about Lighthouse
      </h2>
      <div className="mt-7 grid gap-9 md:grid-cols-3 md:gap-5">
        {testimonials.slice(0, 3).map((item) => (
          <figure key={item.author} className="relative m-0 pl-6">
            <div aria-hidden="true" className="absolute bottom-1.5 left-0 top-1.5 w-1" style={{ background: rule(BEAM) }} />
            <blockquote className="m-0 text-[clamp(20px,1.95vw,25px)] font-semibold leading-[1.32] tracking-[-0.01em]">
              “{shortQuote(item)}”
            </blockquote>
            <figcaption className="mt-[18px]">
              <span className="hb-display block text-[22px] leading-[1.1]">{item.author}</span>
              <span className="mt-1 block text-sm leading-[1.4] text-[#2b302d]">
                {item.company ? `${item.role} · ${item.company}` : item.role}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  </section>
);

// ---- The answer is already in your tracker, with the real product ---------
export const TrackerSection = () => (
  <section id="lighthouse" aria-labelledby="hb-tracker">
    <div className="hb-wrap pb-24 pt-14 lg:pb-[150px] lg:pt-[92px]">
      <p className="hb-eyebrow" style={{ color: PINE }}>
        Lighthouse
      </p>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_424px] lg:gap-10">
        <h2 id="hb-tracker" className="hb-display hb-h2">
          The answer is already <br className="hidden sm:inline" />
          in your tracker
        </h2>
        <p className="m-0 text-lg leading-[1.55] text-[#1f2422] lg:pt-2.5">
          Every ticket your team closed has a start date and an end date. That's all Lighthouse needs to show you where work gets stuck and when the rest will probably be done.
        </p>
      </div>

      <ol className="m-0 mt-12 grid list-none gap-10 p-0 md:grid-cols-3 md:gap-5 lg:mt-[68px]">
        {STEPS.map((step) => (
          <li key={step.number}>
            <div aria-hidden="true" className="h-[3px]" style={{ background: `linear-gradient(90deg, ${PINE} 0%, rgba(47,86,71,0) 100%)` }} />
            <p aria-hidden="true" className="hb-display m-0 mt-5 text-[64px] leading-none">
              <span style={gradientText(`linear-gradient(120deg, ${DEEP} 0%, ${PINE} 45%, ${MID} 100%)`)}>{step.number}</span>
            </p>
            <h3 className="m-0 mt-4 text-[22px] font-bold leading-tight">{step.title}</h3>
            <p className="m-0 mt-2 max-w-[340px] text-base leading-normal text-[#2b302d]">{step.text}</p>
          </li>
        ))}
      </ol>
      {/* The section ends on step 03, and the forecast is the next thing the
          visitor sees. The screenshot of the forecast panel that stood here
          showed the same four dates as that section; it is on /lighthouse. */}
    </div>
  </section>
);

// ---- The forecast, at night: the light falls on the date to promise --------
const Stops = ({ list }: { list: readonly Stop[] }) => (
  <>
    {list.map(([offset, color, opacity]) => (
      <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
    ))}
  </>
);

const RAY_FIELD = { filterUnits: "userSpaceOnUse", x: -1000, y: -460, width: 1200, height: 920 } as const;

// The lamp is the point (0, 0), just outside the right edge of the window.
// Everything is drawn to the left of it, in pixels.
const ForecastRay = () => (
  <div aria-hidden="true" className="hb-ray">
    <svg focusable="false" className="block h-full w-full overflow-visible">
      <defs>
        <linearGradient id="hbfb" gradientUnits="userSpaceOnUse" x1="-20" y1="0" x2="-820" y2="0">
          <Stops list={[["0", WARM, "0.75"], ["0.12", "#eafff5", "0.6"], ["0.45", BEAM, "0.3"], ["0.8", BEAM, "0.1"], ["1", BEAM, "0"]]} />
        </linearGradient>
        <linearGradient id="hbfz" gradientUnits="userSpaceOnUse" x1="-20" y1="0" x2="-880" y2="0">
          <Stops list={fall("#6aa591", 0.28, 1.3)} />
        </linearGradient>
        <linearGradient id="hbfc" gradientUnits="userSpaceOnUse" x1="-20" y1="0" x2="-600" y2="0">
          <Stops list={fall(WARM, 0.85, 1.6)} />
        </linearGradient>
        <radialGradient id="hbfh" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="460">
          <Stops list={fall(MID, 0.6)} />
        </radialGradient>
        <radialGradient id="hbfi" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="230">
          <Stops list={fall(BEAM, 0.45)} />
        </radialGradient>
        <radialGradient id="hbfk" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="120">
          <Stops list={fall(WARM, 1, 1.5)} />
        </radialGradient>
        <filter id="hbfw" {...RAY_FIELD}><feGaussianBlur stdDeviation="26" /></filter>
        <filter id="hbff" {...RAY_FIELD}><feGaussianBlur stdDeviation="6" /></filter>
        <filter id="hbfx" {...RAY_FIELD}><feGaussianBlur stdDeviation="2.5" /></filter>
      </defs>
      <svg x="100%" y="50%" overflow="visible">
        <circle cx="0" cy="0" r="460" fill="url(#hbfh)" />
        <circle cx="0" cy="0" r="230" fill="url(#hbfi)" />
        <polygon points="-20,-47 -20,47 -880,153 -880,-153" fill="url(#hbfz)" filter="url(#hbfw)" />
        <polygon points="-20,-21 -20,21 -820,87 -820,-87" fill="url(#hbfb)" filter="url(#hbff)" />
        <polygon points="-20,-6 -20,6 -600,15 -600,-15" fill="url(#hbfc)" filter="url(#hbfx)" />
        <circle cx="0" cy="0" r="120" fill="url(#hbfk)" />
      </svg>
    </svg>
  </div>
);

const NIGHT_LINE = "rgba(244,242,234,0.28)";

export const ForecastBand = () => (
  <section
    aria-labelledby="hb-forecast"
    className="hb-night hb-night-rise"
    style={{
      background: `${glow("0% 100%", "820px 620px", "47,86,71", 0.7)}, ${NIGHT_DOWN}`,
    }}
    data-testid="home-b-forecast"
  >
    <Grain id="hb-grain-forecast" />
    <div className="hb-wrap relative grid gap-12 pb-20 pt-[calc(var(--slant)+64px)] lg:grid-cols-[minmax(0,500fr)_minmax(0,524fr)] lg:gap-[144px] lg:pb-[150px] lg:pt-[calc(var(--slant)+136px)]">
      <div>
        <p className="hb-eyebrow" style={{ color: BEAM }}>
          Forecast
        </p>
        {/* On wide screens each line stays whole and may reach into the gap
            between the columns, as in the design. */}
        <h2
          id="hb-forecast"
          className="hb-display relative z-[1] m-0 mt-3 text-[clamp(44px,6.56vw,84px)] leading-[0.98] lg:whitespace-nowrap"
        >
          Use the 85% date <br />
          <span className="inline-block" style={gradientText(`linear-gradient(90deg, ${PAPER} 0%, ${BEAM} 100%)`)}>
            and sleep well.
          </span>
        </h2>
        <p className="m-0 mt-9 max-w-[500px] text-lg leading-[1.55]" style={{ color: MIST }}>
          Monte Carlo simulation sounds fancy. In practice it's your team's past throughput, replayed many times.
        </p>
        <p className="m-0 mt-7 max-w-[500px] text-lg font-semibold leading-[1.55]">
          Not a crystal ball: it assumes your next weeks look roughly like your last ones.
        </p>
      </div>

      <div className="lg:pt-1.5">
        <p className="hb-eyebrow" style={{ color: BEAM }}>
          10 work items · demo forecast
        </p>
        <ul className="m-0 mt-3 list-none border-b p-0" style={{ borderColor: NIGHT_LINE }}>
          {FORECAST_ROWS.map((row) => {
            const lit = row.likely === FORECAST_LIT;
            return (
              <li key={row.date} className="relative flex h-[78px] items-center gap-3 border-t sm:gap-4" style={{ borderColor: NIGHT_LINE }}>
                {lit && <ForecastRay />}
                <span
                  className="hb-display relative w-[4.7em] flex-none text-[clamp(30px,8.6vw,46px)] leading-none"
                  style={{ color: lit ? "#ffffff" : "rgba(244,242,234,0.6)" }}
                >
                  {row.date}
                </span>
                <span className="relative block min-w-0 flex-1">
                  <span
                    className="hb-display flex h-[46px] items-center whitespace-nowrap px-2.5 text-[18px] leading-none sm:px-3.5 sm:text-[22px]"
                    style={{
                      width: `${row.likely}%`,
                      ...(lit
                        ? {
                            background: `linear-gradient(90deg, ${BEAM} 0%, #eafff5 70%, ${WARM} 100%)`,
                            color: INK,
                            boxShadow: "0 0 54px rgba(157,194,187,0.65), 0 0 14px rgba(255,250,240,0.5)",
                          }
                        : { background: "rgba(157,194,187,0.2)", color: "#e3ebe7" }),
                    }}
                  >
                    {row.likely}% likely
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
        {/* For the person who looks after several teams: one quiet line, after
            the answer for one team. */}
        <p className="m-0 mt-8 max-w-[524px] text-base leading-[1.55]" style={{ color: MIST }} data-testid="home-b-several-teams">
          <strong className="font-semibold" style={{ color: PAPER }}>
            {SEVERAL_TEAMS.lead}
          </strong>{" "}
          {SEVERAL_TEAMS.text}
        </p>
        <Link to={SEVERAL_TEAMS.href} className="hb-link text-base" style={{ color: BEAM }}>
          {SEVERAL_TEAMS.linkLabel}
          <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  </section>
);

// ---- Lighthouse checks its own forecasts -----------------------------------
// No anecdote of our own here (Peter, 7 Dec 2026): the real screenshot and the
// steering-committee line carry it.
// The Lighthouse page B shows the same section, with its own id for deep links.
export const RealityCheckB = ({ id, testId = "home-b-check" }: { id?: string; testId?: string }) => (
  <section id={id} aria-labelledby="hb-check" className="relative overflow-hidden" data-testid={testId}>
    <div
      aria-hidden="true"
      className="absolute right-0 top-2.5 hidden h-[660px] w-[680px] lg:block"
      style={{ background: glow("50% 50%", "340px 330px", "157,194,187", 0.55) }}
    />
    <div className="hb-wrap relative grid gap-10 pb-16 pt-20 lg:grid-cols-[520fr_580fr] lg:gap-[68px] lg:pb-[70px] lg:pt-[92px]">
      <div className="lg:pt-5">
        <p className="hb-eyebrow" style={{ color: PINE }}>
          Forecast Reality Check
        </p>
        <h2 id="hb-check" className="hb-display hb-h2 mt-3">
          Lighthouse checks <br />
          its own forecasts
        </h2>
        <p className="m-0 mt-9 text-lg leading-[1.55] text-[#1f2422]">
          Don't trust a forecast? Fair enough, we wouldn't either. Reality Check forecasts weeks that already happened, as if they hadn't, and compares the result with what your team really finished.
        </p>
        <p className="relative m-0 mt-8 pl-[22px] text-xl font-semibold leading-[1.4]">
          <span aria-hidden="true" className="absolute bottom-[5px] left-0 top-[5px] w-1" style={{ background: rule(BEAM) }} />
          Better to find out how your forecasts hold up before the next steering committee than during it.
        </p>
      </div>
      <figure className="m-0">
        <div
          className="rounded-[20px] p-2"
          style={{
            background: "linear-gradient(160deg, #ffffff 0%, #f1f3ec 100%)",
            border: "1px solid rgba(47,86,71,0.16)",
            boxShadow: "0 34px 60px -36px rgba(23,51,42,0.5)",
          }}
        >
          <img
            src={lighthouseAsset("features/realitycheck.png")}
            alt="Forecast Reality Check: backtested forecasts per percentile and sampling window, marked where they held and where they missed"
            width={1200}
            height={1016}
            loading="lazy"
            className="block h-auto w-full rounded-[13px] border border-black/10"
          />
        </div>
        <figcaption className="mt-4 text-sm leading-[1.45] text-[#2b302d]">
          Forecast Reality Check in Lighthouse. You see it for every percentile and every sampling window.
        </figcaption>
      </figure>
    </div>
  </section>
);
