// A fine grain over a large colour field, so a gradient does not look flat.
// Decoration only.
interface GrainProps {
  /** Id for the filter. Must differ for each grain on a page. */
  id: string;
  opacity?: number;
  className?: string;
}

const Grain = ({ id, opacity = 0.25, className = "" }: GrainProps) => (
  <svg
    aria-hidden="true"
    focusable="false"
    className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    style={{ opacity, mixBlendMode: "soft-light" }}
  >
    <filter id={id}>
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width="100%" height="100%" filter={`url(#${id})`} />
  </svg>
);

export default Grain;
