# Cities Quiz v1 (2018)

This is a record of the original game as it stood before the rewrite. The code is preserved in the
[`v1.0.0`](https://github.com/ajmasia/cities-quiz/tree/v1.0.0) tag (commit `60f1a76`).

It was written in April 2018 as a technical assessment, one of the author's first. The last change is from
February 2019.

![Start screen](./start.png)
![A round after placing the pin](./round.png)

## How it plays

1. The player sees a map of Europe with country borders and no labels.
2. Each round names a city. The player drags a pin to where they think it is and presses **Place**.
3. The game shows the real location and the distance between both points.
4. A guess within 50 km counts as a city placed.
5. The distance of every guess, correct or not, is taken from a budget of 1500 km. The game ends when the budget
   runs out.

Both numbers live in `src/config.js` (`SUCCESSFUL_DISTANCE`, `INITIAL_KM_LEFT`).

## How it is built

| Part | Technology |
| --- | --- |
| Map | Google Maps JavaScript API with its `geometry` library |
| UI | Bootstrap 4, jQuery (required by Bootstrap), SweetAlert 2.1 |
| Events | pubsub-js |
| Styles | Sass through node-sass 4 |
| Build | webpack 3, Babel 6 |

| File | Role |
| --- | --- |
| `src/entry.js` | Creates the three controllers |
| `src/js/startController.js` | Creates the map and shows the initial scores |
| `src/js/gameController.js` | Rounds, pins, distance, game over |
| `src/js/scoresController.js` | Updates the scores when the game publishes an event |
| `src/js/capitalCities.js` | The 16 cities and their coordinates |
| `src/js/mapStyles.js` | Google Maps style that hides labels |

It has no tests, linter or CI.

## State in December 2026

- **It does not install on a current machine.** On Node 26, `npm ci` rejects the lockfile as out of sync and
  `npm install` fails to compile node-sass 4.7.2.
- **The published site is gone.** `citiesquiz.antoniomasia.com` no longer resolves.
- **A Google Maps API key is committed** in `src/index.html` and stays in the history.

## Known issues

These come from reading the code; the game was not run.

- Three of the 16 cities are not capitals: Zurich, Hannover and Jerez de la Frontera.
- Athens is stored about 34 km from its real position, which uses up most of the 50 km margin. Budapest is about
  10 km off.
- The country of each city is never shown.
- The game cannot be won: after the last city the list starts again.
- Each guess adds another listener to the **Next** button, so later rounds are initialised several times.
- A correct guess that also exhausts the budget triggers both the success and the game over dialogs.
- Pins can only be dragged, which makes the game unusable with a keyboard.
- Progress is not saved: a reload starts from zero.
