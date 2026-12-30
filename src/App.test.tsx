import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { App } from "./App";

test("the start page is headed by the game's name", () => {
  render(<App />);

  expect(screen.getByRole("heading", { level: 1, name: "Cities Quiz" })).toBeInTheDocument();
});
