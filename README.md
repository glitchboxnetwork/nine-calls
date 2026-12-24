# Nine Calls

A 70-second shotcalling minigame for event booths. Three islands, one shield, nine storm calls.

In team esports, the shotcaller hears four people talk at once, works out where the other team really is, and commits before it's certain. Nine Calls turns that one skill into a game anyone can pick up.

## How it plays

1. Four bird lookouts call out storms: "2 at A", "1 left A for C", "B is clear".
2. Send the shield to the island with the most storms. Click or tap it, press 1, 2 or 3, or use a standard controller: X, Y and B pick islands A, B and C.
3. Calling early scores more, but the next line may change the answer.

Calls 1 to 3 only add storms. From call 4 the storms move. From call 7 one line crackles with static: it's wrong, so ignore it.

Every game has a 4-character code. Type a friend's code on the title screen, or open the page with `?code=K7QX`, to get the same nine calls.

## Run it

Needs Node 22.18 or newer.

```
npm install
npm run dev      # play while you edit
npm test         # rules
npm run build    # one file: dist/index.html
```

`dist/index.html` works offline, straight from a USB stick.

## At a booth

- After opening the page, click it or press a key once to enable sound; a controller button doesn't count.
- The game returns to the title after three missed calls, or a minute on the result screen.
- On a standard controller, A starts from the title or starts another game from the result screen; X, Y and B pick islands A, B and C during a round.
- The top nine scores stay in that browser. Shift+Delete on the title screen clears them.
- M turns the sound off. Esc goes back to the title.

## How it was made

The first version was written with Claude. Development continues in JetBrains tools: list here which ones, and what each did, before submitting.

Artwork and sounds are original. Fonts: Bagel Fat One and Outfit, both under the SIL Open Font License.

MIT licensed. Not affiliated with Cloud9, JetBrains or Riot Games.
