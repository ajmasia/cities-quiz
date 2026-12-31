/**
 * Downloads the flag of each country into public/flags/ from flag-icons. See docs/data.md.
 *
 * Usage: npm run data:flags
 */
import { mkdir, writeFile } from "node:fs/promises";

import data from "../src/data/countries.json" with { type: "json" };

const SOURCE = "https://raw.githubusercontent.com/lipis/flag-icons/v7.10.0/";
const OUTPUT = new URL("../public/flags/", import.meta.url);

async function download(path: string, name: string) {
  const response = await fetch(SOURCE + path);

  if (!response.ok) throw new Error(`${path} answered ${response.status}`);

  await writeFile(new URL(name, OUTPUT), await response.text());
}

await mkdir(OUTPUT, { recursive: true });
// Its licence asks to go with every copy.
await download("LICENSE", "LICENSE");

const names = data.map(({ code }) => `${code.toLowerCase()}.svg`);

await Promise.all(names.map((name) => download(`flags/4x3/${name}`, name)));

console.log(`${names.length} flags written`);
