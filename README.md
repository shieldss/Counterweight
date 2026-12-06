# Counterweight

Jiu-jitsu game plans for every matchup. An installable, local-first no-gi training app for six builds and 36 directional matchups. Relative weight and observed reactions are separate inputs; the starting plans are coaching-informed training hypotheses, not promises about what works by body type. The default flow is an editable-selection companion to a seated / lockdown, weave-pass, and scarf-hold game.

## Run and test

```sh
node --test tests/*.test.mjs
python3 -m http.server 8000 --directory docs
```

Visit http://localhost:8000/. Open once online before using offline. No account or cloud data sync; export a JSON backup before clearing browser data.

## Publish

In GitHub repository Settings → Pages choose **Deploy from a branch**, then **main** and **/docs**. The app is served directly from `docs/`. When updating, bump the service worker's cache version along with the app version. Pages serves the UI and bundled app only; profile and logs stay on the device.

## Full JSON backup

Go to **Settings → Backups & data → Export JSON**. The file includes all saved app setup, custom moves and linked follow-ups, built-in move overrides, custom submissions and video URLs, A-game favorites, position timelines, and round logs. The bundled position, move, and submission catalog is included under `catalog` as a readable reference. Positions themselves are built into the app; imports restore your saved data and position assignments without replacing the bundled catalog. Older backups still import, and already saved rounds are not added twice.

## Starting positions

On **Matchup**, choose a **Starting position**, then open **Drills & position notes** to see the drill and related positions for your current step. Switching starts leaves other timelines saved. On first launch, choose **Practice without opponent details** if you only want to work a position. The library covers neutral starts, guard families, pins, turtle, front headlock, and leg entanglements from the relevant perspectives. Every position includes an objective, a defensive priority, a drill, and links to the positions that can follow. The original personalized flow remains under **A-game flow**. Position drill logs are stored alongside, but counted separately from, the original matchup cue rounds. Existing backups still import.

Open the **Settings gear** in the top-right corner for My Game, backups, and the installed version. **Check for updates** installs a published app update and reloads without touching local data. The first release with this control may require closing other Counterweight tabs and reopening online once. For every future release, bump the version in `docs/data.mjs` and the shell cache version in `docs/sw.js` together, and add new offline assets to the shell list.

Round entries are appended separately from navigation and setup. Multiple windows in the same browser storage can save rounds without replacing one another’s history. This is local storage, not cross-device sync.

In **Settings → My A-game**, pick a starting position and save offense and defense favorites from a suggestion, your own move list, or a custom name. **Matchup** and **A-game flow** share a local rehearsal timeline for each starting position. Select a move, then a successful landing or a possible counter to follow; **Back one step** or **Restart from step** lets you revisit any saved exchange; the original path is kept until you choose a new outcome. These are practice scenarios, not predictions, and never add rounds to the Round log. Favorites and completed exchanges are included in the JSON backup.

The offline A-game catalog offers hundreds of role-specific choices across all starting perspectives. The editor groups variants, controls, entries, transitions, escapes, and resets by offense and defense, with references for the selected position. Repeated options in different positions reflect distinct starting contexts. Saved custom choices and existing plans are unchanged.

The Matchup and A-game timelines use the **selected move**, not just its starting position, to show two source-linked defensive possibilities. The offline library covers catalog choices and starter slots; close variants share a defensive profile where appropriate. These are practice scenarios synthesized from the cited coaching systems, not live predictions or individually validated match statistics. Custom names not in the catalog use manually selected position outcomes. Existing saved exchanges retain their original branch.

Tap **Browse position moves** to open the move list directly and rehearse any catalog move without replacing a favorite. **Move successful** shows plausible landings for the move and starting role. For example, after a standing single-leg takedown you can choose top open guard, top half guard, side control, or top turtle based on what you actually secured. A tie, entry, or retention move can succeed without changing major positions. For an unrecognized custom move, select the successful landing yourself. Successes are practice branches, not automatic match predictions or scored results.

The **Submissions** menu appears in the **Your moves** lane at positions with listed no-gi finishes. Selecting one records a sport submission finish and ends that timeline. Use **Back one step** or **Restart from step** to try a different branch. These are names for practice plans, not instructions or a ruleset legality check.

Under **10th Planet positions**, choose Lockdown, Rubber Guard, or the Truck as a starting point, or reach them from the matching moves in the timeline. Rubber Guard includes named variants such as Mission Control, New York, Chill Dog, and Invisible Collar. The corresponding submission menus include Electric Chair, Gogoplata, Twister, and Banana Split. Always match the finish to the agreed ruleset.

For a custom offense or defense favorite, use **Use defenses from** in **Settings → My A-game** to select a similar catalog move at the same position. The matchup and A-game flow use that move’s counter choices while retaining the custom name. This does not guess landings or submission results for a custom move.

On the first launch, **Matchup** shows setup only. Save the matchup to collapse setup and open the timeline. On later launches and returns to the tab, a saved matchup opens directly to its timeline. Expand **Edit matchup** to revise it; the timeline is hidden until you save or cancel. Optional notes and weights do not block setup. The pencil at the bottom left of a timeline exchange opens its position favorites.

The reset icon in the timeline header clears the current starting position’s exchanges, including any submission finish, after confirmation. Matchup setup, favorites, round logs, and timelines for other starting positions remain saved.

A star and **A-game** badge identify a saved position favorite in either timeline. Newly saved exchanges keep that marker even if you later change the favorite.

When the opponent’s build is known, **Rehearse first** can prioritize a move-specific counter based on its mechanics and the selected build and relative weight. This is a practice heuristic, not evidence of which defenses are most frequent for a build. Both alternatives and their outcomes remain available. Unknown or tied builds retain the standard order.

**Settings → Appearance** offers the original Counterweight style, iOS, Material You and Glass, with independent Light, Dark or System modes. Use either suggested palette or custom primary and secondary colors. System follows light/dark only; a web app does not extract the Android wallpaper palette. Theme settings work offline, are saved locally, and travel in Counterweight JSON backups.

The Belt themes group adds **Black belt**, **Brown belt**, **Blue belt**, and **White belt**. They apply to the app, the Matchup lanes, and new Share recap images. The poster uses the selected light or dark mode and adds a belt label. Other themes keep the original recap palette.

A standing Russian tie (two-on-one) is offensive control. A successful entry opens **Russian tie · Controlling** and offers follow-ups. Grip breaks that actually return both players to neutral still lead to **Standing · Neutral**. Older saved branches retain their recorded outcomes.

A completed timeline becomes a rehearsal recap. **Share recap** opens native file sharing where supported; **Save PNG** always exports a local image instead. The image contains the planned exchanges and finish, not matchup builds, weights, notes, or round logs. The recap and export work offline.

The left-side rewind arrow on a completed exchange restarts at that exchange. The arrow on the current exchange goes back one step. Both preview the restart without changing the saved path until you select a new outcome.

**Matchup** offers suggested next moves ranked by whether their plausible successful landings lead to a submission position. You still select the observed outcome. Under **Settings → Submissions**, add your own named finishes and link each to a position. They appear next to the built-in finishes wherever that position is reached. Editing or removing a saved submission does not rename or erase old completed plans.

Recap images are fixed **1080 × 1350 (4:5 portrait)** for feed posts. Long timelines split into ordered slides with a continuous numbered path. Use the slide arrows to preview or save each PNG; native file sharing can send the whole set together.

In **Settings → Submissions → A-game submissions**, choose a position and star built-in or custom finishes. They appear first in that position and are labeled **A-game**. A saved exchange retains the designation in its recap, even if you unstar the submission later.

## Strategies

Open **Strategies** to see reach, frame, and relative-weight considerations from the saved matchup. Pick any position and perspective to see an offensive goal, a defensive priority, matchup cues, and a short positional drill. The selection is separate from the Matchup timeline, and general position guidance is available before any matchup is saved. Build-based cues are ideas to test, not claims about what someone will do.

**Copy prompt** puts the selected position, saved builds, relative weight, any opponent notes, and two starting objectives on the clipboard for a deeper ChatGPT conversation with linked coaching or competition examples. The feature does not send anything or modify the matchup. The prompt and Strategies tab work offline.
