// Colours and light for the B pages ("the beam").
//
// Palette: paper, black, the brand pine and the Lighthouse logo tint. The lamp
// core is a little warmer than paper; it is not a new brand colour.
export const INK = "#0b0b0b";
export const PAPER = "#f4f2ea";
export const PINE = "#2f5647";
export const BEAM = "#9dc2bb";
export const DEEP = "#17332a";
export const MIST = "#d3ddd8";
export const MID = "#4a8470";
export const WARM = "#fffaf0";

export type Stop = readonly [offset: string, color: string, opacity: string];

// Light fades on a curve. A straight ramp shows an edge where it ends.
export const fall = (color: string, peak: number, pow = 2.4, steps = 10): Stop[] =>
  Array.from({ length: steps + 1 }, (_, i) => [
    (i / steps).toFixed(2),
    color,
    (peak * Math.pow(1 - i / steps, pow)).toFixed(3),
  ]);

/**
 * A soft glow as a CSS background layer. `rgb` is "r,g,b"; sizes and positions
 * take any CSS length or percentage.
 */
export const glow = (
  at: string,
  size: string,
  rgb: string,
  peak: number,
  pow = 2.4,
  steps = 10,
): string =>
  `radial-gradient(${size} at ${at}, ${Array.from(
    { length: steps + 1 },
    (_, i) => `rgba(${rgb},${(peak * Math.pow(1 - i / steps, pow)).toFixed(3)}) ${i * (100 / steps)}%`,
  ).join(", ")})`;

/** Gradient text: the colour runs through the letters. */
export const gradientText = (background: string) =>
  ({
    background,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
  }) as const;

export const CARD_LIGHT = {
  background: "linear-gradient(160deg, #ffffff 0%, #f1f3ec 100%)",
  border: "1px solid rgba(47,86,71,0.16)",
  boxShadow: "0 30px 60px -40px rgba(47,86,71,0.45)",
} as const;

export const BUTTON_PINE = {
  background: "linear-gradient(180deg, #3b6b59 0%, #264639 100%)",
  color: PAPER,
  boxShadow: "0 14px 26px -10px rgba(47,86,71,0.7), inset 0 1px 0 rgba(255,255,255,0.22)",
} as const;

export const BUTTON_LIGHT = {
  background: "linear-gradient(180deg, #ffffff 0%, #dfeae5 100%)",
  color: DEEP,
  boxShadow: "0 14px 30px -10px rgba(157,194,187,0.6)",
} as const;

// ---- Grounds, cards and buttons that more than one B page uses ------------

export const PAPER_DOWN = `linear-gradient(180deg, ${PAPER} 0%, #ebe8dd 100%)`;
export const PAPER_UP = `linear-gradient(180deg, #ebe8dd 0%, ${PAPER} 100%)`;
/** Night that gets lighter towards the foot (under a rising edge). */
export const NIGHT_DOWN = "linear-gradient(180deg, #040a0a 0%, #0a1a16 48%, #173229 100%)";
/** Night that gets darker towards the foot (the last band of a page). */
export const NIGHT_UP = "linear-gradient(180deg, #173229 0%, #0a1a16 45%, #040a0a 100%)";

/** The vertical rule next to a quote or a key sentence. */
export const rule = (to: string) => `linear-gradient(180deg, ${PINE} 0%, ${to} 100%)`;

/** The card the light falls on: the thing to buy. */
export const LIT_CARD = {
  background: `${glow("100% 0%", "460px 360px", "157,194,187", 0.6)}, linear-gradient(150deg, #35604f 0%, ${DEEP} 100%)`,
  color: PAPER,
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 0 1px rgba(157,194,187,0.35), 0 40px 70px -34px rgba(23,51,42,0.8)",
} as const;

/** A card on night. */
export const CARD_NIGHT = {
  background: "linear-gradient(160deg, rgba(157,194,187,0.16) 0%, rgba(157,194,187,0.06) 100%)",
  border: "1px solid rgba(157,194,187,0.28)",
} as const;

export const PILL_OUTLINE = { border: `2px solid ${PINE}`, color: DEEP } as const;
export const PILL_OUTLINE_NIGHT = { border: "2px solid rgba(244,242,234,0.7)", color: PAPER } as const;
