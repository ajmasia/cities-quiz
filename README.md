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

Find the capitals of Africa, America, Asia, Europe, Oceania or the whole world on a map with borders and no names.

![A game in English: a pin on the map, the capital it was meant for, a line between them and the distance](./docs/start.png)

1. Choose an area, 10 of its capitals or all of them, and how hard it is: normal names the city, and easy names its
   country too. The whole world has 195.
2. Tap the map to place the pin, move it until you are sure and confirm.
3. See where the capital is and how far you were. The first 50 km are free. Beyond them, a miss takes its kilometres, 500
   at most, and you start with 150 for each capital in Europe, and 300 anywhere else. You can change both distances.
4. Reach the last capital with kilometres left and you win. At the end you see the ones to review.

Each country asked takes a colour: green for a right guess, and yellow, orange or red the further the pin was. By the end
the map shows what you know and what to review.

**Explore** is another choice of the start, to learn before playing. Tap a country, or the point of its capital, and a
card shows its flag, capital, continent and population. The search at the top lists the countries of the area by name or
capital, accents or not, and works with the keyboard alone. There are no kilometres to lose.

**Reverse** is Locate the other way round. The map marks a capital, and you choose which one it is from four of the same
continent, all of them near each other. Easy names its country. The right one turns green and a miss turns red, in the
choices and on the map, and the text says it too. There are no kilometres: you win with 7 of each 10 right, and the end
lists the ones to review.

**Review** asks again the capitals you have played in Locate, Reverse or Review itself, when it is time. A miss comes back
the next day, and each day you get a capital right takes it further: 1, 3, 7, 14 and then every 30 days. A game asks up to
10 that are due in the area, the most overdue first, by placing them on the map. There are no kilometres to lose, and you
win with 7 of each 10 right. With nothing due, the start says when the next one comes back.

**Your progress**, a button on the start, shows the capitals learned in each area and how many are due today. A capital is
learned after three right answers on different days, the last one by placing it on the map, and a miss takes that away. When
the third comes from Reverse, it stays one short until the next right one on the map. The same panel deletes the progress.

Each answer is saved at once in the browser, also in a game you leave, and goes nowhere else. The days are the ones of your
own calendar. When the browser cannot save, everything can be played, and the panel and Review say that it will be lost.

**Map**, the button beside the zoom, opens a panel that turns three layers on and off, also during a game: the borders, the
rivers with the lakes, and the relief. Playing with no borders is harder, and the kilometres are the same. No layer shows
a name. The game remembers the choice, and downloads the rivers and the relief only when they are turned on.

**How to play**, a button on the start and a `?` in a game, opens a panel with two parts:

- The rules: the goal, the pin, the kilometres, what each colour means and the keys.
- The distances: a guess is right within 25, 50, 100 or 150 km, and a miss takes 250, 500 or 1000 km at most, or has no
  limit. With no limit, one bad miss can end a game. The game remembers the choice, uses it from the next game on, and has
  a button to go back to 50 and 500.

Reverse has its own rules, colours and keys there, and no distances. Review has its own rules, and says when a capital comes
back.

**With the keyboard**, the arrow keys move the map and `+` and `-` zoom, with the pin at its centre. `Enter` places the
pin and confirms it. In Reverse, the numbers from `1` to `4` choose a capital, and `Tab` and `Enter` do too. The
arrow keys, `+` and `-` work there once `Tab` has reached the map.

**Sounds**: soft ones go with the start of a game, the pin, a hit, a miss and the end. The button with the speaker mutes
them, and the game remembers it. They never say anything that is not on the screen.

**Background sound**: a low chord with some far notes, at random, comes in with the globe, and goes when you press Play or
Explore, which have none. Most browsers allow no sound before you do something on the page, so the game waits for you to
press **Enter** once it has loaded. With the sound muted, or in a browser that allows it, the start opens by itself. The
result has its own, brighter if you win and calmer if you lose. The same button mutes it, and it stops while the page is
hidden.

**Motion**: with reduced motion turned on in your device, the globe stays still and the game goes straight to the map.

The game is in Spanish and English: it starts in the browser's language, and the buttons at the top change it. It needs
no account, no API key and no other site. The browser needs WebGL 2, and the page says so when it is missing.

Next come more ways to play: [#1](https://github.com/ajmasia/cities-quiz/issues/1) has the
whole plan.

The original game, from 2018, is kept in the [`v1.0.0`](https://github.com/ajmasia/cities-quiz/tree/v1.0.0) tag and
described in [docs/v1](./docs/v1/README.md).

## Technologies

What the player's browser runs:

| Technology                                                            | What it does here                              | Why                                                                                          |
| --------------------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| [React](https://react.dev/)                                           | Draws the page                                 | It is widely used and well documented, and react-map-gl joins it to MapLibre                 |
| [MapLibre](https://maplibre.org/)                                     | Draws the map, from files in this repository   | It needs no API key and no map server. Google Maps, which the 2018 version used, needs a key |
| [react-map-gl](https://visgl.github.io/react-map-gl/)                 | Puts the map in the page as a React component  | It joins React to MapLibre                                                                   |
| [Web Audio](https://developer.mozilla.org/docs/Web/API/Web_Audio_API) | Makes the sounds from notes in this repository | The browser already has it: no files, no licences and nothing to download                    |

What a contributor uses:

| Technology                                                                                      | What it does here                                                                                                           | Why                                                                                                           |
| ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| [TypeScript](https://www.typescriptlang.org/)                                                   | Checks the types of the game, the scripts and the tests                                                                     | It finds mistakes before the code runs                                                                        |
| [Vite](https://vite.dev/)                                                                       | Serves the game in development and builds it                                                                                | One tool for both, with a short configuration. The 2018 build, with webpack and node-sass, no longer installs |
| [Vitest](https://vitest.dev/)                                                                   | Runs the unit tests                                                                                                         | It shares Vite's configuration, so the tests read the code as the build does                                  |
| [Testing Library](https://testing-library.com/) and [jsdom](https://github.com/jsdom/jsdom)     | Test the components in a page without a browser                                                                             | The tests look for what the player sees, such as a heading, and start faster than a browser                   |
| [Playwright](https://playwright.dev/)                                                           | Tests the built game in Chromium, at desktop and phone size, and draws the icons of the logo and the pictures of the relief | jsdom has no layout and no WebGL: only a browser can draw the map and tell that the page fits the screen      |
| [oxlint](https://oxc.rs/docs/guide/usage/linter) with [ESLint Stylistic](https://eslint.style/) | Checks the code, and the blank lines around returns, declarations and blocks                                                | Biome cannot ask for those blank lines, and typescript-eslint does not support TypeScript 7 yet               |
| [oxfmt](https://oxc.rs/docs/guide/usage/formatter)                                              | Formats the code and sorts the imports                                                                                      | It comes from the same project as oxlint, and does both in one step                                           |

The game is published on [GitHub Pages](https://docs.github.com/pages): it is free, and the game needs no server.

## Development

You need Node 24.15 or later.

```sh
git clone https://github.com/ajmasia/cities-quiz.git
cd cities-quiz
npm ci          # install the dependencies
npm run dev     # start the game at http://localhost:5173/cities-quiz/
```

| Command                   | What it does                                                       |
| ------------------------- | ------------------------------------------------------------------ |
| `npm run build`           | Build the game into `dist/`                                        |
| `npm run preview`         | Serve that build, to see it as it is published                     |
| `npm run typecheck`       | Check the types                                                    |
| `npm run lint`            | Check the code style and formatting                                |
| `npm run format`          | Fix the code style and formatting                                  |
| `npm test`                | Run the unit tests                                                 |
| `npm run test:e2e`        | Build the game and run every browser test on it in Chromium        |
| `npm run data:borders`    | Download the borders again                                         |
| `npm run data:capitals`   | Download the countries and their capitals again                    |
| `npm run data:extents`    | Work out again where each country starts and ends                  |
| `npm run data:flags`      | Download the flags again                                           |
| `npm run data:geonames`   | Download the second source of the capitals again. It needs `unzip` |
| `npm run data:population` | Download the population again                                      |
| `npm run data:relief`     | Download the relief again. It needs `unzip` and Chromium           |
| `npm run data:rivers`     | Download the rivers and the lakes again                            |
| `npm run logo`            | Redo the icons and logo files from `src/logo.svg`                  |

The browser tests, `npm run logo` and `npm run data:relief` need Chromium once: `npx playwright install chromium`.

### Where things are

| Path                 | What it holds                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/`               | The game, with its unit tests next to the code: `game/` for the rules and the screens, `explore/`, `map/`, `data/` for the countries and `i18n/` for the languages |
| `e2e/`               | The browser tests                                                                                                                                                  |
| `scripts/`           | What `npm run logo` and the `data:*` commands run, and the change to MapLibre                                                                                      |
| `public/`            | Files published as they are: the icons, the flags, the relief and the web manifest                                                                                 |
| `docs/`              | How the data is made, the images of this page and the record of the 2018 game                                                                                      |
| `.github/workflows/` | The [CI workflow](./.github/workflows/ci.yml): checks and publishes                                                                                                |

### Updating MapLibre

Vite changes one line of MapLibre's shader, in development and in the build, so that the far side of the globe is not
seen while it becomes a map. When a new version of MapLibre has another line there, the unit tests and the build stop:
[`scripts/hide-far-side.ts`](./scripts/hide-far-side.ts) explains what it does.

### Publishing

Every merge to `master` publishes the game, once everything in CI has passed. What is published is the build that CI tested.

### What runs where

| Where                                          | What runs                                                                                                                                       |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Your computer, before you open a pull request  | Everything: `npm run typecheck`, `npm run lint`, `npm test` and `npm run test:e2e`, which has every browser test. All of it must pass           |
| CI, on each pull request and merge to `master` | The types, the linter, the unit tests, the build and one short browser test, at desktop and phone size: the map loads and a round can be played |

The rest of the browser tests stay out of CI because it has no graphics card, and drawing the map there is slow. To run
only the short one, tagged `@smoke`: `npm run test:e2e -- --grep @smoke`.

## Data

| Data                                  | Source                                             | License                                                               |
| ------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------- |
| Borders, rivers, lakes and relief     | [Natural Earth](https://www.naturalearthdata.com/) | [Public domain](https://www.naturalearthdata.com/about/terms-of-use/) |
| Countries, capitals and coordinates   | [Wikidata](https://www.wikidata.org/)              | [CC0](https://creativecommons.org/publicdomain/zero/1.0/)             |
| Population                            | [United Nations](https://population.un.org/wpp/)   | [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/)     |
| Flags                                 | [flag-icons](https://github.com/lipis/flag-icons)  | [MIT](./public/flags/LICENSE)                                         |
| A second source to check the capitals | [GeoNames](https://www.geonames.org/)              | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)             |

[docs/data.md](./docs/data.md) explains how each file is made, what is changed from its source, and which countries have
a capital that needs a note.

## Contributing

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), one logical change each.
- Versions follow [Semantic Versioning](https://semver.org/), and every visible change goes in the
  [changelog](./CHANGELOG.md).

## License

[MIT](./LICENSE)
