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

/** Europe with room around it: the part of the map that can be seen from close. */
const DETAILED = { west: -60, south: 10, east: 90, north: 82 };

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
  const isSmall = east - west < 0.5;

  // It depends on the point and not on its country, so that neighbours keep the same border.
  const decimalsFor = ([longitude, latitude]: Position): number => {
    const isDetailed =
      longitude > DETAILED.west &&
      longitude < DETAILED.east &&
      latitude > DETAILED.south &&
      latitude < DETAILED.north;

    // About 10 km far from Europe and 1 km in it, or 100 m for the shapes that 1 km would deform.
    if (!isDetailed) return 1;

    return isSmall ? 3 : 2;
  };

  return polygon
    .map((ring) => {
      const rounded = ring.map((point): Position => {
        const decimals = decimalsFor(point);

        return [Number(point[0].toFixed(decimals)), Number(point[1].toFixed(decimals))];
      });

      return rounded.filter((point, index) => String(point) !== String(rounded[index - 1]));
    })
    .filter((ring) => ring.length > 3);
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
  .map(({ code, polygons }) => ({
    type: "Feature",
    properties: { code },
    geometry: {
      type: "MultiPolygon",
      // An island too small for its precision is left with no ring.
      coordinates: polygons.map(round).filter((polygon) => polygon.length > 0),
    },
  }))
  .filter(({ geometry }) => geometry.coordinates.length > 0);

await writeFile(OUTPUT, `${JSON.stringify({ type: "FeatureCollection", features })}\n`);

console.log(`${features.length} countries and territories written`);
