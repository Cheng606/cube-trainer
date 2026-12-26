# Cube Trainer

Learn the 16 algorithms for 2-look OLL and 2-look PLL.

## Run it on a Mac

1. Install Node: get the **LTS** version from <https://nodejs.org> and run the installer.
2. Open **Terminal** and go to this folder. Type `cd `, drag the folder onto the window, and press Return.
3. Once only, while online: `npm install`
4. Every time: `npm start`

Your browser opens <http://localhost:5280>. To stop the app, press Control + C in Terminal.

The port is fixed, because the browser ties saved settings and progress to the address. If something else is
using 5280, the app stops with an error instead of moving.

Run the tests with `npm test`.

## How it works

- `src/cube.ts` is the simulator. Every picture and animation comes from it.
- `src/cases.ts` holds the 16 cases. Each one is made by applying the inverse of its algorithm to a solved cube.
- `src/cases.test.ts` checks that each algorithm solves its case and each hold description matches its picture.

## Stages

- [x] **a** Simulator, tests, pictures, Learn mode, cube colours
- [x] **b** Recognise, Recall, Set-up, saving progress, export and import
- [ ] **c** Solve timer, notation drill, charts, Today's session

How practice works:

- Known: 5 right in a row under 4 seconds in Recognise, and 5 in a row under 10 seconds in Recall. Both targets can be changed.
- Bring in the next case once the current one is right 3 times in a row at any speed. It doesn't have to be known.
- Order: 1, 2, 4, 5, 11, 13, 14, then the rest. Skipping ahead is allowed.
- Up to two cases are being learned at once. Wrong and slow cases come back more often (`weight` in `src/progress.ts`).
- PLL answers count as right when only a final turn of the top is left.
