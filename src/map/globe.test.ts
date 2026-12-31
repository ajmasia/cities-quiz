import {
  LngLat,
  type LngLatLike,
  type Map as World,
  type ProjectionSpecification,
} from "maplibre-gl";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { EUROPE_CENTER } from "./camera";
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

test.each([-175, -40, 175])("the flight from %i degrees lands on Europe", (longitude) => {
  const world = fakeWorld();

  world.camera.center = [longitude, 22];
  flyToMap(world, () => ({ zoom: 2, padding: { top: 0, bottom: 0, left: 0, right: 0 } }), vi.fn());
  vi.advanceTimersByTime(4000);

  expect(world.camera.center[0]).toBeCloseTo(EUROPE_CENTER.lng, 5);
  expect(world.camera.center[1]).toBeCloseTo(EUROPE_CENTER.lat, 5);
});

test.each([
  [1280, 800],
  [1920, 1080],
  [375, 667],
])("leaving at any moment of the flight bends the map with no jump: %i x %i", (width, height) => {
  const size = () => ({ width, height });
  const padding = { top: 0, bottom: 0, left: 0, right: 0 };
  // Close to the zoom that fits Europe in each window.
  const landing = () => ({ zoom: Math.log2(Math.min(width / 100, height / 120)), padding });

  for (let left = 200; left <= 3200; left += 200) {
    const world = fakeWorld();

    turnGlobe(world, { isFirst: true, size, isHeld: () => false })();
    world.camera.center = [-40, 22];
    world.camera.zoom = Math.log2((Math.min(width * 1.25, height * 0.9) * Math.PI) / 512);

    const land = flyToMap(world, landing, vi.fn());

    vi.advanceTimersByTime(left);
    land();

    let last = flatness(world);
    let jump = 0;
    const stop = turnGlobe(world, { isFirst: false, size, isHeld: () => false });

    for (let time = 0; time < 4000; time += 16) {
      vi.advanceTimersByTime(16);
      jump = Math.max(jump, Math.abs(flatness(world) - last));
      last = flatness(world);
    }

    stop();
    expect(jump, `left after ${left} ms`).toBeLessThan(0.1);
    expect(last).toBe(0);
  }
});
