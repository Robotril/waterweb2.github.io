# Godot version: what "the same game" means

`reference.json` is the answer key. It was recorded by running the browser game (commit f8f1a5e, the live version). Measure the Godot build the same way and compare.

## Numbers that have to match

| What | Allowed difference |
|---|---|
| Court, rim, arc and corner-three sizes | none |
| Top speed, with and without the ball | 3% |
| Time to reach 90% of top speed, time to stop | 0.05 s |
| Shot success, by skill, distance and timing | 0.06 |
| Green window and ideal release time | 0.005 s |
| Dunks: all 33, time to the rim, height of the ball | 0.05 s, 0.05 m |
| Game totals over 10 or more computer games | 20% (the sample is small) |
| Hand to ball while dribbling and dunking | touching: gap under 5 mm, no deeper than 5 mm |

## Controls that have to match

| Action | Keyboard | Touch |
|---|---|---|
| Move | WASD | left stick |
| Shoot, hold and let go | Space or J | Shoot button |
| Pass, call for it, steal, dive | K or E | Pass button |
| Dribble move | arrow keys (two together make a diagonal, 55 ms wait), or L | flick on the move button, 8 directions |
| Taunt, shove | T, H | their buttons |

Gamepad: left stick, A or X shoot, B pass, Y or right shoulder move, right stick move, left shoulder shove, d-pad up taunt. The game is played on a phone held sideways, so touch is not optional.

## Parts of the game

Tick only what has been played in the Godot build. Anything left out is listed for the player, not skipped quietly.

- [ ] 5 on 5 full court, 1 on 1 half court, two players on one keyboard
- [ ] Shooting, layups, all 33 dunks, lobs, putbacks, blocks, contests
- [ ] 14 dribble moves, ankle breakers
- [ ] Fouls and reactions, free throws, six fouls, technicals, ejections
- [ ] Out of bounds, inbounds, shot clock, timeouts, substitutions, halftime, overtime
- [ ] Plays and defenses (man, 2-3 zone, press, pack)
- [ ] 16 teams with their colors, logos, floors and kits; every body build, face, hair and piece of gear
- [ ] Commentary, crowd, music, sound effects
- [ ] Practice, 3-point contest, dunk contest
- [ ] Player career, coach career, franchise, saves
- [ ] Menus that fit one sideways phone screen (`design/landscape.html`, `js/shell.js`)
- [ ] Cutscenes, press, social, life, rivalries, training, trophies
