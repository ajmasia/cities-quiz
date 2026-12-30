import type { Map as World } from "maplibre-gl";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { turnGlobe } from "./globe";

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

  const world = {
    camera,
    stop: vi.fn<() => void>(),
    isMoving: () => false,
    getCenter: () => ({ lng: camera.center[0], lat: camera.center[1] }),
    getZoom: () => camera.zoom,
    getPadding: () => ({}),
    getProjection: () => ({ type: "vertical-perspective" }),
    setProjection: vi.fn<() => void>(),
    jumpTo: (next: Partial<typeof camera>) => Object.assign(camera, next),
    dragPan: control(),
    scrollZoom: control(),
    doubleClickZoom: control(),
    touchZoomRotate: control(),
    keyboard: control(),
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
