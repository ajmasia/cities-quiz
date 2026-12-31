import type { LngLat, LngLatLike, Map as World, PaddingOptions } from "maplibre-gl";

import { animate, isMotionReduced } from "../fx/motion";
import type { Size } from "./camera";

/** How fast the globe turns, in degrees each millisecond. */
const SPIN = 0.005;

/** How the globe comes in, in milliseconds. The title and the card do the same: see `--entrance`. */
const ENTRANCE = { delay: 300, time: 2400 };

/** How long the flight from the globe to the map takes, in milliseconds. */
const FLIGHT = 3000;

/** How far a trip between the globe and the map steps back, in zoom. */
const RUN_UP = 0.75;

/**
 * How much more it steps back for each zoom that the globe is closer than the map. A map of the whole
 * world is further away than the globe, and the trip still needs a stretch that only comes closer.
 */
const EXTRA_RUN_UP = 0.4;

/**
 * How flat the world is when it leaves the map. With nothing of a globe, MapLibre would cut its tiles
 * for a flat map, in pieces so large that they cross the globe.
 */
const ALMOST_FLAT = 0.999;

/** What the globe looks at when nobody has moved it. */
const LATITUDE = 22;

type Padding = Required<PaddingOptions>;

export interface View {
  zoom: number;
  padding: Padding;
}

interface Landing extends View {
  center: LngLat;
}

/** Starts and ends slowly. */
const glide = (time: number) => (time < 0.5 ? 4 * time ** 3 : 1 - (-2 * time + 2) ** 3 / 2);

/** The same, more gently. */
const settle = (time: number) => time ** 3 * (time * (6 * time - 15) + 10);

const mix = (from: number, to: number, progress: number) => from + (to - from) * progress;

function mixPadding(from: PaddingOptions, to: Padding, progress: number): Padding {
  return {
    top: mix(from.top ?? 0, to.top, progress),
    bottom: mix(from.bottom ?? 0, to.bottom, progress),
    left: mix(from.left ?? 0, to.left, progress),
    right: mix(from.right ?? 0, to.right, progress),
  };
}

/**
 * What the zoom changes at a latitude for the globe to keep its size: MapLibre draws it larger the
 * nearer its centre is to a pole. Without it, a zoom is the one of the equator.
 */
const zoomAt = (latitude: number) => Math.log2(Math.cos((latitude * Math.PI) / 180));

/** The globe beside the start card on a wide window, and behind it on the rest. */
function globeView({ width, height }: Size): View {
  const isShort = height < 544;
  const isWide = width >= 900 && !isShort;
  const diameter = isWide ? Math.min(height * 0.9, width * 0.56) : Math.min(width * 1.25, height);

  return {
    zoom: Math.log2((diameter * Math.PI) / 512),
    padding: {
      top: isWide || isShort ? 0 : height * 0.12,
      bottom: 0,
      left: isWide ? width * 0.4 : 0,
      right: 0,
    },
  };
}

/**
 * Makes the world a globe at one zoom and a flat map at another, closer one. It is set once for each
 * trip, and not on every step: MapLibre makes all of its tiles again each time it changes.
 */
function bendBetween(world: World, round: number, flat: number) {
  world.setProjection({
    type: ["interpolate", ["linear"], ["zoom"], round, "vertical-perspective", flat, "mercator"],
  });
}

/** How flat the world is now, from 0 for a globe to 1 for a map. */
export function flatness(world: World): number {
  const type = world.getProjection()?.type;

  if (!Array.isArray(type)) return type === "mercator" ? 1 : 0;

  // As `bendBetween` leaves it.
  const [round, flat] = [Number(type[3]), Number(type[5])];

  return Math.min(Math.max((world.getZoom() - round) / (flat - round), 0), 1);
}

/** How far a trip steps back in the middle, in zoom: it takes a run-up, and then dives. */
const stepBack = (time: number, globe: number, map: number) =>
  (RUN_UP + EXTRA_RUN_UP * Math.max(globe - map, 0)) *
  Math.sin(Math.PI * Math.min(time * 1.15, 1)) ** 2;

/** The player turns the globe, and cannot come closer to it. */
function setGlobeControls(world: World) {
  world.dragPan.enable();
  world.scrollZoom.disable();
  world.doubleClickZoom.disable();
  world.touchZoomRotate.disable();
  world.keyboard.disable();
  world.boxZoom.disable();
}

/** The map always points north: turning it would only make the game confusing. */
function setMapControls(world: World) {
  world.dragPan.enable();
  world.scrollZoom.enable();
  world.doubleClickZoom.enable();
  world.touchZoomRotate.enable();
  world.touchZoomRotate.disableRotation();
  world.keyboard.enable();
  world.keyboard.disableRotation();
  world.boxZoom.enable();
}

/** Puts the globe where it stays when nothing moves. */
export function placeGlobe(world: World, size: Size) {
  const { zoom, padding } = globeView(size);

  world.jumpTo({
    center: [world.getCenter().lng, LATITUDE],
    zoom: zoom + zoomAt(LATITUDE),
    padding,
  });
}

interface GlobeOptions {
  /** The first time it comes from far away, and later from the map of the game. */
  isFirst: boolean;
  size: () => Size;
  isHeld: () => boolean;
  /** Nothing of the flat map is left. */
  onRound: () => void;
}

/** Shows a globe that turns until the function it returns is called. */
export function turnGlobe(world: World, { isFirst, size, isHeld, onRound }: GlobeOptions) {
  world.stop();
  setGlobeControls(world);

  if (isMotionReduced()) {
    world.setProjection({ type: "vertical-perspective" });
    placeGlobe(world, size());
    onRound();

    return () => {};
  }

  const start = world.getCenter();
  const from: View = isFirst
    ? { ...globeView(size()), zoom: globeView(size()).zoom - 3.2 }
    : {
        zoom: world.getZoom() - zoomAt(start.lat),
        padding: { top: 0, bottom: 0, left: 0, right: 0, ...world.getPadding() },
      };

  // Back from a game, it is a globe again after one step back. A flight left halfway has bent the map
  // in part, and it goes on from there.
  const flat = Math.min(flatness(world), ALMOST_FLAT);
  const round = world.getZoom() - RUN_UP / 2;

  if (flat > 0) bendBetween(world, round, round + RUN_UP / 2 / flat);
  else {
    world.setProjection({ type: "vertical-perspective" });
    onRound();
  }

  let longitude = start.lng;
  let latitude = isFirst ? -12 : start.lat;
  // It comes in turning fast, and brakes to its usual pace.
  let speed = isFirst ? 16 : 0;
  let travelled = 0;
  let isRound = flat === 0;
  let last = performance.now();

  // One movement does it all, so nothing starts or stops at once: it comes closer while it turns.
  let frame = requestAnimationFrame(function turn(now) {
    frame = requestAnimationFrame(turn);

    const elapsed = Math.min(now - last, 50);

    last = now;

    // The player can turn it too, and it goes on from there little by little.
    if (isHeld() || world.isMoving()) {
      ({ lng: longitude, lat: latitude } = world.getCenter());
      speed = 0;

      return;
    }

    travelled += elapsed;

    const time = Math.min(Math.max(travelled - ENTRANCE.delay, 0) / ENTRANCE.time, 1);
    const arrival = settle(time);
    const to = globeView(size());

    speed += (1 - speed) * (1 - Math.exp(-elapsed / (speed > 1 ? 1000 : 700)));
    longitude += elapsed * SPIN * speed;
    latitude += (LATITUDE - latitude) * (1 - Math.exp(-elapsed / 900)) * Math.min(speed, 1);

    const zoom =
      mix(from.zoom, to.zoom, arrival) +
      zoomAt(latitude) -
      (isFirst ? 0 : stepBack(time, to.zoom, from.zoom));

    if (!isRound && (zoom <= round || time === 1)) {
      world.setProjection({ type: "vertical-perspective" });
      isRound = true;
      onRound();
    }

    world.jumpTo({
      center: [longitude, latitude],
      zoom,
      padding: mixPadding(from.padding, to.padding, arrival),
    });
  });

  return () => cancelAnimationFrame(frame);
}

/** Flies from the globe to the map of a game, unless the function it returns is called. */
export function flyToMap(world: World, landing: () => Landing, onLand: () => void) {
  world.stop();
  world.dragPan.disable();

  const { lng, lat } = world.getCenter();
  const zoom = world.getZoom() - zoomAt(lat);
  const padding = world.getPadding();

  let lastZoom = world.getZoom();
  let isDiving = false;

  return animate(
    FLIGHT,
    (time) => {
      const way = glide(time);
      // It is read on every step, because the player can turn the phone during the flight.
      const to = landing();
      // The short way round.
      const turn = ((((to.center.lng - lng + 180) % 360) + 360) % 360) - 180;
      const latitude = mix(lat, to.center.lat, way);
      // It takes off at the speed the globe was turning, and loses it on the way.
      const push = SPIN * FLIGHT * time * (1 - time) ** 2;
      const center: LngLatLike = [lng + turn * way + push, latitude];
      const height = mix(zoom, to.zoom - zoomAt(to.center.lat), way);
      const nextZoom = height + zoomAt(latitude) - stepBack(time, zoom, to.zoom);

      // From its furthest point on it only comes closer, and becomes flat on the way.
      if (!isDiving && nextZoom > lastZoom && time < 1) {
        bendBetween(world, mix(nextZoom, to.zoom, 0.3), to.zoom);
        isDiving = true;
      }

      lastZoom = nextZoom;

      // The last step already belongs to the map, with its limits.
      if (time === 1) {
        world.setProjection({ type: "mercator" });
        setMapControls(world);
        onLand();
      }

      world.jumpTo({
        // It may have gone round the world, and the limits of the map only know one turn of it.
        center: time === 1 ? to.center : center,
        zoom: nextZoom,
        padding: mixPadding(padding, to.padding, way),
      });
    },
    (time) => time,
  );
}
