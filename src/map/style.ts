import type { LineLayerSpecification, StyleSpecification } from "maplibre-gl";

import bordersUrl from "./borders.json?url";

const SEA = "#0a2f45";
const LAND = "#1f7a8c";
const SHORE = "#7fe3ee";

export const BORDER_OPACITY = 0.75;

/** The time the borders take to come and go, in milliseconds. */
export const BORDER_FADE = 1600;

/**
 * A band of shallow water along the coast. It is solid and not see-through: a see-through line gets
 * darker where it overlaps itself, and draws spikes at every corner of the coast.
 */
function shallows(
  source: "world" | "borders",
  id: string,
  color: string,
  far: number,
  near: number,
): LineLayerSpecification {
  return {
    id: `${source}-${id}`,
    type: "line",
    source,
    layout: { "line-join": "round", "line-cap": "round" },
    paint: {
      "line-color": color,
      "line-width": ["interpolate", ["linear"], ["zoom"], 1, far, 7, near],
    },
  };
}

/** It has no text layer, so the map shows no names. */
export const mapStyle: StyleSpecification = {
  version: 8,
  projection: { type: "vertical-perspective" },
  sky: { "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 4, 0] },
  light: { anchor: "viewport", position: [1.5, 315, 45] },
  sources: {
    // The globe is drawn from one piece, so that turning it never has to load another.
    world: { type: "geojson", data: bordersUrl, maxzoom: 0 },
    borders: { type: "geojson", data: bordersUrl },
  },
  layers: [
    { id: "sea", type: "background", paint: { "background-color": SEA } },
    shallows("world", "far-shore", "#0d3850", 5, 22),
    shallows("world", "shore", "#11455d", 2.5, 11),
    { id: "world-land", type: "fill", source: "world", paint: { "fill-color": LAND } },
    shallows("borders", "shore", "#0f3f57", 4, 16),
    { id: "land", type: "fill", source: "borders", paint: { "fill-color": LAND } },
    {
      id: "marks",
      type: "fill",
      source: "borders",
      filter: ["boolean", false],
      paint: { "fill-color": LAND, "fill-opacity": 0.8 },
    },
    {
      id: "borders",
      type: "line",
      source: "borders",
      layout: { "line-join": "round" },
      paint: {
        "line-color": SHORE,
        "line-opacity": 0,
        "line-opacity-transition": { duration: BORDER_FADE },
        "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.5, 7, 2],
      },
    },
  ],
};

/** The layers that only the globe has, and the ones that only a game has: both at once are slow. */
export const globeLayers = ["world-far-shore", "world-shore", "world-land"];

export const gameLayers = ["borders-shore", "land", "marks", "borders"];
