import { readFileSync } from "node:fs";

import { expect, test } from "vitest";

import { sourcePath, svgFiles } from "./logo-files.ts";

test.each(Object.entries(svgFiles(readFileSync(sourcePath, "utf8"))))(
  "%s is up to date with the logo: run `npm run logo` if not",
  (path, content) => {
    expect(readFileSync(path, "utf8")).toBe(content);
  },
);
