import type {
  FilterSpecification,
  LineLayerSpecification,
  Map as World,
  StyleSpecification,
} from "maplibre-gl";

import { countries, type Area, countriesOf } from "../data/countries";
import { isMotionReduced } from "../fx/motion";
import bordersUrl from "./borders.json?url";

const SEA = "#0a2f45";
const LAND = "#1f7a8c";
const SHORE = "#7fe3ee";

export const BORDER_OPACITY = 0.75;

/** The time the borders take to come and go, in milliseconds. */
export const BORDER_FADE = 1600;

/** Only the globe has Antarctica: it has no capital, and a flat map stretches it along its foot. */
const ANTARCTICA: FilterSpecification = ["==", ["get", "code"], "AQ"];

const THE_REST: FilterSpecification = ["!=", ["get", "code"], "AQ"];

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
  filter = THE_REST,
): LineLayerSpecification {
  return {
    id: `${source}-${id}`,
    type: "line",
    source,
    filter,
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
    capitals: {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: countries.map(({ code, capital: { longitude, latitude } }) => ({
          type: "Feature",
          properties: { code },
          geometry: { type: "Point", coordinates: [longitude, latitude] },
        })),
      },
    },
  },
  layers: [
    { id: "sea", type: "background", paint: { "background-color": SEA } },
    shallows("world", "far-shore", "#0d3850", 5, 22),
    shallows("world", "shore", "#11455d", 2.5, 11),
    {
      id: "world-land",
      type: "fill",
      source: "world",
      filter: THE_REST,
      paint: { "fill-color": LAND },
    },
    shallows("world", "ice-far-shore", "#0d3850", 5, 22, ANTARCTICA),
    shallows("world", "ice-shore", "#11455d", 2.5, 11, ANTARCTICA),
    {
      id: "world-ice",
      type: "fill",
      source: "world",
      filter: ANTARCTICA,
      paint: { "fill-color": LAND },
    },
    shallows("borders", "shore", "#0f3f57", 4, 16),
    {
      id: "land",
      type: "fill",
      source: "borders",
      filter: THE_REST,
      paint: { "fill-color": LAND },
    },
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
      filter: THE_REST,
      layout: { "line-join": "round" },
      paint: {
        "line-color": SHORE,
        "line-opacity": 0,
        "line-opacity-transition": { duration: BORDER_FADE },
        "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.5, 7, 2],
      },
    },
    {
      id: "capitals",
      type: "circle",
      source: "capitals",
      layout: { visibility: "none" },
      paint: {
        "circle-color": "#fff",
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 2.5, 7, 6],
        "circle-stroke-color": "#06202e",
        "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 1, 1, 7, 2.5],
      },
    },
  ],
};

/** Shows a point on each capital of an area, or on none. */
export function showCapitals(world: World, area: Area | undefined) {
  if (area) {
    const codes = countriesOf(area).map(({ code }) => code);

    world.setFilter("capitals", ["in", ["get", "code"], ["literal", codes]]);
  }

  world.setLayoutProperty("capitals", "visibility", area ? "visible" : "none");
}

/** The layers that only the globe has, and the ones that only a game has: both at once are slow. */
export const globeLayers = [
  "world-far-shore",
  "world-shore",
  "world-land",
  "world-ice-far-shore",
  "world-ice-shore",
  "world-ice",
];

/** The layers of Antarctica, with the property that makes each one fade. */
const iceLayers = [
  ["world-ice-far-shore", "line-opacity"],
  ["world-ice-shore", "line-opacity"],
  ["world-ice", "fill-opacity"],
] as const;

/** How long Antarctica takes to come and go. It is gone before the globe starts to become flat. */
const ICE_FADE = 1000;

export const gameLayers = ["borders-shore", "land", "marks", "borders"];

export function showAntarctica(world: World, isVisible: boolean) {
  const transition = { duration: isMotionReduced() ? 0 : ICE_FADE, delay: 0 };

  for (const [layer, opacity] of iceLayers) {
    world.setPaintProperty(layer, `${opacity}-transition`, transition);
    world.setPaintProperty(layer, opacity, isVisible ? 1 : 0);
  }
}
