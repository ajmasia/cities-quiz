<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/logo-dark.svg">
    <img src="./docs/logo-light.svg" alt="Cities Quiz logo" width="128">
  </picture>
</p>

# Cities Quiz

A free web game to learn the capitals of the world by placing them on a map.

**[Play it here](https://ajmasia.github.io/cities-quiz/)**

It is being rewritten from the ground up: [#1](https://github.com/ajmasia/cities-quiz/issues/1) has the plan. The
original game, from 2018, is kept in the [`v1.0.0`](https://github.com/ajmasia/cities-quiz/tree/v1.0.0) tag and
described in [docs/v1](./docs/v1/README.md).

## What it does today

- It shows a map of Europe with borders and no names. Drag it or use the arrow keys to move it, and pinch, turn the
  wheel or press `+` and `-` to zoom.
- It speaks Spanish and English. It starts in the browser's language, and the buttons at the top change it.
- It needs no account, no API key and no other site: the map is drawn in the browser from data kept in this repository.
  The browser needs WebGL 2, and the page says so when it is missing.

## Development

You need Node 24.15 or later.

```sh
npm ci          # install the dependencies
npm run dev     # start the game at http://localhost:5173/cities-quiz/
npm run build   # build it into dist/
```

| Command                 | What it does                                     |
| ----------------------- | ------------------------------------------------ |
| `npm run typecheck`     | Check the types                                  |
| `npm run lint`          | Check the code style and formatting              |
| `npm run format`        | Fix the code style and formatting                |
| `npm test`              | Run the unit tests                               |
| `npm run test:e2e`      | Build the game and test it in Chromium           |
| `npm run data:borders`  | Download the borders again                       |
| `npm run data:geonames` | Download the second source of the capitals again |
| `npm run logo`          | Redo the icons from `src/logo.svg`               |

The browser tests and `npm run logo` need Chromium once: `npx playwright install chromium`.

Built with React, TypeScript, Vite and [MapLibre](https://maplibre.org/), which draws the map from local files, with no
key and no map server.

## Data

The borders come from [Natural Earth](https://www.naturalearthdata.com/) and the capitals from
[Wikidata](https://www.wikidata.org/), checked against [GeoNames](https://www.geonames.org/) (CC BY 4.0).
[docs/data.md](./docs/data.md) explains how each file is made, and lists the countries whose capital needs a note.

## Publishing

Every merge to `master` publishes the game on [GitHub Pages](https://docs.github.com/pages), which hosts static sites
for free next to the code. The [CI workflow](./.github/workflows/ci.yml) publishes the same build its browser tests
used, and only when every check has passed.

## Contributing

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), one logical change each.
- Versions follow [Semantic Versioning](https://semver.org/), and every visible change goes in the
  [changelog](./CHANGELOG.md).

## License

MIT
