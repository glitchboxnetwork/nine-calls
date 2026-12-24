# Nine Calls: notes for Junie

A 70-second event minigame. Plain TypeScript and Vite, no framework.

- `src/engine.ts` holds the rules and has no DOM code. Change rules here, and cover them in `test/engine.test.ts`.
- `src/main.ts` runs the screens, clock and input. All timing comes from one `requestAnimationFrame` loop.
- `src/art.ts` holds the SVG artwork, `src/card.ts` draws the result poster, `src/sound.ts` makes the sounds.
- Artwork, names and sounds must be original. Don't add Riot, Cloud9 or JetBrains logos, characters or audio.
- The build must stay one HTML file that runs with no internet.
- A visitor must understand the game in one sentence and finish in under 90 seconds.
- Run `npm test` and `npm run build` before finishing.
