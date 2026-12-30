import { LngLat, MercatorCoordinate } from "maplibre-gl";

/** The area that holds every capital of Europe, with some room around it. */
const NORTH_WEST = MercatorCoordinate.fromLngLat([-25, 71.5]);
const SOUTH_EAST = MercatorCoordinate.fromLngLat([45, 34]);

/** Where the map opens. With no zoom of its own, it takes the furthest one, which shows all of Europe. */
export const EUROPE_CENTER = { longitude: 10, latitude: 57 };

/** The borders are too coarse to be seen from closer. */
const MAX_ZOOM = 7;

/** The width of the world in pixels at zoom 0. */
const WORLD_SIZE = 512;

/** Free pixels on each side of Europe when all of it is in view. */
const PADDING = 8;

interface Size {
  width: number;
  height: number;
}

/**
 * Where the centre can be in one direction, given the part of the world that is in view. A view
 * smaller than Europe stays inside it, and a larger one moves only while it holds all of Europe.
 */
function keepCenter(center: number, view: number, start: number, end: number): number {
  const limits = [start + view / 2, end - view / 2];
  const lowest = Math.max(Math.min(...limits), start);
  const highest = Math.min(Math.max(...limits), end);

  return Math.min(Math.max(center, lowest), highest);
}

/**
 * Keeps the camera on Europe. The furthest zoom is the one that fits all of Europe in a map of this
 * size, whatever its shape, so zooming out always ends with every capital in view.
 */
export function keepEurope({ width, height }: Size, center: LngLat, zoom: number) {
  const fitted = Math.min(
    (width - 2 * PADDING) / (SOUTH_EAST.x - NORTH_WEST.x),
    (height - 2 * PADDING) / (SOUTH_EAST.y - NORTH_WEST.y),
  );

  const minZoom = Math.log2(Math.max(fitted, WORLD_SIZE) / WORLD_SIZE);
  const allowedZoom = Math.min(Math.max(zoom, minZoom), MAX_ZOOM);
  const worldSize = WORLD_SIZE * 2 ** allowedZoom;
  const { x, y } = MercatorCoordinate.fromLngLat(center);

  const allowed = new MercatorCoordinate(
    keepCenter(x, width / worldSize, NORTH_WEST.x, SOUTH_EAST.x),
    keepCenter(y, height / worldSize, NORTH_WEST.y, SOUTH_EAST.y),
  );

  return { center: allowed.toLngLat(), zoom: allowedZoom };
}
