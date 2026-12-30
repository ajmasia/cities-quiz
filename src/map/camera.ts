import { LngLat, MercatorCoordinate } from "maplibre-gl";

import type { Position } from "../game/locate";

/** A part of the world, as MapLibre measures it: from 0 to 1, starting at the north west. */
interface Area {
  west: number;
  north: number;
  east: number;
  south: number;
}

const { x: west, y: north } = MercatorCoordinate.fromLngLat([-25, 71.5]);
const { x: east, y: south } = MercatorCoordinate.fromLngLat([45, 34]);

/** The area that holds every capital of Europe, with some room around it. */
export const EUROPE: Area = { west, north, east, south };

/** The room around a place that has to be in view, for its marker and the zoom buttons. */
const ROOM = 0.07;

/** Where the map opens. With no zoom of its own, it takes the furthest one, which shows all of Europe. */
export const EUROPE_CENTER = { longitude: 10, latitude: 57 };

/** The borders are too coarse to be seen from closer. */
export const MAX_ZOOM = 7;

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
 * smaller than the area stays inside it, and a larger one moves only while it holds all of it.
 */
function keepCenter(center: number, view: number, start: number, end: number): number {
  const limits = [start + view / 2, end - view / 2];
  const lowest = Math.max(Math.min(...limits), start);
  const highest = Math.min(Math.max(...limits), end);

  return Math.min(Math.max(center, lowest), highest);
}

/** Europe, made larger where it takes to hold these places too: a pin can be far outside it. */
export function europeWith(places: Position[]): Area {
  const points = places.map(({ longitude, latitude }) =>
    MercatorCoordinate.fromLngLat([longitude, latitude]),
  );

  return {
    west: Math.min(EUROPE.west, ...points.map(({ x }) => x - ROOM)),
    north: Math.min(EUROPE.north, ...points.map(({ y }) => y - ROOM)),
    east: Math.max(EUROPE.east, ...points.map(({ x }) => x + ROOM)),
    south: Math.max(EUROPE.south, ...points.map(({ y }) => y + ROOM)),
  };
}

/** The zoom that fits the whole area in a map of this size, whatever its shape. */
export function furthestZoom({ width, height }: Size, area: Area): number {
  const fitted = Math.min(
    (width - 2 * PADDING) / (area.east - area.west),
    (height - 2 * PADDING) / (area.south - area.north),
  );

  return Math.log2(Math.max(fitted, WORLD_SIZE) / WORLD_SIZE);
}

/**
 * Keeps the camera on the area, so zooming out always ends with all of it in view. While the
 * player aims with the centre of the map, that centre can be anywhere in the area.
 */
export function keepInArea(
  size: Size,
  area: Area,
  center: LngLat,
  zoom: number,
  isAiming: boolean,
) {
  const allowedZoom = Math.min(Math.max(zoom, furthestZoom(size, area)), MAX_ZOOM);
  const worldSize = WORLD_SIZE * 2 ** allowedZoom;
  const view = isAiming ? { width: 0, height: 0 } : size;
  const { x, y } = MercatorCoordinate.fromLngLat(center);

  const allowed = new MercatorCoordinate(
    keepCenter(x, view.width / worldSize, area.west, area.east),
    keepCenter(y, view.height / worldSize, area.north, area.south),
  );

  return { center: allowed.toLngLat(), zoom: allowedZoom };
}
