<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/logo-dark.svg">
    <img src="./docs/logo-light.svg" alt="Cities Quiz logo" width="128">
  </picture>
</p>

<h1 align="center">Cities Quiz</h1>

<p align="center">A free web game to learn the capitals of the world by placing them on a map.</p>

<p align="center">
  <a href="https://github.com/ajmasia/cities-quiz/actions/workflows/ci.yml?query=branch%3Amaster"><img src="https://github.com/ajmasia/cities-quiz/actions/workflows/ci.yml/badge.svg?branch=master" alt="CI state"></a>
  <a href="https://github.com/ajmasia/cities-quiz/tags"><img src="https://img.shields.io/github/v/tag/ajmasia/cities-quiz?sort=semver&label=version&color=0f4c63" alt="Latest version"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-0f4c63" alt="License: MIT"></a>
  <br>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-0f4c63?logo=react" alt="React 19"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-7-0f4c63?logo=typescript" alt="TypeScript 7"></a>
  <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-8-0f4c63?logo=vite" alt="Vite 8"></a>
  <a href="https://maplibre.org/"><img src="https://img.shields.io/badge/MapLibre-6-0f4c63?logo=maplibre" alt="MapLibre 6"></a>
</p>

<p align="center"><strong><a href="https://ajmasia.github.io/cities-quiz/">Play it here</a></strong></p>

## The game

There is no game to play yet: today it is the map the game will use.

![The page in English: the logo and the name, the language buttons and a map of Europe with borders and no names](./docs/start.png)

- **The map** shows the borders of Europe and no names. Drag it or use the arrow keys to move it. To zoom, pinch, turn
  the wheel, or press `+` and `-` on the keyboard or on the map.
- **The language** is Spanish or English. It starts in the browser's language, and the buttons at the top change it.
- **It needs** no account, no API key and no other site: the browser draws the map from data kept in this repository.
  The browser needs WebGL 2, and the page says so when it is missing.

The first way to play comes with [#5](https://github.com/ajmasia/cities-quiz/issues/5): finding the capitals of Europe
on this map. [#1](https://github.com/ajmasia/cities-quiz/issues/1) has the whole plan.

The original game, from 2018, is kept in the [`v1.0.0`](https://github.com/ajmasia/cities-quiz/tree/v1.0.0) tag and
described in [docs/v1](./docs/v1/README.md).

## Technologies

What the player's browser runs:

| Technology                                            | What it does here                             | Why                                                                                          |
| ----------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [React](https://react.dev/) (`react`, `react-dom`)    | Draws the page                                | It is what the sector uses                                                                   |
| [MapLibre](https://maplibre.org/) (`maplibre-gl`)     | Draws the map, from files in this repository  | It needs no API key and no map server. Google Maps, which the 2018 version used, needs a key |
| [react-map-gl](https://visgl.github.io/react-map-gl/) | Puts the map in the page as a React component | It joins React to MapLibre                                                                   |

What a contributor uses:

| Technology                                                                                                         | What it does here                                                                                                                           | Why                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [TypeScript](https://www.typescriptlang.org/)                                                                      | Checks the types of the game, the scripts and the tests. `@types/node`, `@types/react` and `@types/react-dom` describe Node and React to it | It finds mistakes before the code runs                                                                        |
| [Vite](https://vite.dev/) (`vite`, `@vitejs/plugin-react`)                                                         | Serves the game in development and builds it                                                                                                | One tool for both, with a short configuration. The 2018 build, with webpack and node-sass, no longer installs |
| [Vitest](https://vitest.dev/)                                                                                      | Runs the unit tests                                                                                                                         | It shares Vite's configuration, so the tests read the code as the build does                                  |
| [Testing Library](https://testing-library.com/) (`@testing-library/*`) and [jsdom](https://github.com/jsdom/jsdom) | Test the components in a page without a browser                                                                                             | The tests look for what the player sees, such as a heading, and start faster than a browser                   |
| [Playwright](https://playwright.dev/) (`@playwright/test`)                                                         | Tests the built game in Chromium, at desktop and phone size, and draws the icons of the logo                                                | jsdom has no layout and no WebGL: only a browser can draw the map and tell that the page fits the screen      |
| [oxlint](https://oxc.rs/docs/guide/usage/linter) with [`@stylistic/eslint-plugin`](https://eslint.style/)          | Checks the code, and the blank lines around returns, declarations and blocks                                                                | Biome cannot ask for those blank lines, and typescript-eslint does not support TypeScript 7 yet               |
| [oxfmt](https://oxc.rs/docs/guide/usage/formatter)                                                                 | Formats the code and sorts the imports                                                                                                      | It comes from the same project as oxlint, and does both in one step                                           |

The game is published on [GitHub Pages](https://docs.github.com/pages): it is free, and the game needs no server.

## Development

You need Node 24.15 or later.

```sh
git clone https://github.com/ajmasia/cities-quiz.git
cd cities-quiz
npm ci          # install the dependencies
npm run dev     # start the game at http://localhost:5173/cities-quiz/
```

| Command                 | What it does                                                       |
| ----------------------- | ------------------------------------------------------------------ |
| `npm run build`         | Build the game into `dist/`                                        |
| `npm run preview`       | Serve that build, to see it as it is published                     |
| `npm run typecheck`     | Check the types                                                    |
| `npm run lint`          | Check the code style and formatting                                |
| `npm run format`        | Fix the code style and formatting                                  |
| `npm test`              | Run the unit tests                                                 |
| `npm run test:e2e`      | Build the game and test it in Chromium                             |
| `npm run data:borders`  | Download the borders again                                         |
| `npm run data:geonames` | Download the second source of the capitals again. It needs `unzip` |
| `npm run logo`          | Redo the icons and logo files from `src/logo.svg`                  |

The browser tests and `npm run logo` need Chromium once: `npx playwright install chromium`.

### Where things are

| Path                 | What it holds                                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| `src/`               | The game, with its unit tests next to the code: `map/`, `data/` for the countries and `i18n/` for the languages |
| `e2e/`               | The browser tests                                                                                               |
| `scripts/`           | What `npm run logo` and the `data:*` commands run                                                               |
| `public/`            | Files published as they are: the icons and the web manifest                                                     |
| `docs/`              | How the data is made, the images of this page and the record of the 2018 game                                   |
| `.github/workflows/` | The [CI workflow](./.github/workflows/ci.yml): checks and publishes                                             |

### Publishing

Every merge to `master` publishes the game. CI publishes the same build its browser tests used, and only when every
check has passed.

## Data

| Data                                  | Source                                             | License                                                               |
| ------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------- |
| Borders                               | [Natural Earth](https://www.naturalearthdata.com/) | [Public domain](https://www.naturalearthdata.com/about/terms-of-use/) |
| Countries, capitals and coordinates   | [Wikidata](https://www.wikidata.org/)              | [CC0](https://creativecommons.org/publicdomain/zero/1.0/)             |
| A second source to check the capitals | [GeoNames](https://www.geonames.org/)              | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)             |

[docs/data.md](./docs/data.md) explains how each file is made, what is changed from its source, and which countries have
a capital that needs a note.

## Contributing

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), one logical change each.
- Versions follow [Semantic Versioning](https://semver.org/), and every visible change goes in the
  [changelog](./CHANGELOG.md).

## License

[MIT](./LICENSE)
