/**
 * Builds the pictures of public/relief/ from the shaded relief of Natural Earth. See docs/data.md.
 *
 * Usage: npm run data:relief (it needs the `unzip` command and the Chromium of the browser tests)
 */
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium, type Page } from "@playwright/test";

const SOURCE = "https://naciscdn.org/naturalearth/50m/raster/SR_50M.zip";
const OUTPUT = fileURLToPath(new URL("../public/relief", import.meta.url));

/** The side of a picture, in pixels. */
const SIDE = 512;

/** The closest level, where the world is 16 pictures wide: the source has little more detail. */
const CLOSEST = 4;

/** How well the pictures are kept, from 0 to 1. The game gives them their colours. */
const QUALITY = 0.6;

interface Picture {
  width: number;
  height: number;
  pixels: Uint8Array | Float32Array;
}

async function download(): Promise<Buffer> {
  const response = await fetch(SOURCE);

  if (!response.ok) throw new Error(`${SOURCE} answered ${response.status}`);

  const folder = await mkdtemp(join(tmpdir(), "relief-"));
  const archive = join(folder, "relief.zip");

  await writeFile(archive, response.body ?? "");

  const file = execFileSync("unzip", ["-p", archive, "SR_50M.tif"], { maxBuffer: 2 ** 27 });

  await rm(folder, { recursive: true });

  return file;
}

/** Reads a TIFF of one grey byte a pixel and with no compression, as the source is. */
function readTiff(file: Buffer): Picture {
  const isLittle = file.toString("latin1", 0, 2) === "II";
  const short = (at: number) => (isLittle ? file.readUInt16LE(at) : file.readUInt16BE(at));
  const long = (at: number) => (isLittle ? file.readUInt32LE(at) : file.readUInt32BE(at));
  const start = long(4);

  const entries = Array.from({ length: short(start) }, (_, index) => start + 2 + 12 * index);

  const tags = new Map(
    // The rest are texts.
    entries
      .filter((at) => [3, 4].includes(short(at + 2)))
      .map((at) => {
        const [size, read] = short(at + 2) === 3 ? [2, short] : [4, long];
        const count = long(at + 4);
        const from = count * size > 4 ? long(at + 8) : at + 8;

        return [
          short(at),
          Array.from({ length: count }, (_value, place) => read(from + place * size)),
        ];
      }),
  );

  const only = (tag: number) => tags.get(tag)?.[0];

  if (only(258) !== 8 || (only(259) ?? 1) !== 1 || (only(277) ?? 1) !== 1) {
    throw new Error("The relief is not a grey TIFF with no compression");
  }

  const [offsets, lengths] = [tags.get(273)!, tags.get(279)!];
  const strips = offsets.map((offset, index) => file.subarray(offset, offset + lengths[index]!));

  return { width: only(256)!, height: only(257)!, pixels: Buffer.concat(strips) };
}

/** The grey at a place between pixels. The picture goes round the world. */
function greyAt({ width, height, pixels }: Picture, x: number, y: number): number {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const [right, down] = [x - left, y - top];

  const pixel = (column: number, row: number) =>
    pixels[
      Math.min(Math.max(row, 0), height - 1) * width + ((((left + column) % width) + width) % width)
    ]!;

  return (
    (pixel(0, top) * (1 - right) + pixel(1, top) * right) * (1 - down) +
    (pixel(0, top + 1) * (1 - right) + pixel(1, top + 1) * right) * down
  );
}

/** The source has each degree of latitude the same height, and a flat map does not. */
function toMercator(source: Picture, side: number): Picture {
  const pixels = new Float32Array(side * side);

  for (let row = 0; row < side; row += 1) {
    const latitude = Math.atan(Math.sinh(Math.PI * (1 - (2 * (row + 0.5)) / side)));
    const y = (0.5 - latitude / Math.PI) * source.height - 0.5;

    for (let column = 0; column < side; column += 1) {
      const x = ((column + 0.5) / side) * source.width - 0.5;

      pixels[row * side + column] = greyAt(source, x, y);
    }
  }

  return { width: side, height: side, pixels };
}

/** The same picture at half its size: each pixel is the middle of four. */
function halve({ width, pixels }: Picture): Picture {
  const side = width / 2;
  const half = new Float32Array(side * side);

  for (let index = 0; index < half.length; index += 1) {
    const at = Math.floor(index / side) * 2 * width + (index % side) * 2;

    half[index] =
      (pixels[at]! + pixels[at + 1]! + pixels[at + width]! + pixels[at + width + 1]!) / 4;
  }

  return { width: side, height: side, pixels: half };
}

/** One square of a picture, as a browser takes it. */
function cut({ width, pixels }: Picture, x: number, y: number): Uint8Array {
  const square = new Uint8Array(SIDE * SIDE * 4).fill(255);

  for (let index = 0; index < SIDE * SIDE; index += 1) {
    const row = y * SIDE + Math.floor(index / SIDE);
    const grey = Math.round(pixels[row * width + x * SIDE + (index % SIDE)]!);

    square.fill(grey, index * 4, index * 4 + 3);
  }

  return square;
}

/** Only a browser can write WebP here with nothing else to install. */
async function toWebp(page: Page, pixels: Uint8Array): Promise<Buffer> {
  const encoded = await page.evaluate(
    async ([text, side, quality]) => {
      const bytes = Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));
      const canvas = new OffscreenCanvas(side, side);

      canvas
        .getContext("2d")!
        .putImageData(new ImageData(new Uint8ClampedArray(bytes.buffer), side), 0, 0);

      const blob = await canvas.convertToBlob({ type: "image/webp", quality });
      const result = new Uint8Array(await blob.arrayBuffer());

      return btoa(Array.from(result, (byte) => String.fromCharCode(byte)).join(""));
    },
    [Buffer.from(pixels).toString("base64"), SIDE, QUALITY] as const,
  );

  return Buffer.from(encoded, "base64");
}

const source = readTiff(await download());

await rm(OUTPUT, { recursive: true, force: true });

const browser = await chromium.launch({ args: ["--disable-audio-output"] });
let total = 0;

try {
  const page = await browser.newPage();
  let world = toMercator(source, SIDE * 2 ** CLOSEST);

  for (let level = CLOSEST; level >= 0; level -= 1) {
    const across = [...Array(2 ** level).keys()];

    for (const x of across) {
      const folder = join(OUTPUT, String(level), String(x));

      await mkdir(folder, { recursive: true });

      for (const y of across) {
        const picture = await toWebp(page, cut(world, x, y));

        total += picture.length;
        await writeFile(join(folder, `${y}.webp`), picture);
      }
    }

    world = halve(world);
  }
} finally {
  await browser.close();
}

console.log(`The relief written, ${Math.round(total / 1000)} kB`);
