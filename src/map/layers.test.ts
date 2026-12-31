import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

import rivers from "./rivers.json";
import { mapStyle } from "./style";

const sizeOf = (path: string) => statSync(path).size;

const pictures = readdirSync("public/relief", { recursive: true, encoding: "utf8" })
  .filter((path) => path.endsWith(".webp"))
  .map((path) => join("public/relief", path));

test("the rivers and the relief take 5 MB at most, and no picture is missing", () => {
  const total = [...pictures, "src/map/rivers.json"].reduce((sum, path) => sum + sizeOf(path), 0);

  // Five levels, each one with four times the pictures of the last.
  expect(pictures).toHaveLength(1 + 4 + 16 + 64 + 256);
  expect(total).toBeLessThan(5_000_000);
});

test("no layer can show a name", () => {
  expect(mapStyle.layers.filter(({ type }) => type === "symbol")).toEqual([]);

  expect(new Set(rivers.features.flatMap(({ properties }) => Object.keys(properties)))).toEqual(
    new Set(["rank"]),
  );
});
