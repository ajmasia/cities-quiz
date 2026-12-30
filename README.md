# Cities Quiz

A free web game to learn the capitals of the world by placing them on a map.

It is being rewritten from the ground up: [#1](https://github.com/ajmasia/cities-quiz/issues/1) has the plan. The
original game, from 2018, is kept in the [`v1.0.0`](https://github.com/ajmasia/cities-quiz/tree/v1.0.0) tag and
described in [docs/v1](./docs/v1/README.md).

## Development

You need Node 24.15 or later.

```sh
npm ci          # install the dependencies
npm run dev     # start the game at http://localhost:5173
npm run build   # build it into dist/
```

| Command             | What it does                           |
| ------------------- | -------------------------------------- |
| `npm run typecheck` | Check the types                        |
| `npm run lint`      | Check the code style and formatting    |
| `npm run format`    | Fix the code style and formatting      |
| `npm test`          | Run the unit tests                     |
| `npm run test:e2e`  | Build the game and test it in Chromium |

The browser tests need Chromium once: `npx playwright install chromium`.

Built with React, TypeScript, Vite and [MapLibre](https://maplibre.org/).

## Contributing

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), one logical change each.
- Versions follow [Semantic Versioning](https://semver.org/), and every visible change goes in the
  [changelog](./CHANGELOG.md).

## License

MIT
