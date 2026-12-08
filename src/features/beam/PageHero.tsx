import type { CSSProperties, ReactNode } from "react";
import BeamNav from "./BeamNav";
import BeamScene from "./BeamScene";
import Grain from "./Grain";

// The first screen of a B page that is not the home page: the same lighthouse
// and the same light, with the page's own headline. From 1024 px the
// lighthouse stands on the right and its light is the paper the text stands
// on; below that the page opens with the text alone, so a phone reaches the
// content sooner.
//
// Keep the text column narrow (the classes hb-hero-sub, hb-hero-links and
// hb-hero-note do that): the lower edge of the light runs to the left.

interface PageHeroProps {
  /** Prefix for the ids inside the drawing. Must differ for each page. */
  sceneId: string;
  id?: string;
  testId?: string;
  /** The headline, with its own line breaks. Mark one phrase with <HeroMark>. */
  title: ReactNode;
  /** Height of the headline type from 1024 px, in design units (px at 1280). */
  titleUnits?: number;
  children: ReactNode;
}

export const HeroMark = ({ children }: { children: ReactNode }) => <span className="hb-hero-mark">{children}</span>;

const PageHero = ({ sceneId, id, testId, title, titleUnits = 100, children }: PageHeroProps) => (
  <section id={id} className="hb-hero hb-hero-page" style={{ "--hb-h1": titleUnits } as CSSProperties} data-testid={testId}>
    <div className="hb-hero-scene-wide">
      <BeamScene id={sceneId} className="block h-full w-full" />
    </div>
    <Grain id={`${sceneId}-grain`} opacity={0.2} className="hb-hero-grain" />
    <div className="hb-wrap hb-hero-body">
      <BeamNav />
      <h1 className="hb-display hb-hero-h1">{title}</h1>
      {children}
    </div>
  </section>
);

export default PageHero;
