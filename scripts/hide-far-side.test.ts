import { readFile } from "node:fs/promises";

import { expect, test } from "vitest";

import { hideFarSide } from "./hide-far-side.ts";

test("the MapLibre installed has the shader to change, and any other stops the build", async () => {
  const code = await readFile("node_modules/maplibre-gl/dist/maplibre-gl.mjs", "utf8");

  expect(hideFarSide(code)).toContain("result.z=visible*result.w;");
  expect(() => hideFarSide(hideFarSide(code))).toThrow("MapLibre has changed the shader");
});
