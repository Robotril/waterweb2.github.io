# Blacktop Dynasty: handoff

Written 31 December 2026.

- **Play it:** https://blacktop-dynasty.potcake.workers.dev
- **Code:** `robotril/waterweb2.github.io`, folder `hoops/`, branch `claude/modest-archimedes-64ikmp` (not merged into the main branch, no pull request opened)
- **Live now:** Cloudflare Worker `blacktop-dynasty`, version `28b7a7ab`

**Everything in one place, for moving or rebuilding the game:** `COMPLETE_HANDOFF.md`. This file is the history by round.

## Latest change: career pages that fit one sideways phone

`js/shell.js` draws every career page as one screen: a left rail (Home, Player, Team, League, Life, Goals), a 44 px strip on top, and two or three panels. The page itself never scrolls; long lists scroll inside their own panel. Coaches get Home, Team, League, Coach, Trophies. General managers get Home, Team, League, Office, Trophies.

- `homePage` is the hub for every career, college and the other early routes included. Decisions that wait for an answer go in the "Needs you" panel; otherwise that panel shows the standings (or the season line before the pros).
- The player on Home and My player is the live 3D scene behind a window: the `.fig` panel is see-through and `Menu.frame` in `main.js` moves the camera so the player stands inside it.
- Section pages are in `PAGES`. A new page needs a tile there, so it stays at most two taps from the hub. Back from a page returns to the section it was opened from.
- Skills, the league pages (standings, leaders, advanced, award race, history), dunks and dribbles use the same frame: `skillsPage`, `leaguePage` and `windowPage` in `js/shell.js`. The dunk viewer aims its camera at the `#fig` window.
- The other deeper pages (playbook, training, team page, calendar, saves, outfits and so on) still use the older scrolling layout.
- `test/menus.js` checks all career kinds, the parts of the year and four phone sizes for anything cut off, too small or off the screen. `test/ui.js` clicks every tile.

## Earlier: the hand on the ball

- **Dribble.** Each player's own hand is measured against the ball (`grip` in `js/anim.js`), so thumb, palm and fingers lie on it. The gap was 8 to 18 mm and is now 0 to 3 mm on every body size.
- **Thumb.** The sculpted thumb pointed at the palm, so the ball could only rest on it. `openThumb` in `js/people.js` swings it out once, when the model loads.
- **Dunks.** A player finishes the last dribble before taking off, one hand carries the ball and the other fits around it, and the ball goes over the rim in the hand.
- **Lab.** `lab.html` was giving the dunk code the wrong ball, so there the ball never followed the hand. Fixed, and dunks are now framed with the rim in view.
- **Test.** `node test/touch.js` measures all of this.

## What the game is

A 3D basketball game that runs in the browser on a computer or phone. Three ways to play:

- **Player career.** Start in college, overseas, the development league or on your own, get drafted, then play in the pros. You only control your own player.
- **Coach career.** You coach and watch. You do not control players.
- **Franchise.** You run the team and can play the games.

All teams, players, schools and brands are invented. Players can keep many saves and carry them between devices with a save code (see Saves). There is no login and no multiplayer.

## Earlier: new players, new movement

**Bodies.** Everybody in the game is now built from one sculpted player (`data/master.*`), reshaped into 11 builds and 8 faces, with 17 hairstyles. A lighter copy is used far from the camera. Old saves keep their players: skin, hair, height, number, kit and gear carry over.
- What you pick in the creator shows on court: headband, sleeve, wristbands, leg sleeve, knee pads, goggles, durag, tattoos, frame and eye color.
- Jackets, suits, hoodies and hats are the same wardrobe as before, taken in to fit.

**Movement** (`js/anim.js`). Built in the order you asked for:
1. *Ball and hand.* The ball is moved first, then the hand is placed on its surface. Whatever a hand is doing, it is pushed out of the ball.
2. *Running.* Feet stay where they land. In real games a planted foot slides in about 12 to 15% of frames, down from 72%.
3. *Shooting and dunks.* Both hands are on the ball until it leaves.
4. *Changes between moves.* Speed carries over from one move to the next, so bodies do not snap.

**Your captured clips** are in: trips, catches, a rebound, a fishing celebration, an arm wave, a goofy dance and a rumba. What happens after a foul depends on how hard it was, how strong both players are, and chance: a nudge, a stagger, a trip or a hard fall. Catches and celebrations vary too. The new celebrations can be picked in the creator.

**Also**
- A new league cup of our own design, in the parade, the awards show and the champions' press conference. The one made in Tripo is not used: it looked too much like soccer's World Cup trophy.
- Ankle breakers happen about half as often between computer players, so they feel special.
- **Movement lab:** open `/lab.html` to play any move at any speed, one frame at a time, with the skeleton and the ball's path showing.

**Credits this overhaul:** Tripo about 265 for the trophy and the player model. Two motion tests did not show a charge.

## Earlier: reporters who remember you, scenes for every choice, and the out-of-bounds fix

**Reporters** (`js/reporters.js`)
- Seventeen people cover the league: eight in the press room, eight sideline reporters for local stations, and Kendall Brooks on every national game. Each has their own look, outlet, questions, and things they like and dislike.
- Your answers move how each one feels about you, from "Gone cold on you" to "Trusts you". It shows next to their name, on the Life and people page, and in how they greet you. A friend makes a good answer count for more and a bad one for less.
- Your home station usually sends the same person, so you get to know each other.
- **Exclusives:** now and then a reporter who likes you asks for a sit-down. You have four games to say yes. It is two questions about something real (your game, a big win, a rivalry, a controversy, your future), and it brings fans and a news story.

**Looks and places**
- Every team has its own cheer squad: uniforms in team colors, bows, two-color pom-poms and different hair. They dance at half-time and behind you after a win.
- Dinners rotate through seven restaurants and never repeat back to back.

**Scenes**
- Team interviews before the draft, training camp, signings, agents and life decisions now play as scenes. In interviews the team name, coach and general manager are always on screen, and they are the people who really run that team in your save. Skip drops back to a text page. With cutscenes off, everything is text.

**On the floor**
- When somebody steps out you see them go over the line, and the camera stays on that sideline. On sideline throw-ins for your team, a teammate throws the ball in to you. After a made basket your coach's trust still decides who brings it up.
- The Shoot button now shows in the final round of the 3-point contest. The dunk contest had the same problem.

## The round before: how players move, how games are decided, and four career systems

**On the floor**
- **Movement and contact** (`js/motion.js`): players build up speed, brake and plant a foot before turning. Weight and strength decide who gives ground. A beaten defender has to chase. Tired legs slow everything. All the numbers are in `TUNE` at the top.
- **Shooting:** a contest counts height, jump, reach and tired legs. A perfect release only goes in every time for a good shooter in rhythm. A miss tells you why.
- **Plays** (`js/plays.js`): pick and roll, pick and pop, post up, down screen, clear out, five out. Computer teams run the ones that suit their roster.
- **Late game:** teams that are behind foul, hurry and use a timeout. Tied teams hold for the last shot.
- **Zones** move while the pass is in the air, close the lane and leave poor shooters. Man-to-man gave up 1.07 points per possession and the 2-3 zone 1.10, over about 2,300 possessions each.

**In your career**
- **Rivalries** (`js/rival.js`): they grow from real events only (draft night, the rookie race, close games, playoffs, awards, your old team). They show up in the matchup, the game title, reporter questions, your answers, the news and the Rivalries page.
- **Training and mentor** (`js/training.js`): one plan at a time, paid for in energy, at most 9 points a season. A mentor speeds it up, and later you can teach a younger teammate. Coaches and general managers set practice load or pair veterans with young players.
- **Front office** (`js/money.js`, franchise only): ticket price, crowds, wages, upgrades, an owner with a list of goals each season, job security and franchise records. If you are fired you pick one of three teams that still want you.
- **Playbook:** coaches and general managers pick three plays. They change games on the floor and simmed games. A coach can also call the next play from the sideline.
- The screens for all four are in `js/desk.js`. Old saves fill in what is new when they open.

**Also fixed:** a cutscene that ended in the middle of a frame could throw an error. On small phones held sideways the timeout count covered your team's name and the broadcast banner covered messages.

## Earlier: one 3D look everywhere, a calendar, and the save fix

- **One player model for everything** (`js/poly.js`): games, cutscenes, menus, the customizer, benches and draft night all use the same low-poly people, with the same body and moves. Clothes (`js/wardrobe.js`) are built on that body. Cutscene faces blink, talk with the voice, and smile or focus.
- **Every cutscene is 3D** (`js/scenes.js`, `js/dayscenes.js`, `js/drafts.js`). A 2D comic press conference was tried and replaced; it is only in the git history. `js/cine.js` runs captions, choices and Skip, and tells the camera which part of the screen they cover so faces stay clear.
- **Franchise dead end fixed:** a team under 8 players near the salary cap could be left with nobody it could sign. $1M players are now always listed and always available then.
- **Calendar:** see your schedule and sim ahead to a chosen game (`js/calendar.js`).
- **Saves that would not open after simming** were caused by a call-up offer stored without a team. That is fixed, and saves already damaged by it are repaired when they load.

## Before that

**Before the game**
- Every career game now opens with a scene: the bus, the tunnel, the hallway, the locker room, a shootaround, or a face-off at half court with the other team's best player, where you pick your reply. The last two you saw are never picked.
- The booth opens with your average, or where you are projected in the draft if you are not a pro yet. The same facts show under your name at the introductions.

**During the game**
- **One grade** (A+ to F) replaces the chemistry and trust bars. Made shots, assists, rebounds and stops raise it. Misses, turnovers, fouls and technicals lower it. It moves both coach trust and chemistry after the game.
- **Substitutions** only happen at a stopped ball. If play does not stop for a while, your coach calls a timeout. You see yourself slap hands, hear from the coach, sit down, and later check back in.
- **"Ref, you suck"** comes from the crowd when the home side is called for a foul.

**Half-time and after**
- A whistle, a "Halftime" call and the walk off the floor, then the locker room, then the show. The coach's words depend on the score and on the team's and your own numbers, and avoid what was said recently.
- A cheer squad performs at a little under half of the half-time shows, never twice in a row.
- Reporters have names. National broadcasts always have Kendall Brooks. Other games rotate eight people, women and men.

**Picture and pages that would not open**
- The game used to lower its picture quality after a slow moment and never raise it again. It now climbs back by itself, and frees memory between scenes. If a phone takes the picture away, it comes back or offers a button.
- Pages that failed to open now retry once on their own. Saves reconnect after a phone drops the connection, and fall back to the online copy if the one on the device is damaged. Settings has a "Last problems" list to copy if it ever happens again.

## Two rounds before

**A scene for everything you click**
- Film, extra reps, team dinner, recovery, kids' clinic, smoothie truck, private workout and team interview each play a short scene with spoken lines, then show what you gained. Every scene can be skipped.
- Pros now get one of these before every game. Before, only college-style careers had them.
- The weight room already had its own animated drill, so it was left as it is.

**Fan support from big plays**
- Ankle breakers, a dribble move into a made three, posters, lobs and big dunks win new fans. The count shows on screen beside chemistry and trust.
- If the play is by the home team, that team also gets a small lift for about 8 seconds. The player gets a little energy back either way.
- Two big plays close together are worth more. The gain tapers off so it cannot be farmed.
- The new fans are kept after the game and appear in the recap.

**Draft night**
- A stage, a host at the podium, a big screen and all 16 picks, each walking up in a team cap.
- You sit with your family until your name is called, then walk up and speak.
- You can go pick by pick, speed it up, skip to your moment, watch the rest, or watch it again later from the off-season page. General managers can watch the picks made before theirs.
- If you go undrafted, the show handles that too.

**Smoothness and dead buttons**
- Heavy work (new kits, substitutes, portraits) is now spread over several frames. The longest single stall in a test game went from 184 to 41 milliseconds.
- A loading screen shows straight away when you press Play, and a second press cannot break it. That was the likely cause of Continue seeming dead.
- If something does go wrong in a game, you are brought back to the menu instead of a frozen screen.
- Recordings are now stored under a number. Before, Cloudflare could keep serving an old recording for up to a day after an update, which could silence new lines.

**Also in this round (your two messages before that)**
- Clearer hallway dialogue, answers you pick in the on-court interview, teammate chemistry and coach trust, limited minutes for rookies, mixed draft classes that favor college.
- Out of bounds, six fouls and you are out, two technicals and you are ejected, with effects on fans and endorsements.

## Saves

- Every career and franchise is its own save. Starting a new one never replaces an old one. Open the list from **Saves** on the home screen, the Career and Franchise pages, the hub or Settings.
- **Save code:** one code of 12 letters and numbers covers all of a player's saves, up to 40. Typing it on another device brings them all there. After that they back up by themselves a few seconds after each change.
- If two devices play the same save apart, both versions are kept.
- The code works like a password with no reset. Anyone who has it can play and delete those saves, and a lost code cannot be recovered, because only a scrambled form of it is stored.
- Practice records and the knockout cup are not part of a save, so they stay on the device.
- **How it works:** the open save is in the browser's local storage as before. The others are in IndexedDB (`js/saves.js`). Online copies are in the Cloudflare database `blacktop-saves`, handled by `tools/cloudflare/saves.js`, which also holds the table definitions.
- **Limits:** 1 MB per save (a full career is about 70 KB) and 400 new codes a day for the whole site.

## How the code is laid out

Plain JavaScript modules and Three.js. There is no build step: open `index.html` through any web server.

| Area | Files in `js/` |
|---|---|
| The game on the floor | `match.js`, `motion.js`, `plays.js`, `defense.js`, `dunks.js`, `baller.js`, `poly.js`, `mocap.js`, `bond.js` |
| How people move | `anim.js` (the whole body, every frame), `acts.js` (what each moment looks like), `drive.js` (connects the game to the body), `data/moves.*` (captured motion); `lab.html` shows it |
| How people look | `people.js` (who somebody is, and building them), `body.js` (builds, faces, hair, shoes, gear), `tailor.js` (fits the wardrobe), `data/master*`, `data/mp_*` |
| On-screen display and menus | `hud.js`, `main.js`, `screens.js`, `profile.js`, `desk.js`, `ui.js`, `cards.js`, `creator.js` |
| League and career rules | `league.js`, `path.js`, `life.js`, `legacy.js`, `rival.js`, `training.js`, `money.js`, `balance.js` (all tuning numbers for careers) |
| The wider basketball world | `globe.js`, `press.js`, `newsroom.js`, `social.js`, `media.js`, `reporters.js` |
| Scenes | `story.js` (which scene, what is said), `dayscenes.js` (activities and draft stage), `drafts.js` (draft night flow), `scenes.js`, `sets.js`, `shows.js`, `cine.js` (player) |
| Commentary and voices | `caster.js` (what to say), `voice.js` and `speak.js` (playback), `lines.js` and `says.js` (made by the tools, do not edit by hand) |

To add an activity: add a scene class in `dayscenes.js`, add its lines to `DAY` in `story.js`, then call `story.activity('name', 'result text', whatNext)`.

## Recordings

How the commentary, music and crowd are meant to work is in `SOUND.md`.

- 4,334 commentary clips from six commentators, plus voices for your player, teammates, coach, reporters and others.
- The audio is not in git (about 70 MB). It sits in Cloudflare storage. `tools/fetch-audio.sh` downloads it into `audio/`.
- **ElevenLabs credits:** about 45,600 of the 60,000 you approved are used. About 14,400 are left. The latest rounds used none.

To add lines:

1. Write them in the matching text file in `tools/voice/` (`fans.txt`, `draft.txt`, `talk.txt`, `context.txt`).
2. `talk.py prompt <group>` prints only the lines that are not recorded yet. Generate those in ElevenLabs.
3. Set `WORK` to a folder for the downloads, then run `cut.py` to split them. `pack.py` (commentary) or `talk.py pack` (everyone else) adds them to the game.
4. Raise the number in `mp3?` in `js/voice.js` and `js/speak.js`, then upload (below).

## Putting it live

Set `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `KV_ID` (the audio storage) and `D1_ID` (the `blacktop-saves` database). Keep the token out of the code.

1. If recordings changed: `tools/cloudflare/audio.sh <number> vm vd ...` with the new number and the changed files.
2. `tools/cloudflare/deploy.sh`. To look first, run it as `CMD="versions upload" tools/cloudflare/deploy.sh`: it gives a preview address and leaves the live game alone.
3. Wait a minute before testing. For the first half minute some visitors can get a mix of old and new files; a refresh fixes it.

The Worker also has two small AI features with daily limits: saying unusual surnames (`/say`) and one written line about the game (`/desk`).

## Tests

Run from `hoops/` with Node and Playwright, for example `node test/loved.js draft`.

| Test | Covers |
|---|---|
| `flow.js pro\|college\|coach phone\|desk <seconds> [sim]` | A robot that clicks through careers and fails on any dead button, error or freeze |
| `loved.js fans\|day\|draft` | Fan support, activity scenes, draft night |
| `night.js floor\|scenes\|picture` | The grade, substitutions, half-time, chant, scenes before games, reporters, opening commentary, picture quality |
| `monkey.js pro\|college\|coach\|gm <seconds> <seed>` | Random taps on every page, fails if any page reports a problem |
| `saves.js` | Many saves, the save code across two devices, conflicts, deleting |
| `bond.js`, `rules.js`, `coach.js` | Chemistry and trust, fouls and ejections, coaching |
| `booth.js`, `context.js` (`national\|east\|west`) | Who says what, and that it is true |
| `world.js`, `path.js`, `stats.js` | Calendar, draft route, statistics |
| `cutscenes.js scene\|leak` | Cutscenes: follow the save, use the game's players, mouths move, faces stay clear, memory is given back, speed |
| `calendar.js page\|pro\|coach\|gm\|college [secs]` | The calendar, and simming seasons while reopening the save at every step |
| `move.js`, `late.js` | Speed, contact, tired legs; the end of close games, every play |
| `balance.js def\|foe\|look\|tired\|plays [games] [seed]` | Points per possession for defenses, player types and plays |
| `depth.js [pro\|gm\|coach\|old]` | Rivalries, training caps, money, playbooks, being fired, old saves |
| `press.js people\|talk\|contest` | Reporters and exclusives, team interviews and camp, dinners, the contest buttons |
| `ui.js`, `pages.js`, `music.js` | Menus, pages, soundtrack |
| `dunks.js`, `finish.js` | Every dunk, and live finishes |
| `menus.js player\|path\|coach\|gm` | The one-screen career pages on four phone sizes, all year round |
| `touch.js` | The hand really touches the ball in dribbles and dunks, and dunks go over the rim |
| `contact.js`, `feet.js` | No hand inside the ball; planted feet do not slide |

The last full pass of every test was a few versions ago. After the latest menu changes these were run again and passed: `ui`, `pages`, `menus`, `depth`, `monkey`, `stats`, `loved`, `saves`, `calendar`, `flow`, `bond`. After the latest dunk change: `move`, `touch`, `contact`, `dunks`, `finish`, `rules`, `late`. The sound tests `booth`, `music`, `context`, `night` and `press people` have passed since too. Not run again since those changes: `world`, `path`, `coach`, `cutscenes`, `feet`, `balance`. Run `ui.js` on its own: it takes nearly three minutes.

## What to know

- **Nobody has listened to the new recordings.** Their length and position were checked by software, and one voice was checked word by word. Please listen to half-time, the chant and a face-off.
- **Speed was measured on a test machine without a graphics card,** not on a real phone. If it still stutters for you, note the device and the moment.
- **The feel of the new movement was tuned with numbers, not by a person playing.** If it feels heavy or slow, say so: it is a few numbers in `js/motion.js`.
- **Hands and the ball are very close, not perfect.** The gap in a dribble is 0 to 3 mm. In two test games, fingers went more than 1 cm into the ball in 0.4% and 1.8% of the frames where a hand was near it, 2.3 cm at worst.
- **The new menus have not been tried on a real phone,** and the league page's playoff view has not been looked at on screen yet.
- `loved.js` and `balance.js def` play real games with luck in them. Run them on their own; now and then one lands just over its limit.
- A coach never sees the activity scenes, because those are a player's day.

## Next up

Move the remaining career pages into the one-screen layout: calendar, team page and playbook first, then training, saves, outfits, jump shot and the Life pages.

## Waiting on you

1. **Outfits.** The list of clothes and suits you mentioned never came through. Send it and they can go in the wardrobe.
2. **Live AI commentator** that reacts to league events. It is possible, but it would use credits every day, so it needs your yes and a daily limit.
3. **Password on the live site.** Right now anyone with the link can play. Do you want one?
