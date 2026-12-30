import type { LngLatLike, Map as World, PaddingOptions } from "maplibre-gl";

import { animate, isMotionReduced } from "../fx/motion";
import { EUROPE_CENTER, type Size } from "./camera";

/** How fast the globe turns, in degrees each millisecond. */
const SPIN = 0.005;

/** How the globe comes in, in milliseconds. The title and the card do the same: see `--entrance`. */
const ENTRANCE = { delay: 300, time: 2400 };

/** How long the flight from the globe to the map takes, in milliseconds. */
const FLIGHT = 3000;

/** How far back the flight goes before it dives, in zoom. */
const RUN_UP = 0.75;

/** What the globe looks at when nobody has moved it. */
const LATITUDE = 22;

type Padding = Required<PaddingOptions>;

export interface View {
  zoom: number;
  padding: Padding;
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

/** Makes the world a globe up to this zoom, that becomes flat on the way to the other one. */
function bend(world: World, globe: number, map: number) {
  const flat = Math.max(map - 0.02, globe + 0.2);

  world.setProjection({
    type: [
      "interpolate",
      ["linear"],
      ["zoom"],
      mix(globe, flat, 0.35),
      "vertical-perspective",
      flat,
      "mercator",
    ],
  });
}

/** The player turns the globe, and cannot come closer to it. */
function setGlobeControls(world: World) {
  world.dragPan.enable();
  world.scrollZoom.disable();
  world.doubleClickZoom.disable();
  world.touchZoomRotate.disable();
  world.keyboard.disable();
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
  /** The zoom of the map of a game, where the globe is flat. */
  mapZoom: number;
  size: () => Size;
  isHeld: () => boolean;
}

/** Shows a globe that turns until the function it returns is called. */
export function turnGlobe(world: World, { isFirst, mapZoom, size, isHeld }: GlobeOptions) {
  world.stop();
  setGlobeControls(world);
  bend(world, globeView(size()).zoom + zoomAt(LATITUDE), mapZoom);

  if (isMotionReduced()) {
    placeGlobe(world, size());

    return () => {};
  }

  const start = world.getCenter();
  const from: View = isFirst
    ? { ...globeView(size()), zoom: globeView(size()).zoom - 3.2 }
    : {
        zoom: world.getZoom() - zoomAt(start.lat),
        padding: { top: 0, bottom: 0, left: 0, right: 0, ...world.getPadding() },
      };

  let longitude = start.lng;
  let latitude = isFirst ? -12 : start.lat;
  // It comes in turning fast, and brakes to its usual pace.
  let speed = isFirst ? 16 : 0;
  let travelled = 0;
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

    world.jumpTo({
      center: [longitude, latitude],
      zoom: mix(from.zoom, to.zoom, arrival) + zoomAt(latitude),
      padding: mixPadding(from.padding, to.padding, arrival),
    });
  });

  return () => cancelAnimationFrame(frame);
}

/** Flies from the globe to the map of a game, unless the function it returns is called. */
export function flyToMap(world: World, landing: View, onLand: () => void) {
  world.stop();
  world.dragPan.disable();
  bend(world, world.getZoom(), landing.zoom);

  const { lng, lat } = world.getCenter();
  const zoom = world.getZoom() - zoomAt(lat);
  const padding = world.getPadding();
  // The short way round.
  const turn = ((((EUROPE_CENTER.lng - lng + 180) % 360) + 360) % 360) - 180;

  return animate(
    FLIGHT,
    (time) => {
      const way = glide(time);
      const latitude = mix(lat, EUROPE_CENTER.lat, way);
      // It takes off at the speed the globe was turning, and loses it on the way.
      const push = SPIN * FLIGHT * time * (1 - time) ** 2;
      const center: LngLatLike = [lng + turn * way + push, latitude];
      // It steps back to take a run-up, and then dives.
      const back = RUN_UP * Math.sin(Math.PI * Math.min(time * 1.15, 1)) ** 2;
      const height = mix(zoom, landing.zoom - zoomAt(EUROPE_CENTER.lat), way);

      // The last step already belongs to the map, with its limits.
      if (time === 1) {
        world.setProjection({ type: "mercator" });
        setMapControls(world);
        onLand();
      }

      world.jumpTo({
        center,
        zoom: height + zoomAt(latitude) - back,
        padding: mixPadding(padding, landing.padding, way),
      });
    },
    (time) => time,
  );
}
