import type { StyleSpecification } from "maplibre-gl";

import bordersUrl from "./borders.json?url";

const SEA = "#0f4c63";
const LAND = "#ffffff";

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
