/**
 * Builds src/map/borders.json from Natural Earth. See docs/data.md.
 *
 * Usage: npm run data:borders
 */
import { writeFile } from "node:fs/promises";

type Position = [number, number];
type Polygon = Position[][];

interface SourceFeature {
  properties: { ISO_A2_EH: string };
  geometry:
    | { type: "Polygon"; coordinates: Polygon }
    | { type: "MultiPolygon"; coordinates: Polygon[] };
}

const SOURCE =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson";

const OUTPUT = new URL("../src/map/borders.json", import.meta.url);

/** Europe with room around it. It must cover MAP_BOUNDS in src/map/style.ts. */
const AREA = { west: -60, south: 10, east: 90, north: 82 };

/** A point inside Crimea, which Natural Earth draws as part of Russia. */
const CRIMEA: Position = [34.2, 45.2];

function box(ring: Position[]) {
  const longitudes = ring.map(([longitude]) => longitude);
  const latitudes = ring.map(([, latitude]) => latitude);

  return {
    west: Math.min(...longitudes),
    south: Math.min(...latitudes),
    east: Math.max(...longitudes),
    north: Math.max(...latitudes),
  };
}

function outerRing(polygon: Polygon): Position[] {
  const [ring] = polygon;

  if (!ring) throw new Error("A polygon has no outer ring");

  return ring;
}

function isInArea(polygon: Polygon): boolean {
  const { west, south, east, north } = box(outerRing(polygon));

  return west < AREA.east && east > AREA.west && south < AREA.north && north > AREA.south;
}

/** Whether the point is inside the polygon's outer ring: a line from it crosses the ring an odd number of times. */
function contains(polygon: Polygon, [longitude, latitude]: Position): boolean {
  const ring = outerRing(polygon);

  const crossings = ring.filter(([x, y], index) => {
    const [nextX, nextY] = ring[(index + 1) % ring.length] ?? [x, y];

    return (
      y > latitude !== nextY > latitude &&
      longitude < x + ((latitude - y) / (nextY - y)) * (nextX - x)
    );
  });

  return crossings.length % 2 === 1;
}

/** Joins two rings that share one stretch of border, point by point, and drops that stretch. */
function joinRings(first: Position[], second: Position[]): Position[] {
  const secondKeys = new Set(second.map(String));
  const firstKeys = new Set(first.map(String));

  // The points of a ring from the end of the shared stretch round to its start, both included.
  const ownStretch = (ring: Position[], shared: Set<string>): Position[] => {
    const open = ring.slice(0, -1);
    const isShared = (index: number) => shared.has(String(open.at(index % open.length)));
    const starts = [...open.keys()].filter((index) => isShared(index) && !isShared(index + 1));
    const [start, ...others] = starts;

    if (start === undefined || others.length > 0) {
      throw new Error("The rings do not share exactly one stretch of border");
    }

    const turned = [...open.slice(start), ...open.slice(0, start)];
    const end = turned.findIndex((point, index) => index > 0 && shared.has(String(point)));

    return turned.slice(0, end + 1);
  };

  const outline = ownStretch(first, secondKeys);
  const added = ownStretch(second, firstKeys);

  if (String(outline.at(-1)) !== String(added[0]) || String(outline[0]) !== String(added.at(-1))) {
    throw new Error("The ends of the shared border do not match");
  }

  return [...outline, ...added.slice(1)];
}

function round(polygon: Polygon): Polygon {
  const { west, east } = box(outerRing(polygon));
  // About 1 km for most countries, and 100 m for the ones that 1 km would deform.
  const decimals = east - west < 0.5 ? 3 : 2;

  return polygon.map((ring) => {
    const rounded = ring.map((point): Position => [
      Number(point[0].toFixed(decimals)),
      Number(point[1].toFixed(decimals)),
    ]);

    return rounded.filter((point, index) => String(point) !== String(rounded[index - 1]));
  });
}

const response = await fetch(SOURCE);

if (!response.ok) throw new Error(`${SOURCE} answered ${response.status}`);

const source = (await response.json()) as { features: SourceFeature[] };

const countries = source.features.map(({ properties, geometry }) => ({
  // Natural Earth writes -99 for a territory with no ISO code.
  code: properties.ISO_A2_EH === "-99" ? null : properties.ISO_A2_EH,
  polygons: geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates,
}));

const russia = countries.find(({ code }) => code === "RU");
const ukraine = countries.find(({ code }) => code === "UA");

if (!russia || !ukraine) throw new Error("Russia or Ukraine is missing");

const crimea = russia.polygons.find((polygon) => contains(polygon, CRIMEA));
const mainland = ukraine.polygons.toSorted((a, b) => outerRing(b).length - outerRing(a).length)[0];

if (!crimea || !mainland) throw new Error("Crimea or the mainland of Ukraine is missing");

russia.polygons = russia.polygons.filter((polygon) => polygon !== crimea);
mainland[0] = joinRings(outerRing(mainland), outerRing(crimea));

const features = countries
  .map(({ code, polygons }) => ({ code, polygons: polygons.filter(isInArea) }))
  .filter(({ polygons }) => polygons.length > 0)
  .map(({ code, polygons }) => ({
    type: "Feature",
    properties: { code },
    geometry: { type: "MultiPolygon", coordinates: polygons.map(round) },
  }));

await writeFile(OUTPUT, `${JSON.stringify({ type: "FeatureCollection", features })}\n`);

console.log(`${features.length} countries and territories written`);
