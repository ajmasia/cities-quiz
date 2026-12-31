# Cities Quiz

A free web game to learn the capitals of the world on a map with no names, in English and Spanish. It is a static page
made with React, TypeScript, Vite and MapLibre, with no server and no API key. Every merge to `master` publishes it at
<https://ajmasia.github.io/cities-quiz/>.

[README.md](./README.md) says how it is played and why each technology was chosen. [docs/data.md](./docs/data.md) says
where the data comes from.

## Commands

Node 24.15 or later. The browser tests need Chromium once: `npx playwright install chromium`.

- `npm ci`: install the dependencies.
- `npm run dev`: start the game at <http://localhost:5173/cities-quiz/>.
- `npm run typecheck`, `npm run lint` and `npm test`: the types, the style and the unit tests.
- `npm run format`: fix the style. Run it before each commit.
- `npm run test:e2e`: build the game and run every browser test. One file: `npx playwright test e2e/locate.spec.ts`.
  Another port, when 4173 is taken: `E2E_PORT=4200`.

Before a pull request, all of them must pass on your computer. CI runs the same, but only the browser test tagged
`@smoke`.

## Layout

- `src/game/`: the rules and the screens. The rules are plain TypeScript with no React, in `locate.ts`, `reverse.ts` and
  `progress.ts`.
- `src/explore/`: the way to look at the countries with no questions.
- `src/map/`: the map, the globe, the camera and the layers.
- `src/data/`: the countries, their population and the capitals that need a note.
- `src/sound/`, `src/fx/` and `src/i18n/`: the sounds, the effects and the texts in both languages.
- `src/App.tsx`: which screen is shown.
- `e2e/`: the browser tests. The unit tests are next to the code they test.
- `scripts/`: what builds the data and the logo, and the change to MapLibre's shader.

## Conventions

### Language

- Code, comments, commits, issues and docs are in simple English.
- Every text the player sees is in English and in natural Spanish, in `src/i18n/messages.ts`. The names and the notes of
  the countries are in `src/data/`.

### Code

- The linter asks for blank lines around returns, declarations and blocks, and for sorted imports.
- A comment says why, not what.
- Chance and the date are passed in to the rules, so a test can fix them.

### Tests

- Only the tests that are needed: a behaviour that matters or a fault that could come back.
- What depends on the layout or on the map needs a browser test: jsdom has neither.
- A test does not depend on which capital is asked, nor on how fast the computer is.

### What the player gets

- Everything works by touch, with the mouse and with the keyboard alone, and the focus is always seen.
- Look at each change at 1280x720, 375x553 and 667x375, in both languages: Spanish is longer.
- Text has a contrast of 4.5 to 1. A colour or a sound never says something that the text does not.
- With reduced motion, nothing moves by itself.
- Where the browser cannot save, or cannot play sounds, the game still works.
- The game asks no other site for anything, and no map shows a name.

### Data

- The files that `npm run data:*` writes are not edited by hand. Every source is in `docs/data.md`, with its licence.
- The owner decides the names, the capitals of `src/data/exceptions.ts` and the disputed borders: ask before you change one.

### Commits and versions

- [Conventional Commits](https://www.conventionalcommits.org/), small, with a short title and a body only when it adds
  something. No line that credits an AI tool, in commits or in pull requests.
- Work on a branch and open a pull request. The owner merges it.
- A change that the player sees adds a line to `Unreleased` in `CHANGELOG.md`. When it changes what another line there
  says, correct that one.
- A new way to play, technology or command goes in the README in the same pull request.
- Versions follow [Semantic Versioning](https://semver.org/). A version is a pull request of its own, and its tag goes on
  the merge commit.
- No personal data in the repository: no email and no path of anyone's computer.
