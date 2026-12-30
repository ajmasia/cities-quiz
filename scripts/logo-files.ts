export const sourcePath = "src/logo.svg";

const ringColor = { light: "#0f4c63", dark: "#fff" };

/** Replaces one part of the logo, and fails if a change to the drawing has removed it. */
function replacePart(svg: string, part: RegExp, replacement: string) {
  if (!part.test(svg)) throw new Error(`The logo has no part that matches ${part}`);

  return svg.replace(part, replacement);
}

/** Fixes the ring's colour, for places whose theme is not the system's. */
export function inScheme(logo: string, scheme: keyof typeof ringColor) {
  return replacePart(
    logo,
    /<style>.*<\/style>/,
    `<style>:root { color: ${ringColor[scheme]} }</style>`,
  );
}

/** The version for 16 pixels: a larger pin, still pointing at the centre, with no dot. */
function simplified(logo: string) {
  const withoutDot = replacePart(logo, /\n *<circle id="dot".*\/>/, "");

  const withLargerPin = replacePart(
    withoutDot,
    /translate\(47 47\) rotate\(135\)/,
    "translate(49 49) rotate(135) scale(1.25)",
  );

  return replacePart(withLargerPin, /viewBox="0 0 64 64"/, 'viewBox="2 2 62 62"');
}

/** The SVG files that come from the logo, by path. */
export function svgFiles(logo: string): Record<string, string> {
  return {
    "public/favicon.svg": simplified(logo),
    "src/logo-white.svg": inScheme(logo, "dark"),
    "docs/logo-light.svg": inScheme(logo, "light"),
    "docs/logo-dark.svg": inScheme(logo, "dark"),
  };
}
