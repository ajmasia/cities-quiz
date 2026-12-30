import { LngLat, MercatorCoordinate } from "maplibre-gl";

import type { Position } from "../game/locate";

/** A part of the world, as MapLibre measures it: from 0 to 1, starting at the north west. */
export interface Area {
  west: number;
  north: number;
  east: number;
  south: number;
}

const NORTH_WEST = MercatorCoordinate.fromLngLat([-25, 71.5]);
const SOUTH_EAST = MercatorCoordinate.fromLngLat([45, 34]);

/** The area that holds every capital of Europe, with some room around it. */
export const EUROPE: Area = {
  west: NORTH_WEST.x,
  north: NORTH_WEST.y,
  east: SOUTH_EAST.x,
  south: SOUTH_EAST.y,
};

/** The room around a place that has to be in view, for its marker and the zoom buttons. */
const ROOM = 0.07;

/** The borders are too coarse to be seen from closer. */
export const MAX_ZOOM = 7;

/** The width of the world in pixels at zoom 0. */
const WORLD_SIZE = 512;

/** Free pixels on each side of Europe when all of it is in view. */
const PADDING = 8;

export interface Size {
  width: number;
  height: number;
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

const clamp = (value: number, lowest: number, highest: number) =>
  Math.min(Math.max(value, lowest), highest);

/** Keeps the centre of the map in the area, and the zoom between all of it and the closest one. */
export function keepInArea(size: Size, area: Area, center: LngLat, zoom: number) {
  const { x, y } = MercatorCoordinate.fromLngLat(center);

  const allowed = new MercatorCoordinate(
    clamp(x, area.west, area.east),
    clamp(y, area.north, area.south),
  );

  return { center: allowed.toLngLat(), zoom: clamp(zoom, furthestZoom(size, area), MAX_ZOOM) };
}

export function centreOf({ west, east, north, south }: Area): LngLat {
  return new MercatorCoordinate((west + east) / 2, (north + south) / 2).toLngLat();
}

/** Where every question starts, with all of Europe in view. */
export const EUROPE_CENTER = centreOf(EUROPE);
