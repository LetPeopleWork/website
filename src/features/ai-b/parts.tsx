import { ArrowRight } from "lucide-react";
import { SETUP_URL } from "@/content/aiPage";
import { trackEvent } from "@/lib/plausible";
import { BUTTON_LIGHT, BUTTON_PINE } from "@/features/beam/light";

// Small parts that more than one section of AI page B uses.

/** The main button of the page: a mail to us about a setup. Same event as on page A. */
export const SetupLink = ({ source, look }: { source: string; look: "pine" | "light" }) => (
  <a
    href={SETUP_URL}
    onClick={() => trackEvent("obAIa setup asked", { source })}
    className="hb-pill group"
    style={look === "pine" ? BUTTON_PINE : BUTTON_LIGHT}
  >
    Ask about an obAIa setup
    <ArrowRight className="ml-2 h-[18px] w-[18px] transition-transform group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true" />
  </a>
);

/** The name in a heading: the heavy type is all capitals, the name keeps its own. */
export const Wordmark = () => <span style={{ textTransform: "none" }}>obAIa</span>;

/** A list with small round marks, on paper or on a dark card. */
export const DotList = ({ items, dot, className = "" }: { items: readonly string[]; dot: string; className?: string }) => (
  <ul className={`m-0 list-none space-y-3.5 p-0 ${className}`}>
    {items.map((item) => (
      <li key={item} className="relative pl-5 text-base leading-normal">
        <span aria-hidden="true" className="absolute left-0 top-[9px] h-1.5 w-1.5 rounded-full" style={{ background: dot }} />
        {item}
      </li>
    ))}
  </ul>
);
