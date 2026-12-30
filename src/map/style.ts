import type { LngLatBoundsLike, StyleSpecification } from "maplibre-gl";

import bordersUrl from "./borders.json?url";

const SEA = "#0f4c63";
const LAND = "#ffffff";

/** What the map shows at first. */
export const EUROPE: LngLatBoundsLike = [
  [-25, 34],
  [45, 71.5],
];

/** How far the map can be moved. The borders reach as far: see AREA in scripts/build-borders.ts. */
export const MAP_BOUNDS: LngLatBoundsLike = [
  [-60, 10],
  [90, 82],
];

/** The borders are too coarse to be seen from closer. */
export const MAX_ZOOM = 7;

/** It has no text layer, so the map shows no names. */
export const mapStyle: StyleSpecification = {
  version: 8,
  sources: { borders: { type: "geojson", data: bordersUrl } },
  layers: [
    { id: "sea", type: "background", paint: { "background-color": SEA } },
    { id: "land", type: "fill", source: "borders", paint: { "fill-color": LAND } },
    {
      id: "borders",
      type: "line",
      source: "borders",
      layout: { "line-join": "round" },
      paint: {
        "line-color": SEA,
        "line-width": ["interpolate", ["linear"], ["zoom"], 2, 0.75, 7, 2],
      },
    },
  ],
};
