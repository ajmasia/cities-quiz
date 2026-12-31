import type {
  ExpressionSpecification,
  FilterSpecification,
  LineLayerSpecification,
  Map as World,
  StyleSpecification,
} from "maplibre-gl";

import { countries, type Area, countriesOf } from "../data/countries";
import { isMotionReduced } from "../fx/motion";
import bordersUrl from "./borders.json?url";
import type { Layers } from "./layers";
import { RELIEF_PROTOCOL } from "./relief";

const SEA = "#0a2f45";

export const LAND = "#1f7a8c";

const SHORE = "#7fe3ee";

/** The borders over the relief, where the ones of always would be lost on a slope in the light. */
export const BORDER_ON_RELIEF = "#dff6fa";

const BORDER_OPACITY = 0.75;

/** The time the borders and the layers take to come and go, in milliseconds. */
export const LAYER_FADE = 1600;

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

const FADE = { duration: LAYER_FADE };

/** From far away, only the large rivers and lakes: all of them would cover the land. */
const IS_LARGE_ENOUGH: FilterSpecification = [
  "<=",
  ["get", "rank"],
  ["step", ["zoom"], 3, 2, 5, 3, 6],
];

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
    // It stays empty until the player turns it on.
    rivers: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    // MapLibre asks for its pictures only while its layer is visible.
    relief: {
      type: "raster",
      tiles: [`${RELIEF_PROTOCOL}://{z}/{x}/{y}`],
      // The pictures have twice these pixels, for the screens that show them.
      tileSize: 256,
      maxzoom: 4,
    },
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
    // With no borders, the coast keeps its line: the land covers the half that is not over the sea.
    {
      id: "coast",
      type: "line",
      source: "borders",
      filter: THE_REST,
      layout: { "line-join": "round" },
      paint: {
        "line-color": SHORE,
        "line-opacity": 0,
        "line-opacity-transition": FADE,
        "line-width": ["interpolate", ["linear"], ["zoom"], 1, 1, 7, 4],
      },
    },
    {
      id: "land",
      type: "fill",
      source: "borders",
      filter: THE_REST,
      paint: { "fill-color": LAND },
    },
    {
      id: "relief",
      type: "raster",
      source: "relief",
      layout: { visibility: "none" },
      paint: { "raster-opacity": 0, "raster-opacity-transition": FADE },
    },
    {
      id: "rivers",
      type: "line",
      source: "rivers",
      filter: ["all", ["==", ["geometry-type"], "LineString"], IS_LARGE_ENOUGH],
      layout: { visibility: "none", "line-join": "round", "line-cap": "round" },
      paint: {
        "line-color": SEA,
        "line-opacity": 0,
        "line-opacity-transition": FADE,
        "line-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          1,
          ["interpolate", ["linear"], ["get", "rank"], 1, 1, 6, 0.4],
          7,
          ["interpolate", ["linear"], ["get", "rank"], 1, 5, 6, 2.5],
        ],
      },
    },
    {
      id: "lakes",
      type: "fill",
      source: "rivers",
      filter: ["all", ["==", ["geometry-type"], "Polygon"], IS_LARGE_ENOUGH],
      layout: { visibility: "none" },
      paint: { "fill-color": SEA, "fill-opacity": 0, "fill-opacity-transition": FADE },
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
        "line-opacity-transition": FADE,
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

/** What a game draws with these layers of the player. */
const layersOf = ({ borders, rivers, relief }: Layers): string[] => [
  "borders-shore",
  "land",
  "marks",
  borders ? "borders" : "coast",
  ...(relief ? ["relief"] : []),
  ...(rivers ? ["rivers", "lakes"] : []),
];

const ALL: Layers = { borders: true, rivers: true, relief: true };

const gameLayers = [...new Set([...layersOf(ALL), ...layersOf({ ...ALL, borders: false })])];

/** The relief goes away before its pixels can be seen. */
const RELIEF_OPACITY: ExpressionSpecification = ["interpolate", ["linear"], ["zoom"], 5, 1, 7.5, 0];

/** How each layer of a game that comes and goes with the flight is seen. */
const opacities = (hasRelief: boolean) =>
  [
    ["borders", "line-opacity", hasRelief ? 1 : BORDER_OPACITY],
    ["coast", "line-opacity", BORDER_OPACITY],
    ["rivers", "line-opacity", 1],
    ["lakes", "fill-opacity", 1],
    ["relief", "raster-opacity", RELIEF_OPACITY],
  ] as const;

export function setVisible(world: World, layers: string[], isVisible: boolean) {
  for (const layer of layers) {
    world.setLayoutProperty(layer, "visibility", isVisible ? "visible" : "none");
  }
}

/** Draws the map of a game with the layers that the player has turned on. */
export function showLayers(world: World, layers: Layers) {
  const shown = layersOf(layers);

  for (const layer of gameLayers) setVisible(world, [layer], shown.includes(layer));

  for (const [layer, property, opacity] of opacities(layers.relief)) {
    world.setPaintProperty(layer, property, opacity);
  }

  world.setPaintProperty("borders", "line-color", layers.relief ? BORDER_ON_RELIEF : SHORE);
}

/** From space there are only continents: the rest fades, and later `hideLayers` takes it away. */
export function fadeLayers(world: World) {
  for (const [layer, property] of opacities(false)) world.setPaintProperty(layer, property, 0);
}

export const hideLayers = (world: World) => setVisible(world, gameLayers, false);

export function showAntarctica(world: World, isVisible: boolean) {
  const transition = { duration: isMotionReduced() ? 0 : ICE_FADE, delay: 0 };

  for (const [layer, opacity] of iceLayers) {
    world.setPaintProperty(layer, `${opacity}-transition`, transition);
    world.setPaintProperty(layer, opacity, isVisible ? 1 : 0);
  }
}
