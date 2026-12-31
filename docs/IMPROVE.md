# An improvement run

A way of making the game better without a list of wishes: look at it with fresh eyes, write down what is not believable, fix it in stages, and prove each stage. Say **"do an improvement run"**, or narrow it: *"an improvement run on the bathrooms"*, *"on lighting"*, *"on speed"*, *"on sound"*.

The standing decisions in `CLAUDE.md` always apply. This file is only about the way of working.

## 1. Look

Take pictures of the real game before reading any code. Code tells you what was meant; the picture tells you what is there.

```bash
node tools/bench/survey.mjs --rooms kitchen,mess,school,garden
```

- One sheet per kind of room lands in `.bench/survey/`: from the door, from the middle, and two views with the flashlight. Four or five rooms take about a minute.
- `--walls` follows the walls, for furniture and what hangs there. `--move` shows standing, setting off, walking and stopping: many faults only exist while moving. `--gun mp7` puts a gun in his hand.
- Go through every kind of room over several runs, or only those the run is about. `--from 2,24,2` finds other copies, in a different state of decay. One room is never proof: look at a clean one and a foul one.

## 2. Judge

Ask of everything in the picture:

- **Would it do this in the real world?** Moss needs damp and something rough. Dirt gathers where hands, feet and water go. Wood left in the wet turns brown and rots.
- **Does it stand on, hang from or lead to something?** Pipes end in a wall or a tank. Nothing floats, nothing goes through anything else.
- **Is it the right size, and can it be used?** Doors open, seats can be sat on, a path can be walked.
- **Does it blend?** Wall and floor agree where they meet. Nothing is spotless in a filthy room, and nothing is buried in green.
- **Does it have a reason to be there?** Something with no place in the ship's design is a joke, however well drawn (the old tram).
- **Does it repeat, flicker, smear, tear or pop?** Check this moving, not standing still.
- **Can it be read?** Signs, dark corners, blown-out lamps.

## 3. Make the list

- Number the findings, most disturbing first. One line each: where, what is wrong, what it should be like instead.
- Attach the pictures that show it.
- Leave out what cannot be seen in play, and mark guesses as guesses.
- Show the owner the list and talk it through before large changes. If the owner has already said "just fix everything", go straight on.

## 4. Fix in stages

- Group what belongs together (surfaces, furniture, one big feature) into stages that can each be finished, tested and published alone.
- Fix the cause rather than the one room: a wrong material is wrong everywhere it is used.
- A big new thing gets a short design first: where it sits in the ship, how he meets it, what it costs to draw.
- New wishes that come up on the way go at the end of the list, so nothing is lost or left half done.

## 5. Prove each stage

1. **Same pictures again**, of the same rooms, and look at them properly. The first try is seldom right; two or three rounds are normal.
2. **Places that were not meant to change**, two or three of them.
3. **Speed**, before and after:
   ```bash
   node tools/bench/bench.mjs --ref HEAD --rooms kitchen,corridor*
   ```
   Differences under about half a millisecond are noise. 16.7 ms is the budget for 60 pictures a second. A change that costs more has to be worth it, or be made cheaper.
4. **Errors**: `survey` prints them at the end.
5. **Triangles**, for the phone: `survey` prints them for each room, at the chosen quality (`--tier low` for the phone's).

Rules for the test browser: one window with one tab, and never two tests at once, because they slow each other down and spoil the numbers. Keep each run to about a minute and split long lists. This computer cannot show how a phone behaves, so say that it is untested there.

## 6. Publish and report

- Commit and push each finished stage to `main`, wait for the deploy, and check that `version.json` has the new commit.
- Add a line to `src/game/news.js`: what changed and where to find it.
- Write what was learnt into the fitting file in `docs/notes/`, above all what was tried and did **not** help. Correct old notes instead of adding a second one.
- Tell the owner the build number, what to look at first, and plainly what is still wrong or was not tested.

## When to stop

When the list is done, or when what is left is a matter of taste. Then hand it over: an hour of the owner playing finds things no picture shows.

## Example

The first run (December 2026, finished with build 104) began with one remark, that the garden floor was too green. It became 16 findings: rust like cushions, clean white things in filthy rooms, kitchen drawers in a cargo bay, pipes that ended in the air, a tram with no track. Each was photographed, fixed at its cause, compared and published in stages. The largest, the tram, was designed anew instead of being repaired.
