import { expect, test } from "vitest";

import { pick } from "./pick";

const rome = { code: "IT", distance: 1, size: 90 };
const vatican = { code: "VA", distance: 2, size: 1 };

test("a tiny country is chosen by its point, also with another capital at its side", () => {
  expect(pick([rome, vatican], "IT")).toBe("VA");
  // From closer, each one has its own point.
  expect(pick([rome, { ...vatican, distance: 12 }], "IT")).toBe("IT");
});

test("away from the points, a tap chooses the country under it", () => {
  expect(pick([{ ...vatican, distance: 18 }], "IT")).toBe("IT");
  expect(pick([{ ...vatican, distance: 18 }], "sea")).toBe("VA");
  expect(pick([{ ...vatican, distance: 60 }], "sea")).toBeUndefined();
});

test("land that is not asked chooses nothing, but for a point that is under the finger", () => {
  const skopje = { code: "MK", distance: 18, size: 90 };

  expect(pick([skopje], "notAsked")).toBeUndefined();
  expect(pick([{ ...skopje, distance: 6 }], "notAsked")).toBe("MK");
});
