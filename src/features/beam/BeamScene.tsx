import { BEAM, MID, PAPER, WARM, fall, type Stop } from "./light";

// The lighthouse and its light, drawn on a 1280 x 860 field.
//
// Rules that came out of the design rounds (keep them when editing):
// - The tower is sharp. Only the colours around it are soft (Peter, 7 Dec
//   2026: "the lighthouse itself was perfect ... the colors around it looked
//   very sharp"). No blur on the tower, ever.
// - The tower has no cut at the foot. Mist takes it, and the picture goes over
//   into the page (Peter, 8 Dec 2026: "dass der kein Ende hat, dass das so wie
//   im Nebel verschwindet"). The mist is a mask in front of the sharp tower.
//   The tower goes with the night around it, never after it: a first version
//   kept four bands solid and let the tower outlast the night, and the last
//   band stood on the paper as a grey block with sharp sides ("noch immer zu
//   hart"). The mist is long (from the third band down) and not level.
// - Light needs a dark ground to glow, so the lamp side is night. The light is
//   a wide wedge from the lamp: inside it the page is paper, where the black
//   type stands.
// - Every falloff is a curve (fall), and the edges of the wedge have a wide
//   blur and no line.
// - At the foot, the night fades into the paper of the page, behind the tower.

const DARK = "#040807";
const FIELD = { filterUnits: "userSpaceOnUse", x: 0, y: 0, width: 1280, height: 860 } as const;
const WIDE = { filterUnits: "userSpaceOnUse", x: -420, y: -420, width: 2120, height: 1700 } as const;

const TOWER_X = 1060;
const BAND_Y = [330, 436, 542, 648, 754, 860];
const halfWidth = (y: number) => 52 + (y - 330) * (28 / 470);
const PINE_SHADE: Stop[] = [["0", "#0b1814", "1"], ["0.28", "#27493c", "1"], ["0.6", "#1a342b", "1"], ["1", "#070f0c", "1"]];
const LIGHT_SHADE: Stop[] = [["0", "#55655e", "1"], ["0.28", "#cfdcd5", "1"], ["0.6", "#a3b3ab", "1"], ["1", "#3f4c46", "1"]];

// The beam ends at nothing before the left edge of the field, so a window wider
// than the field shows no cut where the field ends. The upper left corner of
// the beam is at 0.976 of the gradient: with the last stop at 1 it still had
// 3 % colour there, a faint step at 1920 px.
const BEAM_STOPS: Stop[] = [
  ["0", WARM, "0.9"],
  ["0.1", "#e2f1ea", "0.8"],
  ["0.38", BEAM, "0.55"],
  ["0.72", BEAM, "0.3"],
  ["0.87", BEAM, "0.12"],
  ["0.95", BEAM, "0"],
];

// Where the picture gives way to the paper of the page: [position in the fade,
// share of paper]. At the foot, behind the tower, and at the top of a crop that
// begins in the night.
const FOOT_FADE: readonly (readonly [number, number])[] = [[0, 0], [0.18, 0.1], [0.4, 0.36], [0.64, 0.7], [0.86, 0.93], [1, 1]];
const TOP_FADE: readonly (readonly [number, number])[] = [[0, 1], [0.14, 0.93], [0.36, 0.7], [0.6, 0.36], [0.82, 0.1], [1, 0]];
const FOOT_FROM = 580;
const TOP_FADE_HEIGHT = 150;

// The fades are a mask on the night and the light: the page shows through. They
// are not paper painted over the night. Paper over a dark layer leaves a dark
// hairline where the picture ends on a part of a pixel (a wide window in a
// scaled view, pinch zoom). The page behind the picture must be paper.
const at = (y: number) => (y / 860).toFixed(5);
const fadeStops = (topFadeFrom?: number): Stop[] => {
  const stop = (y: number, paper: number): Stop => [at(y), "#fff", (1 - paper).toFixed(2)];
  const top: Stop[] =
    topFadeFrom === undefined
      ? [["0", "#fff", "1"]]
      : TOP_FADE.map(([pos, paper]) => stop(topFadeFrom + pos * TOP_FADE_HEIGHT, paper));
  const foot = FOOT_FADE.map(([pos, paper]) => stop(FOOT_FROM + pos * (860 - FOOT_FROM), paper));
  return [...top, ...foot];
};

// The tower in the mist: [y in the field, how much of the tower shows]. At each
// height it shows less than the night behind it, so it goes into the haze of
// the night and the haze goes into the page. It is gone inside the fourth band,
// the light one, which has the tone of the haze there: no line marks the end,
// and the fifth band never shows.
const TOWER_FADE: readonly (readonly [number, number])[] = [[560, 1], [600, 0.94], [640, 0.78], [676, 0.55], [706, 0.32], [730, 0.14], [745, 0.04], [754, 0]];
const towerStops: Stop[] = [["0", "#fff", "1"], ...TOWER_FADE.map(([y, shows]): Stop => [at(y), "#fff", shows.toFixed(2)])];

// The mist at the foot: banks of fog in front of the tower and the night, as
// soft black shapes in both masks [cx, cy, rx, ry, how much it hides]. They
// make the upper edge of the mist uneven: it climbs on the left of the tower
// and hangs lower on the right, so no level line reads as a cut.
const MIST_BANKS: readonly (readonly [number, number, number, number, number])[] = [
  [1040, 872, 420, 74, 0.7],
  [966, 730, 140, 40, 0.42],
  [1184, 744, 130, 30, 0.26],
];

const MistBanks = ({ filter }: { filter: string }) => (
  <>
    {MIST_BANKS.map(([cx, cy, rx, ry, hides]) => (
      <ellipse key={`${cx}-${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill="#000" opacity={hides} filter={filter} />
    ))}
  </>
);

const Stops = ({ list }: { list: readonly Stop[] }) => (
  <>
    {list.map(([offset, color, opacity]) => (
      <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
    ))}
  </>
);

interface BeamSceneProps {
  /** Prefix for the gradient and filter ids. Must differ for each scene on a page. */
  id: string;
  /** The part of the field to show. Default: all of it. */
  viewBox?: string;
  preserveAspectRatio?: string;
  /** Start of a fade from paper at the top, for a crop that begins in the night. */
  topFadeFrom?: number;
  className?: string;
}

const BeamScene = ({ id, viewBox = "0 0 1280 860", preserveAspectRatio, topFadeFrom, className }: BeamSceneProps) => {
  const url = (name: string) => `url(#${id}${name})`;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={viewBox}
      preserveAspectRatio={preserveAspectRatio}
      className={className}
    >
      <defs>
        <linearGradient id={`${id}n0`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="860">
          <Stops list={[["0", "#040a0a", "1"], ["0.46", "#0a1a16", "1"], ["1", "#173229", "1"]]} />
        </linearGradient>
        <linearGradient id={`${id}n1`} gradientUnits="userSpaceOnUse" x1="0" y1="860" x2="0" y2="550">
          <Stops list={[["0", MID, "0.26"], ["1", MID, "0"]]} />
        </linearGradient>
        <radialGradient id={`${id}n2`} gradientUnits="userSpaceOnUse" cx="1060" cy="276" r="720">
          <Stops list={fall(MID, 0.5)} />
        </radialGradient>

        <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1="1022" y1="277" x2="0" y2="468">
          <Stops list={BEAM_STOPS} />
        </linearGradient>
        <linearGradient id={`${id}z`} gradientUnits="userSpaceOnUse" x1="1022" y1="277" x2="0" y2="468">
          <Stops list={fall(BEAM, 0.2, 1.3)} />
        </linearGradient>
        <linearGradient id={`${id}c`} gradientUnits="userSpaceOnUse" x1="1022" y1="277" x2="200" y2="431">
          <Stops list={fall(WARM, 0.6, 1.6)} />
        </linearGradient>
        <radialGradient id={`${id}h`} gradientUnits="userSpaceOnUse" cx="1060" cy="276" r="440">
          <Stops list={fall(MID, 0.6)} />
        </radialGradient>
        <radialGradient id={`${id}i`} gradientUnits="userSpaceOnUse" cx="1060" cy="276" r="210">
          <Stops list={fall(BEAM, 0.5)} />
        </radialGradient>
        <radialGradient id={`${id}k`} gradientUnits="userSpaceOnUse" cx="1060" cy="276" r="110">
          <Stops list={fall(WARM, 1, 1.5)} />
        </radialGradient>
        <radialGradient id={`${id}s`}>
          <Stops list={fall("#ffffff", 0.9, 2)} />
        </radialGradient>
        <radialGradient id={`${id}g`} cx="0.5" cy="0.5" r="0.75">
          <Stops list={[["0", "#ffffff", "1"], ["0.5", WARM, "1"], ["1", BEAM, "1"]]} />
        </radialGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
          <Stops list={fall(BEAM, 0.4, 1.8)} />
        </linearGradient>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="0">
          <Stops list={PINE_SHADE} />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="0">
          <Stops list={LIGHT_SHADE} />
        </linearGradient>

        {/* The wedge of light: paper inside, a faint mint layer under its edges. */}
        <linearGradient id={`${id}v`} gradientUnits="userSpaceOnUse" x1="1022" y1="277" x2="0" y2="430">
          <Stops list={[["0", "#fffef8", "1"], ["0.3", "#f8f6ee", "1"], ["0.65", PAPER, "1"], ["1", PAPER, "1"]]} />
        </linearGradient>
        <linearGradient id={`${id}e`} gradientUnits="userSpaceOnUse" x1="1022" y1="277" x2="0" y2="430">
          <Stops list={[["0", "#eafff5", "0.6"], ["0.35", "#cfe3db", "0.5"], ["1", BEAM, "0.38"]]} />
        </linearGradient>
        <linearGradient id={`${id}d`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="860">
          <Stops list={fadeStops(topFadeFrom)} />
        </linearGradient>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="860">
          <rect x="0" y="0" width="1280" height="860" fill={url("d")} />
          <MistBanks filter={url("w")} />
        </mask>
        {/* The tower has its own fade and the same banks of mist. */}
        <linearGradient id={`${id}y`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="860">
          <Stops list={towerStops} />
        </linearGradient>
        <mask id={`${id}o`} maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="860">
          <rect x="0" y="0" width="1280" height="860" fill={url("y")} />
          <MistBanks filter={url("w")} />
        </mask>

        <filter id={`${id}w`} {...FIELD}><feGaussianBlur stdDeviation="26" /></filter>
        <filter id={`${id}f`} {...FIELD}><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={`${id}x`} {...FIELD}><feGaussianBlur stdDeviation="2.5" /></filter>
        <filter id={`${id}q`} {...WIDE}><feGaussianBlur stdDeviation="62" /></filter>
        <filter id={`${id}r`} {...WIDE}><feGaussianBlur stdDeviation="26" /></filter>
      </defs>

      <g mask={url("m")}>
        {/* Night, with the air around the lamp in a saturated mid green. It
            starts at 120: left of that the wedge of light covers it in full,
            and the left edge of the field has no dark layer under the paper. */}
        <rect x="120" y="0" width="1160" height="860" fill={url("n0")} />
        <rect x="120" y="550" width="1160" height="310" fill={url("n1")} />
        <circle cx="1060" cy="276" r="720" fill={url("n2")} />
        <circle cx="1060" cy="276" r="440" fill={url("h")} />
        <circle cx="1060" cy="276" r="210" fill={url("i")} />

        {/* Upper edge: 1.5 px left for each px up, the same for both layers, so
            the soft fringe stays left of the menu. */}
        <polygon points="1022,206 261,-300 -300,-300 -300,1160 640,1160 1022,348" fill={url("e")} filter={url("q")} />
        <polygon points="1022,254 189,-300 -300,-300 -300,1160 558,1160 1022,300" fill={url("v")} filter={url("r")} />

        {/* The beam: a wide haze, the beam, a thin bright core. */}
        <polygon points="1022,232 1022,322 0,704 0,246" fill={url("z")} filter={url("w")} />
        <polygon points="1022,254 1022,300 0,604 0,334" fill={url("b")} filter={url("f")} />
        <polygon points="1022,270 1022,284 0,490 0,444" fill={url("c")} filter={url("x")} />
        <circle cx="1060" cy="276" r="110" fill={url("k")} />
      </g>

      {/* The tower: no blur. The mist that takes the night takes its foot. */}
      <g mask={url("o")}>
        {BAND_Y.slice(0, 5).map((y, i) => {
          const next = BAND_Y[i + 1];
          return (
            <polygon
              key={y}
              points={`${TOWER_X - halfWidth(y)},${y} ${TOWER_X + halfWidth(y)},${y} ${TOWER_X + halfWidth(next)},${next} ${TOWER_X - halfWidth(next)},${next}`}
              fill={url(i % 2 ? "l" : "p")}
            />
          );
        })}
        <polygon
          points={`${TOWER_X - halfWidth(330)},330 ${TOWER_X + halfWidth(330)},330 ${TOWER_X + halfWidth(580)},580 ${TOWER_X - halfWidth(580)},580`}
          fill={url("t")}
        />
        <rect x="986" y="310" width="148" height="20" rx="3" fill={DARK} />
        <rect x="1022" y="240" width="76" height="70" fill={url("g")} stroke={DARK} strokeWidth="5" />
        <polygon points="1006,240 1114,240 1060,184" fill={DARK} />
        <line x1="1060" y1="186" x2="1060" y2="162" stroke={DARK} strokeWidth="6" />
        <circle cx="1060" cy="158" r="9" fill={DARK} />
      </g>

      <ellipse cx="1060" cy="275" rx="360" ry="5" fill={url("s")} filter={url("x")} />
      <ellipse cx="1060" cy="275" rx="4" ry="84" fill={url("s")} filter={url("x")} />
      <circle cx="1060" cy="275" r="44" fill={url("s")} />
    </svg>
  );
};

export default BeamScene;
