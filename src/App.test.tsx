import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { App } from "./App";

const spanish = "Aprende las capitales del mundo situándolas en un mapa.";
const english = "Learn the capitals of the world by placing them on a map.";

beforeEach(() => {
  // jsdom has no WebGL, so every test here also draws the page without a map.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

test.each([
  ["es-MX", "es", spanish],
  ["en-GB", "en", english],
  ["fr", "en", english],
])("a browser in %s starts in %s", (tag, language, tagline) => {
  vi.spyOn(navigator, "language", "get").mockReturnValue(tag);
  render(<App />);

  expect(screen.getByRole("heading", { level: 1, name: "Cities Quiz" })).toBeInTheDocument();
  expect(screen.getByText(tagline)).toBeInTheDocument();
  expect(document.documentElement.lang).toBe(language);
});

test("the player can change the language", () => {
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Español" }));

  expect(screen.getByText(spanish)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Español" })).toHaveAttribute("aria-pressed", "true");
  expect(document.documentElement.lang).toBe("es");
});

test("a browser without WebGL gets a message instead of the map", async () => {
  render(<App />);

  expect(await screen.findByRole("alert")).toHaveTextContent("This browser cannot draw the map");
});
