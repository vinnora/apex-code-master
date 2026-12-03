// Orbi, the Vinnora pangolin. Poses are cut-out WebP files in public/brand/orbi at 240 and 480 px.

// Sources live in mascot-image/ (named after docs/brand/mascot-prompts.md); exports are trimmed WebP.
// Width and height of each pose at the 480 px export, so the browser reserves the right box.
const DIMENSIONS = {
  "idle-wave": [407, 480],
  thinking: [395, 480],
  "curl-ball": [464, 480],
  "curl-peek": [464, 480],
  "running-tests": [471, 480],
  "success-jump": [434, 480],
  "partial-pass": [346, 480],
  "tests-failed": [495, 480],
  "compile-error": [420, 480],
  exception: [482, 480],
  "governor-limit": [253, 480],
  timeout: [397, 480],
  "install-app": [366, 480],
  "connect-org": [508, 480],
  connected: [342, 480],
  "not-found": [348, 480],
  "level-beginner": [484, 480],
  "level-intermediate": [450, 480],
  "level-master": [359, 480],
} as const satisfies Record<string, readonly [number, number]>;

export type OrbiPose = keyof typeof DIMENSIONS;

export const ORBI_POSES = Object.keys(DIMENSIONS) as OrbiPose[];

export default function Orbi({
  pose,
  height,
  className = "",
  alt = "",
  priority = false,
}: {
  pose: OrbiPose;
  /** Rendered height in CSS pixels. */
  height: number;
  className?: string;
  /** Leave empty when the text beside Orbi already says what is happening. */
  alt?: string;
  priority?: boolean;
}) {
  const [w, h] = DIMENSIONS[pose];
  const width = Math.round((w / h) * height);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={`orbi ${className}`}
      src={`/brand/orbi/orbi-${pose}-240.webp`}
      srcSet={`/brand/orbi/orbi-${pose}-240.webp 1x, /brand/orbi/orbi-${pose}-480.webp 2x`}
      width={width}
      height={height}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
    />
  );
}

// The Vinnora wordmark: black for light themes, white for dark themes.
export function VinnoraLogo({ height = 14, className = "" }: { height?: number; className?: string }) {
  const width = Math.round((258 / 66) * height);
  return (
    <span className={`vinnora-logo ${className}`} role="img" aria-label="Vinnora">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="on-light" src="/brand/vinnora-logo.svg" width={width} height={height} alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="on-dark" src="/brand/vinnora-logo-white.svg" width={width} height={height} alt="" />
    </span>
  );
}
