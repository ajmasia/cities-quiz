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

## Development

You need Node 24.15 or later.

```sh
npm ci          # install the dependencies
npm run dev     # start the game at http://localhost:5173/cities-quiz/
npm run build   # build it into dist/
```

| Command             | What it does                           |
| ------------------- | -------------------------------------- |
| `npm run typecheck` | Check the types                        |
| `npm run lint`      | Check the code style and formatting    |
| `npm run format`    | Fix the code style and formatting      |
| `npm test`          | Run the unit tests                     |
| `npm run test:e2e`  | Build the game and test it in Chromium |
| `npm run logo`      | Redo the icons from `src/logo.svg`     |

The browser tests and `npm run logo` need Chromium once: `npx playwright install chromium`.

Built with React, TypeScript, Vite and [MapLibre](https://maplibre.org/).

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
