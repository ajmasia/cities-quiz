/**
 * Builds src/map/borders.json from Natural Earth. See docs/data.md.
 *
 * Usage: npm run data:borders
 */
import { writeFile } from "node:fs/promises";

type Position = [number, number];
type Polygon = Position[][];

interface SourceFeature {
  properties: { ISO_A2_EH: string; NAME: string };
  geometry:
    | { type: "Polygon"; coordinates: Polygon }
    | { type: "MultiPolygon"; coordinates: Polygon[] };
}

const SOURCE =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_admin_0_countries.geojson";

const OUTPUT = new URL("../src/map/borders.json", import.meta.url);

/** Nobody is asked about it, so it keeps the precision that is enough for the globe. */
const COARSE = "AQ";

/** A point inside Crimea, which Natural Earth draws as part of Russia. */
const CRIMEA: Position = [34.2, 45.2];

/**
 * The border between Israel and the Golan Heights, from Lebanon to Jordan. Natural Earth has it in
 * its file of disputed areas.
 */
const GOLAN: Position[] = [
  [35.787459, 33.369772],
  [35.734439, 33.332591],
  [35.627211, 33.275049],
  [35.602871, 33.240607],
  [35.64075, 33.200196],
  [35.635272, 33.118341],
  [35.600597, 33.039586],
  [35.577291, 33.009613],
  [35.588557, 32.952769],
  [35.614498, 32.890861],
  [35.632895, 32.866573],
  [35.635686, 32.8073],
  [35.608142, 32.759784],
  [35.591657, 32.722654],
  [35.611243, 32.682062],
  [35.734439, 32.728881],
  [35.787253, 32.734927],
];

/** The border between Morocco and Western Sahara, a parallel from the ocean to Algeria. */
const SAHARA: Position[] = [
  [-13.17, 27.667],
  [-8.67, 27.667],
];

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

/** Cuts a ring in two along a line that crosses it, from its point nearest to each end of the line. */
function cut(ring: Position[], line: Position[]): [Position[], Position[]] {
  const open = ring.slice(0, -1);

  const nearest = ([x, y]: Position) =>
    open.reduce(
      (best, [pointX, pointY], index) => {
        const distance = Math.hypot(pointX - x, pointY - y);

        return distance < best.distance ? { index, distance } : best;
      },
      { index: 0, distance: Infinity },
    ).index;

  const [start, end] = [line[0], line.at(-1)].map((point) => nearest(point!)) as [number, number];
  const turned = [...open.slice(start), ...open.slice(0, start)];
  const length = (end - start + open.length) % open.length;
  const inner = line.slice(1, -1);
  const first = [...turned.slice(0, length + 1), ...inner.toReversed()];
  const second = [...turned.slice(length), turned[0]!, ...inner];

  return [
    [...first, first[0]!],
    [...second, second[0]!],
  ];
}

/** Whether a point is on the straight line between its neighbours, so that the shape is the same without it. */
function isSpare([x, y]: Position, before: Position | undefined, after: Position | undefined) {
  if (!before || !after) return false;

  const turn = (x - before[0]) * (after[1] - y) - (y - before[1]) * (after[0] - x);
  const goesOn = (x - before[0]) * (after[0] - x) + (y - before[1]) * (after[1] - y) > 0;

  return Math.abs(turn) < 1e-9 && goesOn;
}

function round(polygon: Polygon, isCoarse: boolean): Polygon {
  const { west, east } = box(outerRing(polygon));
  const isSmall = east - west < 0.5;

  // About 1 km, or 100 m for the shapes that 1 km would deform, and 10 km for the coarse ones.
  const detail = isSmall ? 3 : 2;
  const decimals = isCoarse ? 1 : detail;

  return polygon
    .map((ring) => {
      const rounded = ring.map(([longitude, latitude]): Position => [
        Number(longitude.toFixed(decimals)),
        Number(latitude.toFixed(decimals)),
      ]);

      return rounded
        .filter((point, index) => String(point) !== String(rounded[index - 1]))
        .filter((point, index, points) => !isSpare(point, points[index - 1], points[index + 1]));
    })
    .filter((ring) => ring.length > 3);
}

const response = await fetch(SOURCE);

if (!response.ok) throw new Error(`${SOURCE} answered ${response.status}`);

const source = (await response.json()) as { features: SourceFeature[] };

interface Territory {
  code: string | null;
  name: string;
  polygons: Polygon[];
}

const territories = source.features.map(({ properties, geometry }): Territory => ({
  // Natural Earth writes -99 for a territory with no ISO code.
  code: properties.ISO_A2_EH === "-99" ? null : properties.ISO_A2_EH,
  name: properties.NAME,
  polygons: geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates,
}));

function territory(name: string): Territory {
  const found = territories.find((candidate) => candidate.name === name);

  if (!found) throw new Error(`${name} is missing`);

  return found;
}

/** The largest shape of a territory, without its islands. */
function mainlandOf(name: string): Polygon {
  const [largest] = territory(name).polygons.toSorted(
    (a, b) => outerRing(b).length - outerRing(a).length,
  );

  if (!largest) throw new Error(`${name} has no shape`);

  return largest;
}

/** Adds a shape to the mainland it shares a border with. */
function give(name: string, ring: Position[]) {
  const mainland = mainlandOf(name);

  mainland[0] = joinRings(outerRing(mainland), ring);
}

// Natural Earth draws who controls a place, and the game follows the United Nations.
const russia = territory("Russia");
const crimea = russia.polygons.find((polygon) => contains(polygon, CRIMEA));

if (!crimea) throw new Error("Crimea is missing");

russia.polygons = russia.polygons.filter((polygon) => polygon !== crimea);
give("Ukraine", outerRing(crimea));

const israel = mainlandOf("Israel");
const [golan, restOfIsrael] = cut(outerRing(israel), GOLAN);

israel[0] = restOfIsrael;
give("Syria", golan);

const morocco = mainlandOf("Morocco");
const [restOfMorocco, sahara] = cut(outerRing(morocco), SAHARA);

morocco[0] = restOfMorocco;
give("W. Sahara", sahara);

const somaliland = territory("Somaliland");

give("Somalia", outerRing(mainlandOf("Somaliland")));

/** How near a point has to be to the 180th meridian to be on the cut, in degrees. */
const CUT_WIDTH = 0.005;

const isOnCut = ([longitude]: Position) => Math.abs(longitude) > 180 - CUT_WIDTH;

/** The points of a ring from one end of its cut round to the other, both included. */
function fromCutToCut(ring: Position[]): Position[] {
  const open = ring.slice(0, -1);
  const start = open.findIndex(
    (point, index) => isOnCut(point) && !isOnCut(open.at(index + 1 - open.length)!),
  );
  const turned = [...open.slice(start), ...open.slice(0, start)];

  return turned.slice(0, turned.findIndex((point, index) => index > 0 && isOnCut(point)) + 1);
}

/**
 * Natural Earth cuts the land that crosses the 180th meridian in two, and the cut would be drawn as a
 * border. Here each eastern part goes on beyond 180, joined to the western one. The two sides of a cut
 * do not match point by point, so it takes the ends of the western one.
 */
function joinOverMeridian(name: string) {
  const whole = territory(name);
  const sides = whole.polygons.filter((polygon) => outerRing(polygon).some(isOnCut));
  const isEast = (polygon: Polygon) => outerRing(polygon).every(([longitude]) => longitude < 0);

  for (const east of sides.filter(isEast)) {
    const beyond = fromCutToCut(outerRing(east)).map(([x, y]): Position => [x + 360, y]);

    const west = sides.find((polygon) => {
      const end = fromCutToCut(outerRing(polygon)).at(-1)!;

      return !isEast(polygon) && Math.abs(end[1] - beyond[0]![1]) < 0.05;
    });

    if (!west) throw new Error(`${name} has no other side of the 180th meridian`);

    const before = fromCutToCut(outerRing(west));

    west[0] = [...before, ...beyond.slice(1, -1), before[0]!];
    whole.polygons = whole.polygons.filter((polygon) => polygon !== east);
  }
}

joinOverMeridian("Russia");
joinOverMeridian("Fiji");

const features = territories
  .filter((candidate) => candidate !== somaliland)
  .map(({ code, polygons }) => ({
    type: "Feature",
    properties: { code },
    geometry: {
      type: "MultiPolygon",
      // An island too small for its precision is left with no ring.
      coordinates: polygons
        .map((polygon) => round(polygon, code === COARSE))
        .filter((polygon) => polygon.length > 0),
    },
  }))
  .filter(({ geometry }) => geometry.coordinates.length > 0);

await writeFile(OUTPUT, `${JSON.stringify({ type: "FeatureCollection", features })}\n`);

console.log(`${features.length} countries and territories written`);
