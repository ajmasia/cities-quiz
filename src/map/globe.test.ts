import {
  LngLat,
  type LngLatLike,
  type Map as World,
  type ProjectionSpecification,
} from "maplibre-gl";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { AREAS } from "../data/countries";
import { centreOf, furthestZoom, regions, type Size } from "./camera";
import { flatness, flyToMap, turnGlobe } from "./globe";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const control = () => ({ enable: vi.fn<() => void>(), disable: vi.fn<() => void>() });

/** A map that only remembers where its camera is. */
function fakeWorld() {
  const camera = { center: [0, 0] as [number, number], zoom: 0 };
  let projection: ProjectionSpecification = { type: "vertical-perspective" };

  const world = {
    camera,
    stop: vi.fn<() => void>(),
    isMoving: () => false,
    getCenter: () => ({ lng: camera.center[0], lat: camera.center[1] }),
    getZoom: () => camera.zoom,
    getPadding: () => ({}),
    getProjection: () => projection,
    setProjection: (next: ProjectionSpecification) => {
      projection = next;
    },
    jumpTo: ({ center, zoom }: { center: LngLatLike; zoom: number }) => {
      camera.center = LngLat.convert(center).toArray();
      camera.zoom = zoom;
    },
    dragPan: control(),
    scrollZoom: control(),
    doubleClickZoom: control(),
    touchZoomRotate: { ...control(), disableRotation: vi.fn<() => void>() },
    keyboard: { ...control(), disableRotation: vi.fn<() => void>() },
    boxZoom: control(),
  };

  return world as unknown as World & { camera: typeof camera };
}

test("the globe turns at a steady pace and size, waits while it is held and goes on", () => {
  const world = fakeWorld();
  let isHeld = false;

  const stop = turnGlobe(world, {
    isFirst: true,
    size: () => ({ width: 1280, height: 800 }),
    isHeld: () => isHeld,
    onRound: vi.fn<() => void>(),
  });

  const turnedIn = (milliseconds: number) => {
    const before = world.camera.center[0];

    vi.advanceTimersByTime(milliseconds);

    return world.camera.center[0] - before;
  };

  // It has come in, and braked to its usual pace: five degrees each second.
  vi.advanceTimersByTime(12_000);

  const { zoom } = world.camera;

  expect(turnedIn(1000)).toBeCloseTo(5, 0);
  expect(world.camera.zoom).toBeCloseTo(zoom, 3);

  isHeld = true;
  expect(turnedIn(1000)).toBe(0);
  isHeld = false;
  vi.advanceTimersByTime(6000);
  expect(turnedIn(1000)).toBeCloseTo(5, 0);

  stop();
  expect(turnedIn(1000)).toBe(0);
});

test.each(AREAS)("the flight to %s takes the short way from any side of the globe", (area) => {
  const target = centreOf({ width: 1280, height: 800 }, regions[area]);

  for (const longitude of [-175, -40, 90, 175]) {
    const world = fakeWorld();

    world.camera.center = [longitude, 22];

    let last = longitude;
    let travelled = 0;
    const landing = () => ({
      center: target,
      zoom: 2,
      padding: { top: 0, bottom: 0, left: 0, right: 0 },
    });

    flyToMap(world, landing, vi.fn());

    for (let time = 0; time < 4000; time += 16) {
      vi.advanceTimersByTime(16);

      const now = world.camera.center[0];

      // The last step may take the same place in another turn round the world.
      travelled += Math.abs(((((now - last + 180) % 360) + 360) % 360) - 180);
      last = now;
    }

    expect(travelled, `from ${longitude}`).toBeLessThan(200);
    expect(world.camera.center[0]).toBeCloseTo(target.lng, 5);
    expect(world.camera.center[1]).toBeCloseTo(target.lat, 5);
  }
});

test("a phone that turns during the flight to the whole world lands where all of it is in view", () => {
  const world = fakeWorld();
  let size: Size = { width: 375, height: 667 };
  const landingNow = () => ({
    center: centreOf(size, regions.world),
    zoom: furthestZoom(size, regions.world),
    padding: { top: 0, bottom: 0, left: 0, right: 0 },
  });

  flyToMap(world, landingNow, vi.fn());
  vi.advanceTimersByTime(1500);
  size = { width: 667, height: 375 };
  vi.advanceTimersByTime(2000);

  const { center, zoom } = landingNow();

  expect(world.camera.center[1]).toBeCloseTo(center.lat, 5);
  expect(world.camera.zoom).toBeCloseTo(zoom, 5);
});

test.each([
  [1280, 800],
  [412, 839],
])(
  "the flight takes three seconds each way, with no jump and no stop: %i x %i",
  (width, height) => {
    const size = () => ({ width, height });
    const onLand = vi.fn<() => void>();
    const options = { size, isHeld: () => false, onRound: vi.fn<() => void>() };

    for (const area of AREAS) {
      const world = fakeWorld();
      const steps: number[] = [];

      const follow = (milliseconds: number) => {
        for (let time = 0; time < milliseconds; time += 16) {
          const { zoom, center } = world.camera;

          vi.advanceTimersByTime(16);

          const turn = Math.abs(world.camera.center[0] - center[0]) % 360;

          // The last step may take the same place in another turn round the world.
          steps.push(Math.abs(world.camera.zoom - zoom) + Math.min(turn, 360 - turn) / 90);
        }
      };

      world.camera.center = [-40, 22];
      world.camera.zoom = 1.8;
      flyToMap(
        world,
        () => ({
          center: centreOf(size(), regions[area]),
          zoom: furthestZoom({ width, height: height - 200 }, regions[area]),
          padding: { top: 0, bottom: 0, left: 0, right: 0 },
        }),
        onLand,
      );
      follow(2900);
      expect(onLand).not.toHaveBeenCalled();
      follow(150);
      expect(onLand).toHaveBeenCalledOnce();
      onLand.mockClear();

      const stop = turnGlobe(world, { ...options, isFirst: false });

      // It waits a moment before it leaves the map.
      follow(2700);
      stop();

      expect(Math.max(...steps), `to ${area}`).toBeLessThan(0.12);
      // It is never still in the middle of the flight.
      expect(Math.min(...steps.slice(20, 160)), `to ${area}`).toBeGreaterThan(0);
    }
  },
);

// MapLibre cuts its tiles then, and the ones of a flat map cross the globe.
test("leaving the map has something of a globe from the moment it sets the bend", () => {
  const world = fakeWorld();

  world.setProjection({ type: "mercator" });
  turnGlobe(world, {
    isFirst: false,
    size: () => ({ width: 1280, height: 800 }),
    isHeld: () => false,
    onRound: vi.fn<() => void>(),
  })();

  expect(flatness(world)).toBeLessThan(1);
  expect(flatness(world)).toBeGreaterThan(0.99);
});

test.each([
  [1280, 800],
  [1920, 1080],
  [375, 667],
])("leaving at any moment of the flight bends the map with no jump: %i x %i", (width, height) => {
  const size = () => ({ width, height });
  const padding = { top: 0, bottom: 0, left: 0, right: 0 };

  for (const area of ["europe", "oceania", "world"] as const) {
    // The panels take some of the height.
    const landing = () => ({
      center: centreOf(size(), regions[area]),
      zoom: furthestZoom({ width, height: height - 200 }, regions[area]),
      padding,
    });

    for (let left = 200; left <= 3200; left += 200) {
      const world = fakeWorld();

      turnGlobe(world, {
        isFirst: true,
        size,
        isHeld: () => false,
        onRound: vi.fn<() => void>(),
      })();
      world.camera.center = [-40, 22];
      world.camera.zoom = Math.log2((Math.min(width * 1.25, height * 0.9) * Math.PI) / 512);

      const land = flyToMap(world, landing, vi.fn());

      vi.advanceTimersByTime(left);
      land();

      let last = flatness(world);
      let jump = 0;
      const stop = turnGlobe(world, {
        isFirst: false,
        size,
        isHeld: () => false,
        onRound: vi.fn<() => void>(),
      });

      for (let time = 0; time < 4000; time += 16) {
        vi.advanceTimersByTime(16);
        jump = Math.max(jump, Math.abs(flatness(world) - last));
        last = flatness(world);
      }

      stop();
      expect(jump, `${area}, left after ${left} ms`).toBeLessThan(0.1);
      expect(last).toBe(0);
    }
  }
});
