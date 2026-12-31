/**
 * Builds src/map/rivers.json, with the rivers and the lakes, from Natural Earth. See docs/data.md.
 *
 * Usage: npm run data:rivers
 */
import { writeFile } from "node:fs/promises";

type Line = [number, number][];

interface SourceFeature {
  properties: { scalerank: number };
  geometry: { type: string; coordinates: Line[] };
}

const SOURCE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson";
const OUTPUT = new URL("../src/map/rivers.json", import.meta.url);

/** About 1 km, as the borders: many of them follow a river. */
const DECIMALS = 2;

function round(line: Line): Line {
  const rounded = line.map(
    ([longitude, latitude]) =>
      [Number(longitude.toFixed(DECIMALS)), Number(latitude.toFixed(DECIMALS))] as Line[number],
  );

  return rounded.filter((point, index) => String(point) !== String(rounded[index - 1]));
}

/** The shapes of one file. A shape too small for its precision is left out. */
async function download(name: string, type: "MultiLineString" | "Polygon", fewest: number) {
  const response = await fetch(`${SOURCE}/${name}.geojson`);

  if (!response.ok) throw new Error(`${response.url} answered ${response.status}`);

  const { features } = (await response.json()) as { features: SourceFeature[] };

  return features
    .map(({ properties: { scalerank: rank }, geometry }) => {
      if (geometry.type !== type) throw new Error(`${name} has a ${geometry.type}`);

      const coordinates = geometry.coordinates.map(round).filter((line) => line.length >= fewest);

      // Only how large each one is, and no name.
      return { type: "Feature", properties: { rank }, geometry: { type, coordinates } };
    })
    .filter(({ geometry }) => geometry.coordinates.length > 0);
}

const [rivers, lakes] = await Promise.all([
  download("ne_50m_rivers_lake_centerlines", "MultiLineString", 2),
  download("ne_50m_lakes", "Polygon", 4),
]);

const features = [...rivers, ...lakes];

await writeFile(OUTPUT, `${JSON.stringify({ type: "FeatureCollection", features })}\n`);

console.log(`${rivers.length} rivers and ${lakes.length} lakes written`);
