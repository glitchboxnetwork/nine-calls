# Building Nine Calls with Junie

Nine Calls is a 70-second shotcalling game for event booths ([play it](https://nine-calls.vercel.app), [watch the demo](https://youtu.be/gJdhy6tV3iM)). This is how we used Junie, the JetBrains coding agent, to build three of its features: what we asked for, what came back, and what we had to fix.

## Who did what

- **Claude** wrote the first version of the game. It also wrote the briefs for Junie, reviewed and tested every run, and drafted this write-up from the briefs and logs.
- **Junie CLI** 26.12.2, with the Junie Lite model, wrote all the code for three features: controller support, the birds' personalities and the background music.
- **Tenrin** entered the hackathon and approved each feature before it went into the main version.

Junie ran from the command line, not inside an IDE.

## How we worked

1. **Standing notes.** [`.junie/guidelines.md`](.junie/guidelines.md) tells Junie where everything lives and which rules never change. For example, the build must stay one offline file.
2. **One brief, one run.** Each brief covered one feature and told Junie to leave its changes uncommitted, so every change could be read first.
3. **Review, then a fix brief.** After each run, Claude read the changes, ran the tests and played full games in a browser. Problems went back to Junie as a numbered list.

## The eight runs

| Run | Time | What review found | Tests afterwards |
| --- | --- | --- | --- |
| Controller 1 | 1:22 | A controller with an unusual button layout could pick the wrong island | 10 |
| Controller 2 | 1:08 | All fixed | 11 |
| Birds 1 | 1:56 | The panicky bird looked angry, and the cheerful one seemed to wear a chef's hat | 11 |
| Birds 2 | 1:58 | Better, with three drawing details left | 11 |
| Birds 3 | 1:11 | Accepted | 11 |
| Music 1 | 4:20 | Almost too quiet to hear, and some notes were off the beat | 14 |
| Music 2 | 6:58 | Too loud, about 9 dB above the birds' calls | 16 |
| Music 3 | 1:24 | Accepted | 18 |

That's about 20 minutes of Junie's time in total. The project had 7 tests before Junie started, and Junie wrote the other 11.

## 1. Controller support

This is the whole first brief:

> Add gamepad support for an event booth, using the browser Gamepad API. On the standard mapping, X, Y and B pick islands A, B and C during a round, and A starts a game from the title or result screen. Each press counts once. Keep keyboard and touch working. Put the button mapping in its own file without DOM code and add tests for it. Mention the controller in the README. Follow .junie/guidelines.md. Leave the changes uncommitted: do not commit or push, and do not touch anything outside this folder.

Junie finished in 1 minute 22 seconds, with tests. Review found one real bug: the game never checked the controller's layout, so an unusual controller could pick the wrong island. The fix brief named the file, the rule and the missing test, and Junie fixed it in one run.

The code is in [`src/gamepad.ts`](src/gamepad.ts), with tests in [`test/gamepad.test.ts`](test/gamepad.test.ts).

## 2. Four bird personalities

The brief asked for a panicky red bird, a cheerful yellow one, a sleepy teal one and a deadpan violet one. It also set a limit: the birds must never hint at which call is wrong.

Junie kept to that limit from the first run. The drawings took longer. No test can tell you that a worried bird looks angry, so each fix brief described what a player would see. For example, the drop on the red bird's face "sits under the eye and looks like a tear".

The birds are in [`src/art.ts`](src/art.ts).

## 3. Original music

The brief asked for a light, bouncy 8-bar loop at about 112 BPM, played entirely by code with no audio files. It had to get tenser as the storms get worse, and quieter while a bird is talking.

The timing was good from the start: no doubled notes and a clean loop. The volume was not. After the second run Junie estimated a peak of -19 dBFS, and said plainly that "this is not a browser-render measurement". Measured in a real browser, the peak was -7 dBFS, which is far louder. The browser's compressor was adding volume that the estimate had left out.

For the last run, Claude supplied the exact volume settings. Junie applied them, removed the compressor and added a test so it can't come back unnoticed.

The music is in [`src/music.ts`](src/music.ts) and [`src/sound.ts`](src/sound.ts).

## What we learned

- **Short, exact briefs work.** Naming the file, the rule and the test gave the fastest results.
- **Say what must not change.** "Never change the wording, timing or readability of the calls" protected the game while the birds changed around it.
- **Look, listen and measure.** Tests passed on versions that looked or sounded wrong.
- **Expect more rounds for visual and sound work.** The controller took two runs. The birds and the music took three each.
- **Junie was open about what it hadn't checked.** Its note about the volume estimate showed us exactly what to measure.

## What we haven't tested

- The controller support was tested with a simulated controller, not a real one.
- The music was measured in a browser. Its levels weren't tuned by ear.
