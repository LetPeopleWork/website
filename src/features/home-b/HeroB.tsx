import { Link } from "react-router-dom";
import BeamNav from "@/features/beam/BeamNav";
import BeamScene from "@/features/beam/BeamScene";
import Grain from "@/features/beam/Grain";
import { BUTTON_PINE } from "@/features/beam/light";
import { HERO_SUB, PRICE_LINE } from "./copy";

// The first screen of home page B: the visitor's question in heavy type with
// one tilted block, one line, one button and one quiet link, and one picture
// (Peter, 7 Dec 2026: "clean, and minimize the information to only share what
// is essential"). Do not add parts here without being asked.
//
// From 1024 px the lighthouse fills the right side and its light is the paper
// the text stands on. Below that, the text comes first and the lighthouse is
// a picture under it. On a phone the picture starts right under the link, so
// that its night shows at the lower edge of the first screen, and the price
// line stands at its foot, in the mist. The order on screen is in beam.css.

interface HeroBProps {
  onTrial: (source: string) => void;
}

const HeroB = ({ onTrial }: HeroBProps) => (
  <section id="home" className="hb-hero hb-hero-home" data-testid="home-b-hero">
    <div className="hb-hero-scene-wide">
      <BeamScene id="hbw" className="block h-full w-full" />
    </div>
    <Grain id="hb-grain-hero" opacity={0.2} className="hb-hero-grain" />

    <div className="hb-wrap hb-hero-body">
      <BeamNav />

      <h1 className="hb-display hb-hero-h1">
        When will <br />
        it be <br />
        <span className="hb-hero-mark">done?</span>
      </h1>

      <p className="hb-hero-sub" data-testid="home-b-subhead">
        {HERO_SUB}
      </p>

      {/* The trial is the button, the free edition is the link (Peter, 8 Dec
          2026: "decide based on best practice"). One main action, and it is the
          one nearest to a license: the trial shows the paid features and gives
          us an address to write to. Page A has the opposite order. */}
      <div className="hb-hero-cta">
        <button type="button" className="hb-pill" style={BUTTON_PINE} onClick={() => onTrial("hero")}>
          Try Premium free for 30 days
        </button>
        <Link to="/lighthouse" className="hb-link text-base">
          Get Lighthouse free
        </Link>
      </div>
    </div>

    <div className="hb-hero-picture">
      <BeamScene
        id="hbs"
        viewBox="180 40 1100 820"
        preserveAspectRatio="xMaxYMid slice"
        topFadeFrom={40}
        className="block h-full w-full"
      />
    </div>

    <div className="hb-wrap hb-hero-foot">
      <p className="hb-hero-note">{PRICE_LINE}</p>
    </div>
  </section>
);

export default HeroB;
