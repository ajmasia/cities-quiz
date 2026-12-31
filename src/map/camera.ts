import { LngLat, MercatorCoordinate } from "maplibre-gl";

import type { Area } from "../data/countries";
import type { Position } from "../game/locate";
import extents from "./extents.json" with { type: "json" };

/**
 * A part of the world, as MapLibre measures it: from 0 to 1, starting at the north west. One that
 * goes over the 180th meridian ends beyond 1.
 */
export interface Region {
  west: number;
  north: number;
  east: number;
  south: number;
  /** What goes in the middle of a window with height to spare, when it is not the middle of the region. */
  middle?: number;
}

function regionOf(west: number, north: number, east: number, south: number): Region {
  const start = MercatorCoordinate.fromLngLat([west, north]);
  const end = MercatorCoordinate.fromLngLat([east, south]);

  return { west: start.x, north: start.y, east: end.x, south: end.y };
}

/** What each area shows: every capital of it, with some room around for the zoom buttons. */
export const regions: Record<Area, Region> = {
  africa: regionOf(-30, 40, 66, -37),
  america: regionOf(-128, 54, -30, -54),
  asia: regionOf(24, 57, 150, -14),
  europe: regionOf(-25, 71.5, 45, 34),
  oceania: regionOf(111, 18, 199, -48),
  // It leaves out the middle of the Pacific, which has no capital, so that the rest is larger.
  // On a phone held upright all the land is in view, from Greenland to Cape Horn, and it is centred.
  world: { ...regionOf(-126, 72, 200, -50), middle: 0.365 },
};

/** The room around a place that has to be in view, for its marker and the zoom buttons. */
const ROOM = 0.07;

/** The borders are too coarse to be seen from closer. */
export const MAX_ZOOM = 9;

/** The width of the world in pixels at zoom 0. */
const WORLD_SIZE = 512;

/** Free pixels on each side of the region when all of it is in view. */
const PADDING = 8;

export interface Size {
  width: number;
  height: number;
}

const middleOf = ({ west, east }: Region) => (west + east) / 2;

/** The same place in the turn round the world where the region is. */
export const inTurnOf = (region: Region, x: number) => x - Math.round(x - middleOf(region));

/** The same longitude, beyond 180 if it takes, in the turn round the world where the region is. */
export const longitudeIn = (region: Region, longitude: number) =>
  360 * inTurnOf(region, (longitude + 180) / 360) - 180;

/** The region, made larger where it takes to hold these places too: a pin can be far outside it. */
export function regionWith(region: Region, places: Position[]): Region {
  const points = places.map(({ longitude, latitude }) =>
    MercatorCoordinate.fromLngLat([longitude, latitude]),
  );

  // They move together, to keep the short way between them.
  const turns = Math.round((points[0]?.x ?? 0) - middleOf(region));

  return {
    west: Math.min(region.west, ...points.map(({ x }) => x - turns - ROOM)),
    north: Math.min(region.north, ...points.map(({ y }) => y - ROOM)),
    east: Math.max(region.east, ...points.map(({ x }) => x - turns + ROOM)),
    south: Math.max(region.south, ...points.map(({ y }) => y + ROOM)),
  };
}

/** The zoom that fits the whole region in a map of this size, whatever its shape. */
export function furthestZoom({ width, height }: Size, region: Region): number {
  const fitted = Math.min(
    (width - 2 * PADDING) / Math.min(region.east - region.west, 1),
    (height - 2 * PADDING) / (region.south - region.north),
  );

  return Math.log2(Math.max(fitted, 1) / WORLD_SIZE);
}

const clamp = (value: number, lowest: number, highest: number) =>
  Math.min(Math.max(value, lowest), highest);

/** Keeps the centre of the map in the region, and the zoom between all of it and the closest one. */
export function keepInRegion(size: Size, region: Region, center: LngLat, zoom: number) {
  const { x, y } = MercatorCoordinate.fromLngLat(center);
  // The centre may be in another turn round the world.
  const near = inTurnOf(region, x);

  const allowed = new MercatorCoordinate(
    // One as wide as the world has no edge at its sides.
    region.east - region.west >= 1 ? near : clamp(near, region.west, region.east),
    clamp(y, region.north, region.south),
  );

  return {
    center: allowed.toLngLat().wrap(),
    zoom: clamp(zoom, furthestZoom(size, region), MAX_ZOOM),
  };
}

/** The furthest the player can turn the globe to a pole, in degrees. */
const MAX_LATITUDE = 70;

/**
 * Keeps the centre of the globe away from the poles. Near them it takes a zoom under -2 to keep its
 * size, which the steps of a flight cannot set, and the flight would start with a jump.
 */
export const keepOffPoles = ({ lng, lat }: LngLat, zoom: number) => ({
  center: new LngLat(lng, clamp(lat, -MAX_LATITUDE, MAX_LATITUDE)),
  zoom,
});

/** Where every question starts, with all of the region in view. */
export function centreOf(size: Size, region: Region): LngLat {
  const { north, south, middle = (north + south) / 2 } = region;
  const world = WORLD_SIZE * 2 ** furthestZoom(size, region);
  // How far it can go up or down with all of the region still in view.
  const spare = Math.max((size.height - 2 * PADDING) / world - (south - north), 0) / 2;
  const centre = (north + south) / 2;

  return new MercatorCoordinate(middleOf(region), clamp(middle, centre - spare, centre + spare))
    .toLngLat()
    .wrap();
}

/** Free pixels at the sides of a country when it is chosen. The zoom buttons are on the right. */
const SIDES = { left: 48, right: 80 };

/** A country smaller than this, in pixels, makes the map come closer. */
const SMALL = 96;

/** The closest the map comes by itself: from here, the coast and the countries around are in view. */
const CLOSEST = 5;

/** What the panels cover on each side of the map, in pixels. */
export interface Covered {
  top: number;
  bottom: number;
}

/** The centre of the part of the map that no panel covers, measured as a region, and the zoom. */
export interface View {
  x: number;
  y: number;
  zoom: number;
}

const pixelsAt = (zoom: number) => WORLD_SIZE * 2 ** zoom;

/** Where a country is, with its capital and without what it has far away, in the turn nearest to `x`. */
export function regionOfCountry(code: string, x = 0.5): Region {
  const [west, south, east, north] = (extents as Record<string, number[]>)[code]!;
  const region = regionOf(west!, north!, east!, south!);
  const turns = Math.round(middleOf(region) - x);

  return { ...region, west: region.west - turns, east: region.east - turns };
}

/** How large a country is on the screen, in pixels. */
export const sizeOnScreen = ({ west, north, east, south }: Region, zoom: number) =>
  Math.max(east - west, south - north) * pixelsAt(zoom);

/** The part of the map where a country can be, in pixels from its free centre. */
function roomFor({ width, height }: Size, { top, bottom }: Covered) {
  const free = height - top - bottom;
  const margin = Math.min(32, free / 8);

  return {
    left: SIDES.left - width / 2,
    right: width / 2 - SIDES.right,
    top: margin - free / 2,
    bottom: free / 2 - margin,
  };
}

/** The view that shows a whole country, and moves the map no more than it takes. */
export function viewOfCountry(size: Size, covered: Covered, country: Region, now: View): View {
  const room = roomFor(size, covered);
  const pixels = pixelsAt(now.zoom);

  const isInView =
    (country.west - now.x) * pixels >= room.left &&
    (country.east - now.x) * pixels <= room.right &&
    (country.north - now.y) * pixels >= room.top &&
    (country.south - now.y) * pixels <= room.bottom;

  const closer = Math.min(now.zoom + Math.log2(SMALL / sizeOnScreen(country, now.zoom)), CLOSEST);

  if (isInView && now.zoom >= closer) return now;

  const fitted = Math.log2(
    Math.min(
      (room.right - room.left) / (country.east - country.west),
      (room.bottom - room.top) / (country.south - country.north),
    ) / WORLD_SIZE,
  );

  const zoom = Math.min(fitted, Math.max(Math.min(now.zoom, CLOSEST), closer));

  return {
    x: middleOf(country) - (room.left + room.right) / 2 / pixelsAt(zoom),
    y: (country.north + country.south) / 2,
    zoom,
  };
}

/** The region, made larger where it takes for the camera to reach this view. */
export function regionWithView(region: Region, size: Size, covered: Covered, view: View): Region {
  const across = (size.width / 2 - PADDING) / pixelsAt(view.zoom);
  const down = ((size.height - covered.top - covered.bottom) / 2 - PADDING) / pixelsAt(view.zoom);

  return {
    west: Math.min(region.west, view.x - across),
    north: Math.min(region.north, view.y - down),
    east: Math.max(region.east, view.x + across),
    south: Math.max(region.south, view.y + down),
  };
}
