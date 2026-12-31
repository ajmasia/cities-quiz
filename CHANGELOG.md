# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [2.2.0] - 2026-12-31

Three more ways to play, your progress saved in the browser, and layers for the map.

### Added

- Explore, a way to learn before playing: tap a country, or find it by its name or its capital, and see its flag, capital, continent and population.
- An Enter button once the map has loaded, so that the background sound comes in with the globe. A muted game, or a browser that already allows sound, opens by itself.
- Reverse, a third way to play: the map marks a capital, and you choose which one it is from four of the same continent.
- Review, a fourth way to play: it asks again the capitals you have played when they are due, from the next day to 30 days later.
- Your progress, a button on the start: the capitals learned in each area and the ones due today, saved in the browser after each answer.
- Map, a button beside the zoom that turns the borders, the rivers and the relief on and off, during a game too.
- The mouse is a closed hand while the map, the globe or the pin is dragged.

### Changed

- Every choice of the start is in view on a short phone, with no need to scroll.
- The name of the game is under the logo while it loads.
- The lists have a thin scroll bar in the colours of the game, seen while they scroll and for a moment when they open.

### Fixed

- Nothing of the far side of the globe is seen over the near one while it becomes a map, or a map becomes it.
- The map goes to the next question from where the answer left it, with no jump.
- The ring that marks a button with the focus is whole in How to play.

## [2.1.0] - 2026-12-31

The capitals of the whole world, with a new look, sounds and a panel that says how to play.

### Added

- A new look: a globe that turns at the start, a flight to the map, and a map that fills the screen with everything else floating over it.
- Each country asked takes a colour for how close the guess was, and keeps it until the game ends.
- A moving logo while the map loads, a line that is drawn to the capital and confetti for the winner. With reduced motion there is none of it.
- The sources of the data and the code, at the foot of the start.
- How to play: a panel with the rules, the colours and the keys, on the start and during a game.
- Distances to choose in that panel: how near a right guess is, and the most that a miss takes.
- Play in Africa, America, Asia, Europe, Oceania or the whole world, with 300 km per capital outside Europe.
- The data of the 195 countries of the world, with their borders in detail.
- Soft sounds for the pin, a hit, a miss, winning and losing, with a button to mute them that the game remembers.
- A soft background sound on the start and on the result, different after winning and after losing. The same button mutes it.
- How to play names each colour in words.

### Changed

- The first 50 km are free in both difficulties, and a miss takes the kilometres beyond them, 500 at most. Easy only adds the name of the country.
- The game is always dark.
- The map can be dragged at any zoom, and the player can come closer.
- CI runs one short browser test on one machine. The whole suite runs on a computer before a pull request.
- On a wide window, the result is at the left of the globe and does not cover it.
- With many capitals to review only their list scrolls, and "Play again" is always in view.

### Fixed

- After a guess, a screen reader says the answer and not only the name of the next button.
- A double tap on Confirm no longer skips the answer.
- The globe comes back with no jump from a flight left halfway, and no press outside it or right click stops it.
- The flight starts with no jump from a globe turned to a pole.
- A phone that turns during the flight to the whole world lands with every capital in view.

## [2.0.0] - 2026-12-30

The game, written again from scratch, and the first version of it that can be played.

### Added

- Locate, the first way to play: find 10 or all 45 capitals of Europe, in normal or easy, before you run out of kilometres.
- A text while the map loads, and zoom buttons that show when they have reached their limit.
- New project base with React, TypeScript, Vite and MapLibre, with tests, a linter and CI.
- The game is published on [GitHub Pages](https://ajmasia.github.io/cities-quiz/) at every merge to `master`.
- The game's logo, on the start page, the browser tab, the home screen and the README.
- An unlabelled map of Europe that moves and zooms by touch, mouse and keyboard, with no API key.
- The 45 countries of Europe with their capitals, checked against a second source.
- The page in Spanish and English: it starts in the browser's language and the player can change it.
- A record of the original game in `docs/v1`.
- The MIT license in a `LICENSE` file.

### Removed

- The 2018 code, which stays in the `v1.0.0` tag.

## [1.0.0] - 2019-02-06

The original game: find 16 European cities on an unlabelled Google map with a budget of 1500 km.

[Unreleased]: https://github.com/ajmasia/cities-quiz/compare/v2.2.0...HEAD
[2.2.0]: https://github.com/ajmasia/cities-quiz/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/ajmasia/cities-quiz/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/ajmasia/cities-quiz/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/ajmasia/cities-quiz/tree/v1.0.0
