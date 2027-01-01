# Blacktop Dynasty: complete handoff

Everything that was designed, built and changed in this project, written so somebody can carry the game on, move it, or rebuild it somewhere else. January 1, 2027.

- **Play it now:** https://blacktop-dynasty.potcake.workers.dev
- **Code:** the `hoops` folder of `robotril/waterweb2.github.io`, on the branch `claude/modest-archimedes-64ikmp`
- **Sound in full detail:** `hoops/SOUND.md` (the sound and commentary guide)
- **History by round:** `hoops/HANDOFF.md`

## How to use this document

| If you want to | Read |
|---|---|
| Move the game to a new home | Part 1 |
| Know everything that happens on a game day, and how it varies | Parts 2 to 6 |
| Know the rules, moves and numbers of the basketball | Parts 7 to 11 |
| Know everything that is animated and how | Part 12 |
| Know how it looks | Parts 13 to 15 |
| Know the career, life, league and money systems | Parts 16 to 22 |
| Know the sound, saves, code and tests | Parts 23 to 26 |
| See what was asked for and what is still open | Parts 27 and 28 |
| Look up exact lists, lines and numbers | The lists at the end |

## 1. Moving the game

### What has to go with it

| Piece | Where it is | Size | Note |
|---|---|---|---|
| Code | `hoops/` in the repository | 2 MB | 69 JavaScript files, two pages, two style sheets. There is no build step |
| Player bodies and captured motion | `hoops/data/` | 2.1 MB | In the repository |
| Recordings, music and crowd | `hoops/audio/` | 72 MB, 53 files | **Not in the repository.** Run `tools/fetch-audio.sh` to download them from the live site. Do this before the live site is ever taken down |
| Players' online saves | Cloudflare database `blacktop-saves` | Small | Only the save-code copies. Table definitions are in `tools/cloudflare/saves.js` |
| Surname recordings and daily counters | Cloudflare storage | Small | Made again by themselves if left behind |
| 3D library | Three.js 0.187, loaded from cdn.jsdelivr.net | | Set in one line of `index.html`. Keep this version or test everything again |
| Typefaces | Sofia Sans, Condensed and Extra Condensed, from Google Fonts | | Set in one line of `index.html` |

### If it stays a web game

1. Copy the code from the branch above, then run `tools/fetch-audio.sh` in `hoops/`.
2. Any web server can run it. That gives you the full game, without the save code and the two small extras in step 3.
3. For those, set up the Cloudflare Worker in `tools/cloudflare/`: it needs a storage space for audio, a database for saves and the AI binding. `tools/cloudflare/deploy.sh` puts it live.
4. Put the ElevenLabs key in the Worker's secret store as `ELEVENLABS_API_KEY`. It is only used to speak unusual surnames. Never put a key in the code.
5. Run the tests in part 26.

### Saves do not move by themselves

A save belongs to the web address it was made on. If the address changes, players open an empty game. Three ways round it:

- **Keep the same Cloudflare database.** Players type their 12-character save code on the new address and everything comes back. This is the best way.
- **Copy the database** to the new one, then the same codes work.
- **Backup text.** Settings has a long copy-and-paste backup of one save that works without the internet.

Tell players to get a save code before you switch.

### If it is being rebuilt in another engine

| Carries over as it is | Has to be rebuilt |
|---|---|
| Every rule and number in this document and in `balance.js`, `motion.js`, `data.js` | Drawing, lighting and the camera |
| Teams, schools, clubs, leagues, skills, plays, defenses, dunk data | Menus and the on-screen display |
| League, career, rivalry, training and money rules. `league.js` and the files around it do no drawing | The code that bends a body to the ball and the floor, though part 12 describes it step by step |
| All the dialogue, questions, answers and the 72 MB of recordings | Saves, in the new engine's own format |
| The sculpted bodies and captured motion. They are in the game's own compact format, so export them from `data/` or go back to the source files | The cloth shapes for the wardrobe, which are made in code |
| The list of events in part 25, which is the cleanest way to connect commentary, career and stats to a new game floor | |

**Order to rebuild in:** the ball and the hand, then running and stopping, then shooting, then defense and contact, then one full game with rules, then the career around it, then scenes, then commentary. That is the order that worked here. The ball in the hand comes first because every other movement is judged against it.

### Rules to keep

- Everything is invented: teams, players, brands, shows and reporters. No real logos, leagues or player likenesses.
- No text in the game assumes anybody's gender.
- Recorded lines never contain a name or a number, unless it is one of the recorded surnames. Specific facts go on screen as a caption instead. That is what lets one recording be true in every career.
- No dead buttons and no features that only look real. There is no online multiplayer, and the game does not pretend there is.
- Ordinary play never costs money to run.
- Cheer squads are fully covered, and always were.

## 2. What the game is

A 3D basketball career that runs in a web browser, on a phone held sideways or a computer.

| Mode | What you do |
|---|---|
| **Player career** | Make a player, then college, overseas, development league or an independent team, then the draft, the pros, retirement and the next generation of the family |
| **Coach career** | Run a team from the bench. A coach only coaches and watches, and never plays as a player |
| **Franchise** | General manager: roster, trades, money, staff. You can also play the games |
| **Quick game** | Five on five with any two teams |
| **One on one** | Two people on one screen, or against the computer, to 7, 11, 15 or 21 |
| **Nations Showdown** | Ten countries, three wins for gold |
| **All-Star contests** | Three-point contest and dunk contest |
| **Streetball** | One on one up to five on five |
| **Knockout cup** | Eight teams, one loss and you are out |
| **Practice** | Shooting, free throws, dribbling, dunking and a scrimmage. Careers also have a defense lab |
| **The neighborhood** | Rally Point, a small walkable area with a gym, shoe shop, arena, agent, home, barber, front office, smoothie truck, a street court and ten coins to find |

In a player career you control your own player only. You play for your team, you are subbed in and out, and you can tell teammates to shoot.

### Controls

| Action | Keyboard | Touch and gamepad |
|---|---|---|
| Move | W A S D | Left stick |
| Shoot, and block or rebound without the ball | Hold J or Space, let go in the green | Shoot button, gamepad A |
| Showier dunk | Keep holding on the drive | Same |
| Reverse or creative dunk | Shoot, then pull away from the rim | Same |
| Pass, or steal on defense | K or E | Pass button, gamepad B |
| Alley-oop | Pass to a teammate near the rim | Same |
| Tell a teammate to shoot | J or Space while they have the ball. They listen 75% of the time | Shoot button |
| Dribble moves | Arrow keys | Swipe, or right stick |
| Push, taunt | H, T | Buttons. Gamepad left bumper and pad up |
| Switch defender, team defense, timeout, camera | L, G, B, C | Buttons |

For two people on one keyboard, player one uses W A S D with F, G and R, and player two uses the arrows with K, L and O. Two gamepads also work.

Telling a teammate to shoot needs a playmaker, either by position or with Playmaking of 70 or more.

### Settings

Difficulty (Rookie, Pro, Legend), halves or quarters, period length from 45 seconds to 12 minutes, shot clock 14 or 24, whether you stay on one player, camera, defensive help, your defensive marker, broadcast mode, full screen, release meter, screen shake, sound, music, track, music volume, graphics, story scenes on or off, home or away jersey, and commentary: voices or captions, volume, how much they talk, and who calls your games.

## 3. A game day from start to finish

| # | Step | Always? |
|---|---|---|
| 1 | The hub and calendar. Do one thing with your day | Your choice |
| 2 | Pre-game press conference | Big games, and some others |
| 3 | A scene before the game | Yes, if scenes are on. Six kinds |
| 4 | Player introductions in the dark arena | Yes, if scenes are on. Can be skipped |
| 5 | Warm-up rituals while the camera sweeps the floor, then the tip with a referee | Yes |
| 6 | First half: play, fouls, timeouts, substitutions, replays | Yes |
| 7 | Whistle, both teams walk off | Yes |
| 8 | Half-time speech in the locker room | Yes, if scenes are on |
| 9 | Half-time show | Yes. Cheer squads about every other night |
| 10 | Second half, close-game behavior, overtime if tied | Yes |
| 11 | Final buzzer, the winners celebrate | Yes |
| 12 | On-court interview or locker room party | Depends on the night |
| 13 | Post-game press conference | Big nights always, other nights sometimes |
| 14 | Recap: grade, stats, fans, trust, role and highlights | Yes |
| 15 | The rest of the league plays, then news, posts and decisions | Yes |

Every scene has a Skip button in the corner, and a tap moves to the next line. With scenes off, the game goes straight to the result, and nothing is lost.

## 4. Before the game

### Which scene you get

There is a scene before every game. The two you saw most recently sit out, so you never get the same one twice in a row or even within three games. The first ever is always the tunnel. After that, each has a weight, which is simply how likely it is:

| Scene | Ordinary game | Big game | Only when |
|---|---|---|---|
| Tunnel walk | 3 | 5 | Any game |
| Team bus | 5 | 5 | Away games |
| Arena concourse | 2 | 2 | Home games |
| Face-off with the other team's star | 3 | 5 | Player careers |
| Locker room talk | 2, or 1 for a coach | Same | Any game |
| Shootaround | 2 | 2 | Player careers |

Lines are also kept fresh: about 60% of each list must go by before a line can return.

### Tunnel walk

**What you see:** you in your walk-in outfit, teammates alongside, fans and light at the far end. The crowd roars in the distance, and the lights hit as you reach the floor.

A teammate opens. What they say depends on where things stand:

| Situation | Line |
|---|---|
| Your first game | First one is always the hardest. After that, it is just hoops. |
| Poor chemistry | Look, we are still figuring each other out. But if you are open, I will find you. |
| Great chemistry, half the time | You and me, same as always. Let's eat. |
| Otherwise, one of five | Hey, you hear that crowd? Oh, this is going to be fun.<br>I could not even sleep last night. You good?<br>Okay, okay. Look at this place. It is packed.<br>They have been talking all week. Let's go quiet them down.<br>Just play your game tonight. I got your back. |

| You choose | You say | They say | Effect |
|---|---|---|---|
| Crack a joke | I have been ready since breakfast. | Ha! All right, that is what I am talking about. | morale +3 |
| Get on the same page | Stay close to me early. We will find our rhythm. | Yeah. Okay. I needed that. | teammates +3 |
| Calm them down | Just breathe. We have done this a thousand times. | Yeah. Okay. I needed that. | teammates +1.5, morale +1.5 |
| Fire them up | Come on. Let's go take it. | Ha! All right, that is what I am talking about. | confidence +4 |

### Team bus

**What you see:** a moving bus at night, rain on the windows, city lights going by, teammates in their seats.

| You choose | Effect |
|---|---|
| Talk strategy | Teammates +2, and the team plays better together tonight |
| Listen to music | Morale +2, and you arrive more rested |
| Review game tape | A shooting window 3% bigger tonight |

### Arena concourse

**What you see:** doors open, people streaming past the team shop and snack stands. You walk up to fans and sign something or wave. You gain 15 fans.

### Face-off

**What you see:** the other team's best player walks over to you at half court, with a teammate of theirs nearby. They open with one of five lines, and you choose how to answer:

- "I have been waiting for this one all week."
- "So you are the one they keep talking about? Huh."
- "Hope you brought your own ball. You are not getting this one."
- "Big fan. Really. Too bad about tonight."
- "Good to see you, for real. After the tip, we are not friends."

| You choose | You say | They say | Effect |
|---|---|---|---|
| Show respect | Respect. Good luck out there tonight. | Yeah. You too. | media +2, respect +1 |
| Talk back | Talk to me after the fourth. | Ha! I like you. I am still going to beat you. | confidence +4, popularity +1, rivalry heat +6 |
| Keep it short | I do not talk. I just play. | Okay. Okay. We will see. | respect +2 |
| Warn them | Keep that same energy when the ball goes up. | Okay. Okay. We will see. | popularity +2, confidence +2, rivalry heat +4 |

Choosing respect ends in a handshake. Talking back or warning them raises the heat between you.

### Shootaround

**What you see:** you and a teammate getting shots up in an empty arena an hour before the game, with the ball really passed and really going in. You get a small shooting boost tonight.

### Locker room, before the game

The coach talks to the seated team at the board, with a different speech at home and away. The team plays better together tonight. In a coach career it is you who speaks.

### Introductions

1. The arena lights drop to 13%.
2. Each of the home five runs out under one spotlight, about a second and a half each, with flames on both sides, moving colored lights, and phone lights across the crowd.
3. A name card shows position. Yours also shows your average, or your draft projection before you turn pro.
4. "Tonight's opponent", then both teams meet at half court and slap hands.
5. The lights come back up, and the tip follows.

### Warm-up rituals

While the camera sweeps the floor every player does their own routine, and keeps the same one for their whole career: walk out slow, air squats, loose and bouncing, pound the ball, or talk to the team. You pick yours in the creator.

## 5. During the game: everything around the play

### Timeouts

- Two a half for each team. In a player career you can call one yourself, but the coach's trust drops if it was not your place. It is always fine when you are 1 to 3 points behind with time running out, or once you have two All-Star picks or one All-League pick.
- Both teams jog over and circle their coach at the bench. The coach kneels in with a clipboard or points, players lean in with hands on knees, and one stands with hands on hips.
- What the coach says depends on whether you are ahead, behind or level.
- A run of 8 straight points makes the other coach call one, once a game.

### Substitutions

- They only happen when play is stopped. If there is no whistle in time, the coach spends a timeout on it.
- **You see yourself leave:** the whistle, your replacement waiting at the table, a hand slap, a word from the coach or a teammate, then your seat. The game plays on without you.
- **You see yourself come back:** the coach says "You are back in. Go change this game", the whistle goes, another hand slap, and you run on. The screen tells you how long you sat and the score.
- The words match your night: turnovers, hot, cold, or simply rest.

### Half-time

1. The whistle goes, and both teams walk off down the tunnel while the commentators sum up.
2. **Locker room.** The coach at the board, the team on chairs. The speech has up to three parts: one about the score, one the box score can prove (too many turnovers, losing the rebounds, cold shooting, too many fouls, or your own good or quiet night), and about half the time, "Together, on three."
3. In a coach career you pick the message, and it changes how the team plays: turn up the pressure, attack the rim, or move the ball.
4. **The show:** Fast Break Dancers, Boom Block Drumline, mascot trampoline dunks, a laser light show, or a cheer squad. Cheer squads come about every other night and never twice in a row.

Every team's cheer squad has its own uniform cut, colors, hair and two-color poms. They move on eight counts through real arm shapes (high V, low V, T, punch, clasp) in three formations, one of them a pyramid.

| Score | What the coach may say |
|---|---|
| Ahead | We have them where we want them. Same energy, second half.<br>They will make a run. When it comes, nobody hangs their head.<br>Good half. Now forget it. It is zero to zero in here.<br>They are tired. I can see it. Keep running. |
| Behind | We need to lock down the perimeter. No easy looks.<br>Play for each other in the second half. That is how we get back.<br>Look at me. We have been here before. One possession at a time.<br>I am not mad about the score. I am mad about the effort.<br>Nobody quits in this room. Go get it back. |
| Level | This is a one-possession game. Win the little things.<br>Whoever wants it more takes it. That is us.<br>One more half. Give me everything you have.<br>The next five minutes win this game. Come out swinging. |
| When the numbers show it | Take care of the ball. Every one we throw away is two for them.<br>We are getting beat on the glass. Put a body on somebody.<br>The shots are good. Keep taking them. They will fall.<br>Stop reaching. Move your feet, and keep them off the line. |
| About you | You have it going tonight. Keep asking for the ball.<br>I need more from you. Be aggressive. Do not wait for it. |

### Big plays and the building

- An ankle breaker, a move into a made three, a poster, a lob or a big dunk wins people over. The building lifts the home team for about eight seconds, and in a career you gain real fans. Two inside a minute are worth more.
- The crowd chants "Defense" in close games, and "Ref, you suck" when a foul is called on the home team, never more often than every 14 to 26 seconds.
- After the game there are highlights, and big plays get an instant replay.

### The end of a close game

The team behind fouls on purpose, hurries its shots and uses its timeouts. A team that is level holds for the last shot. Nobody throws the ball away at the buzzer without trying. You can sim to the end from the pause menu at any time.

## 6. After the game

### First, which ending

| What happened | What you get |
|---|---|
| A big win | In a player career, a locker room party 40% of the time and an on-court interview the rest. A coach always gets the party |
| Any other win, with a strong game from you | An on-court interview, 94% of the time |
| Any other win, on a quieter night | An interview about two thirds of the time |
| A loss | An interview only if you played well, about 70% of the time |
| You were ejected, or fouled out in a loss | Straight to the recap |

**The party:** music up, teammates jumping, arms in the air, confetti. "That is how you finish a game!", "Nobody sits down tonight!", "Put that one on the wall!"

### On-court interview

**What you see:** the real arena, still full, confetti and the cheer squad if you won, teammates celebrating behind you, and a reporter holding a microphone.

- **Two questions,** and you choose the answer to both from four options each time. Answers you have not been offered lately come first.
- **Who asks:** nationally televised games always have Kendall Brooks. Local games have your own team's reporter about half the time and somebody else the rest, never the same person twice in a row.
- The reporter greets you according to how well you know each other.
- The first question fits the night: your first game, a close finish, a passing night, a star night, a hard-working night, a blowout or a loss.

#### First question

| When | Question |
|---|---|
| Your first game | First game in front of this crowd. How did that feel? |
| A close win | That came right down to the end. What was going through your mind? |
| A win, five or more assists | You found everybody tonight. What makes this group click? |
| A star night in a win | What a night for you. When did you know you had it going? |
| A hard-working win | You were all over the floor tonight. Where does that energy come from? |
| A win | What was the difference tonight? |
| A win that was not close | Walk us through that second half. |
| A good game in a win | You looked locked in from the start. What did you see? |
| A loss | Tough way to end it. What got away from you out there? |
| A loss | You gave them everything tonight. How hard is this one to take? |

#### Second question

- Anything for the fans watching at home?
- What comes next for this group?
- What do you want to say to everybody who had doubts about you?
- Last one, and I will let you go. What is your message to this city?

#### Answers to the first question, after a win

| Choice | What you say | Effect |
|---|---|---|
| Thank the crowd | We had to dig deep. The crowd brought the energy when we needed it most. | fan feeling +3 |
| Praise the team | We trusted each other. That is the whole story. | teammates +3 |
| Credit the game plan | We stuck to the game plan and the shots fell. | coach +3 |
| Talk tough | They made it hard. We made it harder. | popularity +2, brand +1 |
| Share the credit | I just kept shooting, and they kept finding me. | teammates +2, media +1 |
| Talk defense | We got stops when it counted. That is the game. | coach +2, respect +1 |
| Enjoy it | Honestly? I was just having fun out there. | morale +3, popularity +1 |
| Brag a little | They gave me space, so I took it. | popularity +2, brand +2, media −1 |
| Show how much it took | My legs are gone. I left it all out there. | fan feeling +2, respect +1 |
| Sound certain | I never thought we were losing that one. | confidence +4 |

#### After a loss

| Choice | What you say | Effect |
|---|---|---|
| Put the team first | My numbers do not matter. We lost. | teammates +2, media +2 |
| Be proud of the fight | We fought all the way. It just was not enough. | fan feeling +2, morale +2 |
| Wish it had gone the other way | I would trade every point for the win. | teammates +2, fan feeling +1 |
| Take the blame | That one is on me. I have to be better. | teammates +3, media +1, morale −1 |
| Credit the other team | They were better tonight. We'll learn from it. | media +2, respect +1 |
| Promise a rematch | We'll see them again, and it'll look different. | confidence +3, popularity +1 |

#### Answers to the second question, after a win

| Choice | What you say | Effect |
|---|---|---|
| Tell them to stay tuned | Stay with us. We are just getting started. | fan feeling +2, popularity +1 |
| Back to work | Sleep, film, and do it again. | respect +2, coach +1 |
| Wave to home | Tell my mom I said hi. | family +5, popularity +1 |
| Thank everyone who stayed | To everybody who stayed to the end, we love you. | fan feeling +3 |
| Shout out the bench | Shout out to the bench. They won us some minutes tonight. | teammates +3 |
| Answer the doubters | Keep doubting us. Please. It helps. | popularity +2, brand +2, media −1 |
| Look ahead | The next one. That is all I am thinking about. | coach +2, respect +1 |
| Dedicate it to the coach | Coach believed in me when it was quiet. This one is for Coach. | coach +4 |
| Speak to the kids | To the kids watching, keep working. I was you. | fan feeling +2, brand +2 |

#### After a loss

| Choice | What you say | Effect |
|---|---|---|
| Ask them to keep believing | Do not give up on us. We will be back. | fan feeling +3 |
| Look ahead | The next one. That is all I am thinking about. | coach +2, respect +1 |
| Speak to the kids | To the kids watching, keep working. I was you. | fan feeling +2, brand +2 |
| Back to work | Sleep, film, and do it again. | respect +2, coach +1 |

### Press conference

**What you see:** you at a table with microphones and the team wall behind you, rows of reporters in front with their hands up. The one who is asking is lit and named, with a word for how they feel about you. Your face follows your answer: smiling, locked in, or tired.

**How it goes:** a question, five ways to answer it, sometimes a follow-up about what you just said, then the next hand goes up.

There are four kinds: before the game, after a win, after a loss, and after a championship. Questions that exist because something really happened always come before general ones: a rival, low chemistry, more minutes, a hot or quiet last game, a losing or winning streak, an injury, your first game, your old team, a loss last time you met, the playoffs, a career high, a cold shooting night, or being ejected.

What you say is remembered. Promise a win, and they bring it up. Every question and answer is in the lists at the end.

### Recap

Your grade and why, box score, shot chart, highlights, badges (Splash, Lockdown, Glass cleaner, Dimer, Rim wrecker, Ankle taker, Closer), fans, pay, skill points, and what changed in the coach's trust, your role, your minutes and your rivalries.

## 7. How the basketball plays

### The court and the clock

Full court, 27.2 by 15 meters, rim at 3.05, three-point line at 6.7. A referee tosses the opening tip. Shot clock of 24 seconds, or 14. Eight seconds to cross half court. No going back over. Out of bounds is called, drawn on the floor and followed by a throw-in to you whenever you can get it.

### Fouls

| Foul | What happens |
|---|---|
| Ordinary, reaching, pushing | Ball out of bounds, or two free throws once the team is over the limit |
| Shooting | Two or three free throws, or one if the shot went in |
| Offensive | The other team gets the ball |
| Flagrant | Two free throws and the ball. Two flagrants and you are out |
| Technical (talking, shoving after the whistle) | One free throw for the other team's best shooter. Two and you are out |
| Six personal fouls | You are out of the game |

Free throws have players lined up on the lane and the home crowd making noise. The coach protects players in foul trouble.

### Shoving and talking

- You can shove. Officials miss some of it and see more each time. More than a couple in 40 seconds ends in a technical.
- Taunts must be earned: a good play in the last 7 seconds, a hot hand, or ten points with a lead. An earned one lifts your team for 12 seconds. An unearned one fires up the other side and is more likely to cost a technical.
- If you back it up within 16 seconds, your grade goes up.

### Movement

Every player has weight. Nothing starts or stops instantly.

- Bigger players speed up more slowly, and quick players accelerate harder.
- Turning back at speed plants a foot for a sixth of a second and costs up to half the speed.
- Below 60% energy, tired legs start to show: up to 15% off top speed, 8% off the shot, 10% off the shooting window, 12% off contesting a shot.
- Two bodies cannot stand in the same place. Strength, height and speed decide who gives ground. A set screen hardly moves.
- A beaten defender is really behind, for a third to two thirds of a second, and has to chase.

### Shooting

- Hold, then let go in the green. The window grows with the skill, a good pass, a hot hand, chemistry and close-and-late clutch skill. It shrinks with tired legs.
- A green release only goes in every time for a good shooter who is open and in rhythm. Everybody else gets a much better chance, not a promise.
- A contest counts distance, arm length, whether the defender is in the air, whether they are in front, and their legs. The screen says Great, Good or Late contest, and why a shot missed.
- **Your jump shot is yours:** base, release, speed, finish and legs, each with a trade-off. A fadeaway is hard to block and harder to make.

### Dribble moves

Fourteen moves. Each costs energy and has its own chance to beat a defender. That chance grows with handles, with the defender leaning the wrong way, and with a chain of different moves. It falls when you repeat yourself: "They are sitting on your crossover. Mix it up." A clean beat now and then puts the defender on the floor. Six dribble packages favor different moves and make them cheaper.

| Move | Seconds | Energy | How it beats people (base) |
|---|---|---|---|
| Crossover | 0.34 | 6 | 50% |
| In-and-out | 0.34 | 6 | 45% |
| Hesitation | 0.42 | 7 | 45% |
| Step-back | 0.4 | 9 | 50% |
| Shammgod | 0.5 | 12 | 75% |
| Half spin | 0.46 | 10 | 60% |
| Behind the back | 0.4 | 8 | 55% |
| Spin move | 0.5 | 11 | 60% |
| Between the legs | 0.36 | 4 | 35% |
| Double cross | 0.5 | 10 | 80% |
| Snatch-back | 0.4 | 10 | 80% |
| Wraparound | 0.44 | 11 | 80% |
| Yo-yo hesi | 0.55 | 10 | 70% |
| Killer crossover | 0.42 | 13 | 95% |

| Package | What it is | Best moves | Needs |
|---|---|---|---|
| Fundamentals | Crossover, hesitation, step-back. Nothing wasted. | Crossover, Hesitation, Step-back | Nothing |
| First Step | One move, then gone. | Hesitation, In-and-out, Crossover, Yo-yo hesi | Speed 68, Dribbling 60 |
| Pull-Up | Everything ends in space for a jumper. | Step-back, Snatch-back, Between the legs, Hesitation | Dribbling 62, Mid-range 64 |
| Street | Low, fast and one more than you expected. | Crossover, Double cross, Killer crossover, Between the legs, Shammgod | Dribbling 74 |
| Smooth Operator | Behind the back and around, never in a hurry. | Behind the back, Wraparound, Spin move, Half spin, In-and-out | Dribbling 70 |
| Bully Ball | Shoulder first, spin off the contact. | Spin move, Half spin, Hesitation, Behind the back | Strength 70, Dribbling 55 |

### Dunks

Thirty-three dunks. **Nothing is random.** The game looks at the moment (traffic, open floor, speed, angle, which side you came from, how tired you are, whether it is close and late), works out every dunk your body can physically do, and picks the best fit. Crowded means force. Open floor means a show. A dunk you just did is less likely to come up again.

- Whether you can dunk at all depends on jump, height, arm length, skill and energy.
- Strong defenders in the way turn into contact finishes, posters or misses.
- Every dunk needs real legs, hands and run-up, shown in the lists at the end.
- Ball in two hands or one, which leg kicks, and how long you hang on the rim all follow the dunk and your package.
- You choose a signature dunk, a package and a rim hang: the package's own, let go early, hold on, or swing.

| Dunk package | What it is | Needs | Unlock |
|---|---|---|---|
| Fundamentals | Clean one and two-hand finishes. Open to everybody. | Nothing | Open once you meet the needs |
| Power Finisher | Two hands, straight through people. | Strength 66, Jump 58 | Open once you meet the needs |
| High Flyer | Takes off early and hangs up there. | Jump 78 | Open once you meet the needs |
| Creative Finisher | Never the same dunk twice. | Body control 72, Jump 70 | Open once you meet the needs |
| Reverse Specialist | Uses the rim as a shield. | Body control 66, Jump 62 | Open once you meet the needs |
| Alley-Oop Specialist | Throw it anywhere near the rim. | Jump 72 | Finish 5 alley-oops |
| Windmill Specialist | Full circle, every chance. | Jump 80, Driving dunk 76 | Throw down 15 dunks |
| Acrobat | Spins, switches hands and lands on two feet. | Jump 84, Body control 80 | Throw down 30 dunks |
| Rim Rocker | Hangs on it until the whole basket shakes. | Strength 76, Jump 66 | Put 5 defenders on a poster |

### Fans, energy and momentum

Big plays give a little energy back. Three makes in a row is hot, and the shooting window grows by a third.

## 8. Defense and coaching

### Fourteen team defenses

| Defense | Kind | What it does |
|---|---|---|
| Man to man | Man | Everyone guards one opponent, matched by size. The all-purpose choice. |
| Sagging man | Man | Man to man with a step back. Shuts off drives, gives up open jumpers. |
| Switching man | Man | Swap opponents on every screen, so nobody comes off one open. Can leave a small guarding a big. |
| 2-3 zone | Zone | Two up top, three along the baseline. Protects the rim, the corners and the glass. |
| 3-2 zone | Zone | Three across the top to pressure wing shooters. The corners are the soft spot. |
| 1-3-1 zone | Zone | Long arms in the passing lanes. Pushes the ball to the corners and traps it there. |
| 2-1-2 zone | Zone | A body in the middle of the lane. Good against post play and baseline cuts. |
| 1-2-2 zone | Zone | The jug. One on the ball, two on the wings, two at home. |
| Match-up zone | Zone | Starts as a 2-3, then every defender picks up whoever is in their area. Cutters can slip through. |
| Box and one | Combination | One defender follows their best scorer everywhere. Four guard the lane in a square. |
| Diamond and one | Combination | One defender follows their best scorer. Four guard the lane in a diamond. |
| Triangle and two | Combination | Two defenders follow their two best scorers. Three guard the lane. |
| Half-court press | Press | Pick up the ball at half court and trap it by the sideline. Forces turnovers without giving up the whole floor. |
| Full-court press | Press | Pressure from the inbound pass on. Tires everyone out. Beat it once and it is a layup. |

### How coaches choose

Every coach has a philosophy with three parts: what they usually play, what they change to, and what they do when they are behind late. During the game they look at what is hurting them, at most every 38 seconds or so:

| What is happening | What the coach does |
|---|---|
| One scorer is hot | Box and one, or diamond and one |
| Two are hot | Triangle and two |
| Threes keep falling | Man, 3-2, match-up or switching |
| Points in the paint | A zone, or a sagging man |
| Behind and late | A press |

Measured over about 2,300 possessions each: man to man gives up 1.07 points a trip and the 2-3 zone 1.10.

### Individual defenders

Lockdown (stays attached), Aggressive (gambles for steals and bites on fakes), Rim protector (gives up the jumper) and Balanced. They read you: live on threes and they step out, live at the rim and they pack the paint. The screen tells you when it happens.

Your own spot is drawn on the floor in chalk, and letting go of the stick can hold it for you. If you have made an All-Defensive team or won Defensive Player of the Year, you are the anchor and can call the defense yourself.

### Six plays

| Play | What happens |
|---|---|
| Pick and roll | Your big screens for the ball and rolls to the rim. Wants a sharp ball handler and a big who finishes. |
| Pick and pop | Your big screens, then steps out for a jumper. Wants a big who can shoot. |
| Post up | Throw it to a strong player near the rim and let them back their defender down. |
| Down screen | Your best shooter comes off a screen near the lane and catches on the wing, ready to fire. |
| Clear out | Everyone moves away and your best scorer goes one on one. Wants a star. |
| Five out | All five around the arc. Drive the open lane, kick it out when the defense helps. |

Each team carries a playbook of three. The game tells you how each fits your roster: Made for this roster, Good fit, Workable or Poor fit. A team with a playbook runs something on about 72% of trips.

### Coach instructions

Balanced, attack the rim, hunt threes, or move the ball. Coaches can change these, the defense and the plays, call timeouts and make substitutions while they watch.

## 9. The grade, trust and minutes

There is one grade for how you are playing, shown in the game and the recap. It starts at B- and moves with what you do.

| Up | | Down | |
|---|---|---|---|
| Block or steal | +4.5 | Turnover | −5 |
| Assist | +4 | Foul | −2.6 |
| Made shot | +3.4 | Missed shot | −2, more if forced |
| Backing up your talk | +3 | Taunt | −1 |
| Rebound | +1.4 | Flagrant | −11 |
| A three, extra | +1.2 | Technical | −13 |
| Free throw | +0.8 | Ejected | −20 |

It gets harder to climb near the top. Grades run from A+ at 95 to F.

**Two things come out of it.** The coach's trust decides your minutes, from 28% to 94% of the game. Teammate chemistry decides how often they look for you, from "They look past you" to "They look for you first". Your first three games are kept short on purpose. A strong first half brings a bench player back sooner.

## 10. What happens when you lose your head

Being ejected costs fans, trust, reputation and endorsement money, by what it was for: talking, pushing or a flagrant. If the home crowd loved the talking, your popularity goes up instead. Sponsors can hold back pay, and a very bad name loses the deal. Talking and then backing it up pays.

## 11. Your player

### Making one

- **Skills:** 22 in five groups. Every skill starts at 35 with 600 points to spend. Points cost 1 each up to 60, 2 up to 75 and 3 above. No skill can start above 90, and nobody starts better than 75 overall.
- **Body:** 5'9" to 7'3", arms from 2 inches shorter to 9 inches longer than you are tall, and a slim, athletic or strong frame. Size changes what your skills can reach.
- **Eight types, five positions, seven personalities.** The personality gives a small boost and a way of acting: a showman celebrates more, a reserved player hardly does.
- **A nickname** from how you are built, such as Floor general, Pure sniper, Lockdown defender, or one of twenty mixes.

| Group | Skill | What it changes |
|---|---|---|
| Scoring | 3-point shooting | Wider window from deep |
| Scoring | Mid-range | Wider window inside the arc |
| Scoring | Layups | Finishing through traffic |
| Scoring | Dunking | Who you can dunk on, and which dunks |
| Scoring | Free throws | Your window at the line |
| Scoring | Shot IQ | Contested shots hurt you less |
| Creating | Dribbling | Moves that beat people, fewer strips |
| Creating | Passing | Faster passes that do not get picked off |
| Creating | Playmaking | Teammates shoot better off your passes |
| Defense | On-ball defense | Tougher contests, harder to shake |
| Defense | Defense IQ | Better reads, fewer fouls called on you |
| Defense | Stealing | Cleaner swipes and jumped passes |
| Defense | Shot blocking | Sending shots back |
| Defense | Rebounding | Winning the ball off the rim |
| Body | Speed | Up and down the floor |
| Body | Strength | Contact, box-outs and pushes |
| Body | Stamina | Energy comes back faster |
| Mind | Clutch | Close and late, your window grows |
| Mind | Swagger | Taunts land, and officials let more go |
| Mind | Sociability | Teammates, media and followers warm up faster |
| Mind | Leadership | The team plays harder around you |
| Mind | Potential | How high your ceiling is |

| Type | What they are | Good at | Weak spot |
|---|---|---|---|
| Slasher | Gets downhill and finishes before help arrives. | Speed at the rim, layups in traffic | Left open from deep |
| Sharpshooter | Bends a defense from eight metres out. | Wide shooting window, range | Gets bodied inside |
| Playmaker | Sees it a second early and makes the other four better. | Lobs, passing lanes, telling teammates to shoot | Less size on defense |
| Lockdown Defender | Takes the other team's best player out of the game. | Tight contests, steals | Needs others to create |
| Athletic Finisher | Lives above the rim. | Vertical, alley-oops, posters | Jump shot and handle come later |
| Two-Way Player | Plays both ends and never needs hiding. | No obvious weakness | No single elite skill |
| Post Scorer | Seals, bumps and scores from two steps. | Contact dunks, second chances | Slow in space |
| All-Around | A little of everything, every night. | Fits any lineup | Reaches the best dunks and dribbles later |

| Personality | What it means | Effect |
|---|---|---|
| Competitive | Hates losing more than anyone likes winning. | More energy, steadier late |
| Confident | The next one is always going in. | Contests bother the shot less |
| Team-oriented | Finds the open man first. | Better passes, teammates shoot better |
| Aggressive | Turns every play into contact. | Strips and strength, more fouls |
| Reserved | Says little, misses nothing. | Smarter defense, fewer fouls, never taunts first |
| Clutch | Wants the ball with the clock running out. | A bigger window in close finishes |
| Showman | Plays for the last row. | Flashier dunks and dribbles, louder taunts |

### Changing how you look

Face (8), hair (17 styles, 6 colors), skin (6), eyes, beard, tattoos, headband, sleeve, wristbands, leg sleeve, knee pads, goggles and durag. Jersey number, shoes, jump shot, voice (4), celebration, pre-game ritual, and the outfit you walk in with. It all shows in games, in every scene and on your card.

**The wardrobe** is a full rack with 20 colors and 6 patterns, plus 14 one-tap outfits. The rack is in the lists at the end.

### Celebrations

Fist pump, flex, quiet the crowd, ice in the veins, airplane, rock the baby, gone fishing, arm wave, goofy dance, rumba. Pick a signature one. Nobody celebrates while holding the ball.

## 12. Animation

This is the part that took the most work, and the part to protect.

### The rule

**The hand follows the ball, never the other way round.** The ball obeys gravity. The body is then bent so the hands and feet are really where they should be.

### What happens to every body, every frame, in this order

1. **A captured movement** plays for what the player is doing, at the speed their feet are really covering ground.
2. **Physics is added:** leaning into turns, sitting lower to brake, twisting toward the ball.
3. **Momentum carries over.** When one movement turns into another, every joint keeps moving the way it was going and settles. Nothing snaps.
4. **Planted feet stay planted,** heel first, then the ball of the foot. If the body drifts too far from a foot, it takes a quick step and the hips drop.
5. **The ball is placed** where it should be. In a dribble it spends about a third of the cycle on the hand and the rest in free flight.
6. **The hands go onto the ball's surface:** palm, thumb and each finger, measured for that body. If a finger would end up inside the ball, it is pushed out.

On top of that, eyes stay up, heads follow the ball, and everybody breathes and shifts weight when they stand still.

### Everything that is animated on the floor

| Moment | What should move |
|---|---|
| Standing | Breathing, shifting weight, looking around. Nobody is ever frozen |
| Walking, running, sprinting | Three different captured gaits, matched to ground speed |
| Starting, stopping, turning back | A push off, a low brake, a planted foot |
| Sliding and running backward on defense | Their own captured steps, facing the ball |
| Dribbling | Standing, walking and running versions with either hand, and a protected dribble |
| All fourteen moves | The ball takes its real path: across, between the legs, behind the back, around |
| Catching, triple threat, passing | Hands reach for the ball before it arrives, then square up. Chest passes, behind-the-back passes and lobs |
| Jump shot and free throw | Gather, rise, release, follow-through, landing. Your own base, release, legs and finish |
| Layups and the Euro step | A step past the defender, a soft finish |
| Dunks | Gather, take-off, the dunk, the hang, letting go, landing. 33 of them |
| Alley-oops | The thrower, the jump, the catch in the air, the finish |
| Contesting, blocking | Hands up, a jump timed to the shot |
| Stealing | A reach, and a stumble if it misses |
| Rebounding | Boxing out, going up, pulling it down with two hands |
| Screens | Set feet, the defender caught on them, the roll |
| Contact | Bumps, giving ground, stagger, being beaten on a move |
| Ankle breaker | The defender goes down, in slow motion |
| Loose balls | Dives, tip-outs, saving the ball at the line |
| Celebrating and taunting | Ten celebrations |
| Warm-up rituals | Five |

### Fouls are never the same twice

How hard it was decides what you see: speed, the difference in strength, and some luck.

| How hard | What you see |
|---|---|
| Light | A nudge, and play stops |
| Medium | A stagger, and the ball comes loose |
| At full speed | A trip and a fall |
| Hard, at the rim | Taken out of the air, on the floor, catching breath, getting up, then shooting. Two different ways of lying there, and some turn into a tumbling fall |

### Everybody else in the building

| Who | What they do |
|---|---|
| Referee | Holds and tosses the ball, follows the play, signals, throws the ball in |
| Coaches | Walk the sideline, direct, react to runs, fouls and big plays |
| Benches | Sit, watch the ball, clap, jump up |
| Commentators | At the table, watching the ball |
| Crowd | Courtside fans are full bodies watching the ball. The stands move, rise and get louder |
| Cheer squads, dancers, drumline, mascot | Full routines at half-time, and the squad behind you after a win |
| Substitutes | Wait at the table, slap hands, sit down |

### In every scene

The same bodies as the game, never cut-outs. They blink, their mouths move with the recorded voice, their faces have moods (happy, locked in, tired), they turn to whoever is talking, and the camera keeps faces clear of the captions and choices.

### Captured movements

| Movement | Length in seconds | Loops |
|---|---|---|
| Standing, ready | 3.2 | Yes |
| Dribbling on the spot | 2.73 | Yes |
| Crossing over | 2.73 | Yes |
| Jump shot | 2.53 | No |
| Three-pointer | 2.17 | No |
| Layup | 2.7 | No |
| Dunk, one | 1.77 | No |
| Dunk, two | 1.6 | No |
| Block | 2.1 | No |
| Guarding | 6.63 | Yes |
| Chest pass | 1.6 | No |
| Behind-the-back pass | 2.03 | No |
| Triple threat | 3.2 | Yes |
| Hop and gather | 1.6 | No |
| Victory | 3.93 | No |
| Walk | 1.1 | Yes |
| Run | 0.83 | Yes |
| Sprint | 0.63 | Yes |
| Defensive slide | 0.47 | Yes |
| Running backward | 0.63 | Yes |
| Tripping and falling | 1.57 | No |
| Jump for the ball | 1.83 | No |
| Catch | 1.2 | No |
| Fishing celebration | 5.33 | No |
| Arm wave | 3.33 | No |
| Goofy dance | 3.53 | Yes |
| Rumba | 2.07 | Yes |

Older clips from the earlier body are still used for some things: lying and getting up after a fall, sitting and laughing, clapping in a seat, boxing out, overhead and sideline throws, a coach directing, an air squat, and three victory celebrations.

Changing gait: walk up to about 1.5 meters a second, run around 2.6, sprint from 4.2.

### How good it is, measured

| Check | Result |
|---|---|
| Gap between hand and ball in a dribble | 0 to 3 mm |
| Frames where a planted foot slides | 12 to 15%, down from 72% |
| Frames with a finger more than 1 cm inside the ball | 0.4 to 1.8%, 2.3 cm at worst |
| Longest stall on a slow device | 41 thousandths of a second, down from 184 |

### Still to improve

- Feet still slide a little in quick direction changes.
- Fingers still dip into the ball now and then.
- The feel was tuned by numbers, not by somebody playing for hours. The numbers are in `js/motion.js`.
- Captured movements that would help most next: a real post-up, a screen being set, a floater, a proper Euro step, and two or three more falls.

**The movement lab** (`lab.html`) shows any movement on its own, slowed down, with the feet and hands measured. Use it for every new movement before it goes in the game.

## 13. Characters

- **One sculpted body, many people.** Everybody is built from the same body, reshaped: eleven builds, from compact guard to heavy center, slighter and stouter builds, and different ones for staff and fans. This keeps the file small and means every movement and every outfit fits everybody.
- **The style:** slightly stylized adults with real proportions, clear faces, strong silhouettes and big readable shoes. Not toys, and not realistic.
- **Nobody is a copy.** Faces, hair, build and clothes are picked for each person and stay the same for the life of a save.
- **On weaker devices** a lighter version of the same body is used for people far away.
- **Your earlier players were kept.** Old saves load with their look carried over.

**What went wrong on the way, so nobody repeats it:** body parts bought as separate models did not join up, a first stylized pass looked like toys, and hands placed by guesswork went through the ball. The fix was one good body, real captured movement, and hands solved against the ball.

## 14. The look of the game

- **The court:** maple floor with a polish that reflects, team colors toned down so the players stand out, soft glow on the lights, and one color treatment over the whole picture.
- **Places:** an arena, a street court, a gym, and every scene listed in this document, all in the same style.
- **Night of the game:** dark stands, a bright floor.
- **Three levels of graphics.** The game drops a level when the device struggles and climbs back when it can. You can also fix the level in Settings.
- **Cameras:** broadcast from the sideline, a closer one that moves, and one high behind the ball, which also suits phones held upright.

## 15. Menus and screens

- **One page fits one sideways phone.** A rail on the left, a thin strip on top, two or three panels. The page never scrolls, only the lists inside panels do.
- **What matters first:** the next game and one clear button. Things that need an answer come next.
- **Type:** heavy condensed capitals for names and numbers, a clean narrow face for the rest.
- **Color:** dark neutral background, with your team's two colors doing the work. No gradients, no glowing edges, no rows of identical cards.
- **Every choice says what it does** before you press it.
- **Captions** sit in a bar at the bottom, Skip is always in the same corner, choices are on the right, and nothing covers a face.
- **In the game:** score and clock on top, your player's name, energy and grade, and short words for what just happened. Broadcast mode hides the hints and adds stat graphics.

**Already in the one-screen layout:** hub, team, league, life, office, coach, trophies, your player, skills, standings, leaders, awards race, statistics, dribble and dunk packages, front office, rivalries.

**Still in the older layout:** calendar, team page, playbook, training, saves, outfits, jump shot and the Life pages. They work.

## 16. The road to the pros

| Route | What is different |
|---|---|
| College | Start at 18. Conference games, then a national tournament |
| Development league | Start at 19. Closest to pro level, and a pro team can call you up mid-season |
| Overseas | Adapt to a new country and travel further. Domestic season plus the International Cup |
| Independent | Hardest to be seen. A showcase at the end |

- Eight regular games, then a tournament. Your role grows from Reserve to Rotation, Starter and Star.
- A rival school, and somebody who wants your position.
- You can be drafted from 19, and must enter by 22. Staying another year has real risks that the game shows you.
- **Your draft grade:** games 30%, ratings 20%, games against strong teams 15%, consistency 10%, potential 10%, fit 10%, workouts 5%.
- **Before the draft:** combine measurements, private workouts with the real head coach of that team, and interviews with the coach and general manager. In each interview they say something specific, and you choose what to answer.
- **Undrafted is not the end:** a training camp with four drills and three days of choices, the development league, overseas, or back again.
- **Classes are mixed:** about 18 players a year, 72% from college, 17% from overseas and 11% independent.

### Draft night

A full stage show: host, big board, clock, other players walking up. You sit at a table with family. When your name comes, you stand, hug, walk up, take the team's cap, shake hands and speak. You can skip, speed up or watch it again. Going undrafted has its own ending.

## 17. Life off the court

### One thing a day

Between games you choose one. Each one is a real scene with its own short conversations, which rotate so they do not repeat back to back:

| Activity | The scene |
|---|---|
| Film session | You and a coach in a dark room. The film on the wall is a real animated play, and it rewinds |
| Extra reps | You shooting, a teammate rebounding and passing back |
| Team dinner | One of seven restaurants, never the same one twice in a row |
| Recovery day | Ice on the knees, a trainer at work |
| Kids' clinic | A gym full of children watching you shoot |
| Smoothie truck | You order, the truck hands it over, you drink it |
| Private workout | The head coach of the team you are visiting |
| Team interview | An office with the coach and the general manager |

**The seven restaurants:** Big Rollo's Kitchen, Lucky Bowl Noodles, Shot Clock Diner, Twelfth Floor Grill (a rooftop), The Salty Buoy (by the water), Nona's Brick Oven and El Tiro Tacos. Each has its own room, colors and food.

Every line of every activity is in the lists at the end.

### Things that come to you

They turn up between games, one at a time, and the same kind stays away for a while. Adult ones only appear for pros aged 21 and over, can be switched off, and are never the best choice for your game.

| What comes up | Your choices |
|---|---|
| Fan day | **Go and stay late:** popularity +2, fan feeling +4, fans +120, tiredness +4, morale +2<br>**Send signed gear instead:** fan feeling +1, cash −30<br>**Not this week:** Nothing changes |
| Team dinner | **Go:** teammates +5, morale +3, tiredness +2<br>**Pick up the bill too:** teammates +8, morale +3, cash −80, tiredness +2<br>**Head home:** tiredness −6 |
| Heavy legs | **Ice, stretch, sleep:** tiredness −18, morale +1<br>**Shoot for an hour first:** tiredness −6, coach +2 |
| Studio interview | **Do it, keep it professional:** media +4, popularity +2, tiredness +3<br>**Do it, have some fun:** popularity +4, media +1, tiredness +3<br>**Pass:** Nothing changes |
| A veteran has a word | **Listen and take notes:** confidence +6, teammates +3, morale +2<br>**Ask about life off the court:** morale +5, friends +2<br>**Another time:** Nothing changes |
| Your minutes | **Ask the coach what it would take:** coach +4, trust +3, respect +1<br>**Say it with your play:** confidence +3<br>**Complain to a teammate:** coach −4, teammates −1, morale +2 |
| Coach is on you | **Own it in front of everyone:** coach +6, teammates +3, morale −2<br>**Talk after, one on one:** coach +4<br>**Shrug it off:** coach −3, confidence +2 |
| Call from home | **Fly them in for a game:** family +10, morale +5, cash −150<br>**Long phone call:** family +5, morale +3<br>**Text back later:** family −4 |
| Former teammate | **Catch up over food:** friends +6, morale +3, tiredness +2<br>**See them at the game:** friends +2 |
| Late night out | **Go for the whole night:** morale +6, friends +5, tiredness +14, coach −2<br>**Show up for an hour:** morale +3, friends +3, tiredness +5<br>**Stay in:** tiredness −8 |
| Someone at the fundraiser | **Ask them to dinner:** morale +4<br>**Stay friends:** friends +3<br>**Leave it there:** Nothing changes |
| A free evening | **Make the time:** partner +10, morale +4<br>**Rain check, big game coming:** partner −3, tiredness −5<br>**Talk about ending things:** morale −4 |
| A rumor online | **Keep it private:** morale −1<br>**One calm statement:** media +3, popularity +1<br>**Ask the league to take it down:** media +1 |
| A letter from a fan | **Write back:** fan feeling +3, morale +3<br>**Send tickets:** fan feeling +5, morale +4, cash −60<br>**Smile and move on:** morale +1 |
| Someone will not stop messaging | **Block and report:** morale +2<br>**Tell team security too:** morale +3 |

### What is tracked

- **You:** morale, confidence, tiredness, injuries.
- **Your name:** popularity, media, fan feeling, professional respect, brand value.
- **People:** coach, teammates, agent, family, friends, partner.

Every change is written down with a reason you can read. Morale can move your shooting window by 6% at most, so a bad week never ruins a game.

### Agents, contracts and brands

- Three kinds of agent: Shark (bigger contracts, more headlines), Connector (better endorsements), Guardian (longer security, calmer press).
- Your own team talks first: a fair number, push for more, or take a little less to stay. If that fails, the market opens with offers from other teams.
- Four shoe brands and three drink brands, all invented, that want a certain number of fans. Shoes add 3 to one skill, drinks help your energy, and each deal has a bonus target.

### Courtside, the social app

Ten kinds of account, each with its own voice: a loyal supporter, a casual fan, a superfan, a critic, a rival fan, a troll, a journalist, the league, a stats account and your team. You can post in six tones and answer messages. What you post has consequences.

## 18. Reporters

Seventeen people with names, faces, outfits, outlets, opinions and memories. Eight sit in the press room, eight work the sideline for local stations, and **Kendall Brooks always covers nationally televised games**.

| Name | Job and outlet | Where | What they are like |
|---|---|---|---|
| Priya Raman | Beat writer, The Daily Box Score | Press room | Straight questions about basketball. Likes straight answers. |
| Dex Marlow | Talk radio, Hot Mic Radio | Press room | Wants a headline. Respects anybody who swings back. |
| June Abara | Fan site, Nosebleed Nation | Press room | A fan first. Lights up when you talk about people. |
| Walt Pickering | Local paper, The Courier | Press room | Forty years at the same desk. Cares about this town. |
| Simone Achebe | National desk, BD Tonight | Press room | The big show. Wants to know what it all means. |
| Terrence Vole | Former player, analyst, The Film Session | Press room | Played eleven seasons. Knows when you are hiding something. |
| Kira Osman | Podcast host, Second Unit Podcast | Press room | Curious about the person, not the box score. |
| Theo Lang | Studio show, Around the Rim | Press room | Calm and fair. Likes players who think before they talk. |
| Kendall Brooks | National sideline, BD Tonight | Sideline, national | If the whole country is watching, Kendall has the microphone. |
| Maya Okafor | Sideline reporter | Sideline, local | Notices the small things you did. |
| Andre Whitlock | Sideline reporter | Sideline, local | Big laugh, big questions. |
| Tessa Ruiz | Sideline reporter | Sideline, local | Quick, sharp, and never late to the huddle. |
| Caleb Ortiz | Sideline reporter | Sideline, local | Grew up in the cheap seats. Asks what the fans would ask. |
| Colette Baptiste | Sideline reporter | Sideline, local | Always has a notebook, always finds the story. |
| Jonah Pace | Sideline reporter | Sideline, local | First year on the job, and it shows a little. |
| Anika Nair | Sideline reporter | Sideline, local | Used to coach. Loves a good answer about defense. |
| Reggie Marsh | Sideline reporter | Sideline, local | The voice of a hundred local games. |

### How they feel about you

Each one starts as a stranger and remembers you. Give a reporter the kind of answer they like and they warm up. Dodge them, and they cool off. What the screen calls it:

New to you → Met you once → Knows you → On your side → Trusts you, or Gone cold.

A friendly reporter makes your good answers count for more and softens the bad ones.

### Exclusives

When one of them trusts you enough, and something has happened, they ask for a sit-down: two chairs, no one else in the room. It is about your game, the big win, the rivalry, the controversy or what comes next. Two questions with four answers each, then a story and new fans. You have four games to say yes. Ignoring it costs a little.

## 19. Rivalries

Up to eight at a time. They start for a reason: something somebody said, being drafted next to each other, a rookie race, a playoff series, a close game, a comparison on a show, or leaving a team. They grow from History to Heating up, Rival and Personal, and fade if you do not feed them. They show up in the matchup screen, the news, press questions, commentary and the recap, with your head-to-head record. Some end in respect.

## 20. Getting better

- **Skill points** from games, spent on your own skills.
- **Training plans:** shooting, ball handling, defense, strength, film, position work, time with a mentor, or none. Light, normal or hard. At most 9 points a season from training.
- **Mentors** help you learn faster, and retired legends can be paid for an afternoon.
- **For coaches and general managers,** veterans can be paired with players of 24 or younger, two pairs at a time.

## 21. Running a team

- **Franchise money:** tickets at four prices, 15,000 seats, television, brand deals, wages and upgrades to the arena, the practice facility and marketing.
- **Owners** of four types, each with goals for the season and a view on your job. If you are fired, three other teams call.
- **Roster:** 8 to 12 players, a salary cap of 62, trades that the other team judges on value, free agents, contracts and a draft.
- **Coach career:** four coaching skills, a philosophy, a playbook, practice focus, job security and offers.
- **Stars can ask out,** and the biggest stars have a say in coaches and trades.

## 22. The league and the world

- **16 teams in two conferences.** Seasons of several lengths. Five playoff formats, and series of one, three, five or seven games.
- **Awards:** most valuable player, rookie, defensive player, sixth man, most improved, clutch, coach, executive, hustle, teammate, sportsmanship, social justice, citizenship, plus All-League, All-Defensive and All-Rookie teams, and playoff MVPs.
- **Everybody else plays too.** Women's Pro League, college, development league, more than ten overseas leagues, independents and national teams, on one shared calendar that starts on October 20. They have their own results, champions, transfers and injuries.
- **News** comes from five invented outlets with their own writers and styles, and only reports what really happened in your save.
- **The calendar** lets you see the season and sim ahead. It stops for anything you need to decide: injuries, offers, All-Star weekend, playoffs.
- **Statistics** go from the basics to usage, true shooting, pace, offensive and defensive rating, efficiency rating and impact, all worked out from the games played.

### Ending a career and starting the next

Retire from 30, or after eight years, and at 40 at the latest. There is a Hall of Fame. Then a child, or another family member, starts their own road eight years later, leaning a little toward the parent's strengths, with the family name to live up to.

### Contests and ceremonies

| Event | How it works |
|---|---|
| Three-point contest | Five racks of five balls, 60 seconds, gold balls are worth two. The final round has a shoot button |
| Dunk contest | Three well-timed taps, then five judges hold up scores from 5 to 10 |
| Nations Showdown | Three games, then a podium with medals |
| Championship parade | An open bus. Throw shirts and wave to the crowd |
| Awards night | One winner at a time under the lights |
| Champions' press conference | Its own questions and mood, with the cup |

## 23. Sound in short

The full guide is `hoops/SOUND.md`. The rules that matter most:

- **Two commentators a game, never more.** Marcus Reed and Darius Cole call national games, Hank Dillard and Tre Bishop the East, Buck Calloway and Nina Alvarez the West. Each pair is one caller and one expert.
- **Every possible line has a priority** from 1 to 10. Big moments cut in on small ones, and the way they cut in sounds human: "Oh wait", "Whoa". Otherwise the speaker finishes.
- **They only say things that are true right now.** Averages, last game, streaks, role, rival and draft projection all come from the save.
- **Nothing repeats** until most of its list has gone by. They go quiet for scenes, free throws and a beat after big plays.
- **Music:** three hip-hop and two jazz tracks. Music plays on every page away from the court, and stops for interviews and speeches.
- **Your player** has four voices to choose from. Teammates, coaches, general managers, fans, family and each reporter have their own.
- **4,334 commentary clips** and 72 MB of audio in total.

## 24. Saves

- Every career and franchise is its own save. Starting a new one never replaces another.
- **One save code** of 12 letters and numbers covers up to 40 saves. Type it on another device and they all appear. After that they back up by themselves.
- Play the same save on two devices apart and both versions are kept.
- The code is like a password with no reset. A lost one cannot be found again, because only a scrambled form is stored.
- Limits: 1 MB a save (a long career is about 70 KB), 400 new codes a day for the whole site.
- Practice records and the knockout cup stay on the device.
- Signing in with Google was not built. The save code does the same job without an account.

## 25. How the code is laid out

Plain JavaScript and Three.js. Start at `js/main.js`.

| Area | Files in `js/` |
|---|---|
| The game on the floor | `match.js`, `motion.js` (movement numbers), `plays.js`, `defense.js`, `dunks.js`, `bond.js` (the grade), `world.js` (the court), `moments.js` (introductions, huddles, substitutions) |
| How people move | `anim.js` (the six steps in part 12), `acts.js` (what each moment looks like), `drive.js` (connects the two), `mocap.js` (older clips), `data/moves.*` (captured movement) |
| How people look | `people.js`, `body.js`, `tailor.js`, `wardrobe.js`, `style.js`, `data/master*` |
| Menus and display | `main.js`, `shell.js`, `hud.js`, `screens.js`, `profile.js`, `desk.js`, `ui.js`, `cards.js`, `creator.js`, `calendar.js` |
| League and career | `league.js`, `path.js`, `life.js`, `legacy.js`, `rival.js`, `training.js`, `money.js`, `metrics.js`, `balance.js` (career numbers) |
| The wider world | `globe.js`, `places.js`, `press.js`, `newsroom.js`, `social.js`, `media.js` (press conferences), `reporters.js` |
| Scenes | `story.js` (which scene and what is said), `scenes.js`, `dayscenes.js`, `drafts.js`, `shows.js`, `contests.js`, `stages.js`, `sets.js`, `cine.js` (the player) |
| Voices | `caster.js` (what the commentators say), `voice.js`, `speak.js`, and `lines.js` and `says.js`, which the tools write |
| Saves and online | `saves.js`, `tools/cloudflare/` |

### How the parts talk to each other

The game floor announces what happened, and commentary, careers, statistics, rivals and news listen. Nothing else needs to know how the floor works. These are the announcements, and they are the best place to connect a new engine:

| Announcement | Meaning |
|---|---|
| `GAME_STARTED` | A game started |
| `GAME_ENDED` | A game ended |
| `PLAYER_SCORED` | Somebody scored |
| `PLAYER_MISSED_SHOT` | A shot missed |
| `PLAYER_RECORDED_STEAL` | A steal |
| `PLAYER_RECORDED_BLOCK` | A block |
| `PLAYER_RECORDED_MILESTONE` | A milestone |
| `PLAYER_DRIBBLE_MOVE` | A dribble move |
| `FOUL_CALLED` | A foul |
| `BALL_PASSED` | A pass |
| `SHOT_TAKEN` | A shot went up |
| `PLAYER_TAUNTED` | A taunt |
| `CROWD_WON_OVER` | The crowd was won over |
| `PLAYER_REBOUND` | A rebound |
| `SHOT_CLOCK_VIOLATION` | A turnover or violation |
| `TIMEOUT_CALLED` | A timeout |
| `LEAGUE_GAME_FINAL` | A league game finished |
| `PROSPECT_GAME_FINAL` | A prospect game finished |
| `PLAYER_INJURED` | An injury |
| `PERIOD_CHANGED` | A period changed |
| `REPLAY_STARTED` | A replay started |
| `POSSESSION_STARTED` | A possession started |
| `TEAM_WON_STREAK` | A team streak |
| `RIVALRY_MATCHUP` | A rivalry game |
| `PLAYER_TRADED` | A trade |
| `PLAYER_DECLARED_FOR_DRAFT` | Somebody entered the draft |
| `PLAYER_DRAFTED` | Somebody was drafted |
| `PRESS_CONFERENCE_AVAILABLE` | A press conference is waiting |
| `SOCIAL_POST_CREATED` | A social post |
| `CAREER_SEASON_ADVANCED` | A new season |
| `AWARD_WON` | An award |
| `CHAMPIONSHIP_WON` | A championship |
| `COACH_CHANGED` | A coaching change |
| `PLAYER_RETIRED` | A retirement |
| `LEGACY_PLAYER_CREATED` | The next generation |
| `CAREER_GAME_RECORDED` | Your game was recorded |

### How to add things

- **An activity:** a scene in `dayscenes.js`, its lines in `DAY` in `story.js`, then call `story.activity(...)`.
- **A pre-game scene:** a scene in `scenes.js`, and its weight and lines in `story.js`.
- **A press question or answer:** the lists at the top of `media.js`, and a recording.
- **A dunk:** a row in `dunks.js` with what it needs and where the hands go. Nothing else.
- **A movement:** capture it, pack it with `data/moves`, name it in `acts.js`, and look at it in the lab.
- **Recordings:** the steps are in part 7 of `SOUND.md`.

## 26. Tests and putting it live

Run from `hoops/` with Node and Playwright, for example `node test/loved.js draft`.

| Test | Covers |
|---|---|
| `flow.js` | A robot that clicks through whole careers and fails on a dead button, an error or a freeze |
| `monkey.js` | Random taps on every page |
| `menus.js`, `pages.js`, `ui.js` | Pages fit on four phone sizes, and every menu works |
| `touch.js`, `contact.js`, `feet.js` | The hand touches the ball and is never inside it, and planted feet stay put |
| `move.js`, `late.js`, `rules.js`, `dunks.js`, `finish.js` | Movement, close endings, fouls, every dunk |
| `bond.js`, `coach.js`, `balance.js` | The grade, coaching, and points per possession |
| `night.js`, `loved.js`, `press.js`, `cutscenes.js` | Scenes, substitutions, half-time, draft night, reporters |
| `booth.js`, `context.js`, `music.js` | Commentary is said by the right person and is true, music |
| `saves.js`, `calendar.js`, `depth.js`, `path.js`, `world.js`, `stats.js` | Saves, simming, careers, leagues and numbers |

**Passed since the latest menu changes:** `ui`, `pages`, `menus`, `depth`, `monkey`, `stats`, `loved`, `saves`, `calendar`, `flow`, `bond`, and the sound tests `music`, `booth`, `context`, `night` and `press` people.

**Passed on an earlier version and not run again since:** `world`, `path`, `coach`, `cutscenes`, `feet`, `balance`. Run these first after a move.

**To put it live:** set `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `KV_ID` and `D1_ID`, then run `tools/cloudflare/deploy.sh`. If recordings changed, run `tools/cloudflare/audio.sh` first. Keep the token out of the code.

## 27. Everything that was asked for

| You asked for | Where it stands |
|---|---|
| Two commentators a game, like a real broadcast, with natural cut-offs | Done. Three pairs |
| Better looking menus and customization | Done, with the older pages listed in part 15 still to move over |
| Music on every page, three hip-hop and two jazz | Done |
| Less robotic player voices | Done. Same four voices, recorded again |
| Custom walk-in outfit | Done. **Your list of outfits never arrived** |
| League news and a living basketball world | Done |
| Defenses that come from the coach | Done. Fourteen |
| A dynamic dunk system | Done. Thirty-three dunks, nine packages |
| Advanced statistics | Done |
| Careers locked to your player, coaches only coach | Done |
| Tell a teammate to shoot, 75% | Done |
| Choose your interview answers | Done |
| Chemistry and trust that decide passes and minutes | Done |
| Out of bounds, ejections, six fouls, and what they cost you | Done |
| A scene for every activity and every choice | Done |
| Draft night | Done |
| Mixed draft classes that favor college | Done |
| More scenes before games: bus, tunnel, the opposing player | Done. Six kinds |
| Substitutions at stoppages, seeing yourself leave and return | Done |
| Half-time whistle, locker room, varied coach | Done |
| One grade in the game | Done |
| "Ref, you suck" chant | Done |
| Cheer squads at half-time, different for each team | Done |
| Reporters with names, memories and exclusives | Done |
| The same reporter for national games | Done. Kendall Brooks |
| Several saves and a save code | Done. Google sign-in was not built |
| Saves breaking after simming | Fixed |
| Calendar and sim ahead | Done |
| All scenes in 3D, matching the game | Done |
| Out of bounds easy to see, the ball always to you | Done |
| Shoot button in the three-point final | Done |
| New players, builds, faces, hair and shoes | Done |
| Believable movement, hand on the ball, your captured files | Done, with what is left listed in part 12 |
| Different falls for different fouls | Done |
| Fishing and dance celebrations | Done |
| Career pages that fit one phone screen | The main ones are done |
| A live AI commentator | Possible, **not built.** It would cost credits every day, so it needs your yes and a daily limit |

## 28. Still open

### Known limits

- Nobody has played this on a real phone and reported back yet. Speed was measured on a test machine without a graphics card.
- Nobody has listened to all the newest recordings. Their timing was checked by software.
- The playoff view on the league page has not been looked at on screen.
- There is no online play against other people.

### Next, in this order

1. Move the remaining career pages to the one-screen layout: calendar, team page and playbook first.
2. Play it on two or three real phones and adjust the movement numbers.
3. Capture the movements listed at the end of part 12.

### Waiting on you

1. The list of outfits and suits.
2. Yes or no to the live AI commentator, with a daily limit.
3. Whether the live site should have a password. Right now anybody with the link can play.
4. Two licences before you sell it: that your ElevenLabs plan covers commercial use, and the crowd recording "group of people cheering outside 07" by SirDerf on Freesound, whose page could not be opened to check. The other crowd recordings are credited in Settings, and one (GregorQuendel) must stay credited.

### Credits left

ElevenLabs: about 45,600 of the 60,000 you approved are used. Tripo: about 265 of the 2,000.

---

# The lists

These come straight from the game.

## A. Before, during and after the game: every line

### Locker room speeches

| When | Line |
|---|---|
| Before, at home | This is our floor. Make them feel it from the first whistle. |
| Before, away | Quiet building, loud defense. Let's go steal one. |
| Before, anywhere | You have done the work. Now go play free.<br>Go get them. Same as we practiced. |
| Hands in | All right, bring it in. Together, on three. |

### Timeouts

| Score | Lines |
|---|---|
| Ahead | Good work. Now do it again, every trip.<br>They are going to push back. Be first to the ball.<br>Do not trade baskets. One stop, then we run. |
| Behind | Breathe. One stop at a time.<br>Move the ball. The open shot is there.<br>We are fine. Get back, set the defense, no easy ones. |
| Level | Next five possessions decide this. Lock in.<br>Talk on defense. I want to hear you.<br>Attack the paint, kick it out, trust each other. |

### Taunts

| Earned | Not earned |
|---|---|
| Too easy.<br>That is what happens when you guard me.<br>Somebody get this one some help.<br>All night. I can do this all night.<br>You felt that one.<br>Call a timeout. Think about it. | You are lucky I am warming up.<br>Wait until I get going.<br>You are not that good.<br>Keep talking. I am coming. |

## B. Press conference

### Questions before a game

| Who | Question | When |
|---|---|---|
| Terrence Vole | Who on that team gives you problems? Be honest. | Against a rival |
| Kira Osman | The ball is not finding you much out there. Is everything all right with your teammates? | Teammate chemistry is low |
| Kira Osman | Your minutes keep going up. What does the coach's trust mean to you? | Your minutes are going up |
| Kira Osman | You had a big one last time out. How do you follow that up? | A big last game |
| Theo Lang | Last game was a quiet one for you. What changes tonight? | A quiet last game |
| Priya Raman | That is a lot of losses in a row. What has to change tonight? | Three or more losses in a row |
| June Abara | You just keep winning! What is this group doing right? | Three or more wins in a row |
| Walt Pickering | Folks have heard you are banged up. Are you good to go? | You are carrying an injury |
| Walt Pickering | First game here. What do you want people to know about you? | Your first game |
| Simone Achebe | You used to play for this team. Is this one different? | Against your old team |
| Terrence Vole | They beat you last time. What did you see on the film? | They beat you last time |
| Simone Achebe | The playoffs are here. Is this a championship team? | In the playoffs |
| Priya Raman | What worries you most about this opponent? | Any time |
| Dex Marlow | People are saying you duck the big ones. This is a big one. Well? | Any time |
| June Abara | The fans are so excited. What do you want to tell them? | Any time |
| Walt Pickering | Half this town has the night off for this one. Do you feel that? | Any time |
| Simone Achebe | The whole country gets this game. What would a win say about you? | Any time |
| Terrence Vole | I've been in that tunnel. Hands shaking, or not? | Any time |
| Priya Raman | Walk me through your last hour before tip. | Any time |
| Dex Marlow | Give me one reason they should be scared of you. | Any time |
| Terrence Vole | Who on that team gives you problems? Be honest. | Any time |
| Kira Osman | Everybody wants to know how you are feeling. So, how are you feeling? | Any time |
| Kira Osman | What does this team do better than anybody else? | Any time |
| Theo Lang | What should people be watching for tonight? | Any time |
| Theo Lang | Is there any extra pressure in a game like this? | Any time |

### Questions after a win

| Who | Question | When |
|---|---|---|
| Kira Osman | If you had to sum up tonight in one sentence, what is it? | Against a rival |
| Theo Lang | Is there anything you would do over? | You were ejected |
| Theo Lang | You came off the bench and made a difference. Is that a role you can live with? | A good game off the bench |
| June Abara | That is a career high! When did you know it was that kind of night? | A career high |
| Terrence Vole | It came down to the last few possessions. Who wanted the ball? | A close finish |
| Priya Raman | You are on a real streak now. How do you keep it from getting comfortable? | Three or more wins in a row |
| Priya Raman | You moved the ball all night. How much of this is trust in your teammates? | Five or more assists |
| Priya Raman | That was quite a night. What was working for you? | Any time |
| Dex Marlow | Be honest. Was that you being great, or them being bad? | Any time |
| June Abara | You looked like you were having fun out there. Were you? | Any time |
| Walt Pickering | They'll be talking about this one at the diner. What will you remember? | Any time |
| Simone Achebe | Where does a night like this one rank for you? | Any time |
| Terrence Vole | Your feet were quiet all night. Who taught you that? | Any time |
| Priya Raman | Take me into the huddle in that last stretch. What was said? | Any time |
| Simone Achebe | Did tonight tell you anything new about this team? | Any time |
| June Abara | Who are you calling first when you get out of here? | Any time |
| Kira Osman | What was the mood in that locker room just now? | Any time |
| Kira Osman | If you had to sum up tonight in one sentence, what is it? | Any time |
| Theo Lang | What did your coach say to you after the final buzzer? | Any time |
| Theo Lang | What should the next team take away from watching that? | Any time |

### Questions after a loss

| Who | Question | When |
|---|---|---|
| Priya Raman | What did they take away that you weren't ready for? | Against a rival |
| Theo Lang | Is there anything you would do over? | You were ejected |
| Simone Achebe | The season is over. What do you say to the people who believed in this team? | Your season just ended |
| Dex Marlow | You had chances at the end. What happened on those last possessions? | A close finish |
| Dex Marlow | The losses are piling up. Is the locker room still together? | Three or more losses in a row |
| June Abara | A career high, and a loss. How does that feel? | A career high |
| Terrence Vole | Rough night from the floor. Bad looks, or good looks that did not fall? | A cold shooting night |
| Priya Raman | They scored whenever they needed to. Where did the defense break down? | They scored at will |
| Priya Raman | Where did this one get away from you? | Any time |
| Dex Marlow | Is this team good enough around you, or is it you? | Any time |
| June Abara | Tough one. How do you pick everybody up tomorrow? | Any time |
| Walt Pickering | Folks stayed to the very end tonight. Anything for them? | Any time |
| Simone Achebe | Is this a bad night, or a real problem? | Any time |
| Terrence Vole | I saw you settle for jumpers late. Tired, or thinking too much? | Any time |
| Priya Raman | What did they take away that you weren't ready for? | Any time |
| Terrence Vole | When I lost one like that, I didn't sleep. Will you? | Any time |
| Kira Osman | What was the first thing said when that locker room door closed? | Any time |
| Kira Osman | How long does a game like this stay with you? | Any time |
| Theo Lang | What do you tell the younger players after a game like this? | Any time |
| Theo Lang | Is there anything you would do over? | Any time |

### Follow-ups, when your last answer calls for one

| After you | They ask |
|---|---|
| provoke | Dex Marlow: That is going to be on their wall by morning. Is that what you want? |
| deflect | Dex Marlow: So none of this is on you? |
| criticize the execution | Priya Raman: Have you said that to your teammates directly? |
| dismiss a question | Dex Marlow: People will read that as nerves. Are they wrong? |
| take the blame | June Abara: Your teammates say you are hard on yourself. Is that fair? |
| credit teammates | Walt Pickering: Who deserves more attention than they are getting? |

### Answers before a game

| Choice | What you say | Effect |
|---|---|---|
| Professional | We respect them. We've got a plan, and we trust it. | media +2, respect +1 |
| Confident | We're going to win this game. | popularity +2, confidence +3, rivalry heat +2 |
| Humble | They're better than people think. We'll need everybody. | fan feeling +1.5, media +1 |
| Dismissive | Next question. | media −3, popularity +1 |
| Humorous | My plan is to throw the ball in the basket. Don't tell them. | popularity +2, fan feeling +1 |
| Provocative | They know what's coming. They just can't stop it. | popularity +3, media −1, rivalry heat +9 |
| Keep it routine | Same as any other night. Eat, stretch, hoop. | confidence +2, respect +1 |
| Talk up your teammates | Watch my teammates tonight. Everybody has been locked in. | teammates +3 |
| Back the coach | Coach has us ready. Now we just have to go do it. | coach +3, respect +1 |
| Admit the nerves | I have butterflies, for sure. That means it matters. | fan feeling +3, media +1 |
| Call on the fans | We need it loud in there. Bring somebody with you. | fan feeling +3, popularity +1 |
| Chip on your shoulder | A lot of people passed on me. I remember all of them. | confidence +3, brand +1 |

### Answers after a win

| Choice | What you say | Effect |
|---|---|---|
| Credit teammates | My teammates put me in good spots all night. | teammates +3, fan feeling +1, media +1 |
| Stay confident | That's the standard now. | popularity +2, confidence +2 |
| Break it down | We defended without fouling and got the shots we wanted. | media +2, respect +1 |
| Keep it light | I'm told there's pie in the locker room, so let's be quick. | popularity +2, fan feeling +1 |
| Poke the other side | I heard what they said this week. I hope they watched. | popularity +3, media −1, rivalry heat +8 |
| Credit the coach | Coach drew it up. We just ran it. | coach +3, respect +1 |
| Thank the fans | That building was shaking. That was for them. | fan feeling +3, popularity +1 |
| Stay hungry | It is one win. I want a whole lot more. | confidence +2, respect +1 |
| Talk defense | It starts on defense. We got stops, and the rest was easy. | respect +2, coach +1 |
| Mention your family | My family was in the stands tonight. That is the part I will remember. | family +4, fan feeling +2 |
| Find the flaws | We got away with some things tonight. We have to clean that up. | respect +2, coach +2, teammates −1 |

### Answers after a loss

| Choice | What you say | Effect |
|---|---|---|
| Take responsibility | That one is on me. I have to be better. | teammates +3, media +2, fan feeling +2, morale −1 |
| Criticize the execution | We didn't run our stuff. That's the whole story. | respect +1, teammates −2, coach +1 |
| Deflect | Ask the officials. They were part of it. | media −3, popularity +1, respect −1 |
| Stay confident | We'll see them again, and it'll look different. | confidence +3, popularity +1, rivalry heat +3 |
| Credit the opponent | They were better tonight. We'll learn from it. | media +2, respect +1 |
| Laugh at yourself | Can I get a do-over? No? All right, then. | popularity +2, media +1, coach −1 |
| Speak to the fans | They deserved better than that. We owe them one. | fan feeling +3 |
| Stay calm | It is one game. I am not going to lose sleep over it. | confidence +2, morale +2, fan feeling −1 |
| Keep the room together | We stay together. Nobody in that room is pointing fingers. | teammates +3, respect +1 |
| Protect the coach | Coach had the right plan. We did not carry it out. | coach +4, teammates −1 |
| Keep it short | I am going straight to the gym after this. That is all I have. | confidence +2, respect +1, media −1 |

## C. Exclusive interviews: what each reporter asks

### Priya Raman

| About | What they say |
|---|---|
| Hello | Thanks for doing this. I want to get it right. |
| Your game | Take me through your game. What did you have to rebuild? |
| The big win | Everybody saw the ending. What did they miss? |
| The rivalry | When did this stop being just another game for you? |
| The controversy | I would rather hear it from you. What happened out there? |
| What comes next | Where do you see yourself two years from now? |

### Dex Marlow

| About | What they say |
|---|---|
| Hello | No callers, no commercials. Just you and me. |
| Your game | Are you as good as people say? Do not be polite. |
| The big win | Admit it. You loved shutting them up. |
| The rivalry | Do you hate them? You can say it here. |
| The controversy | You lost your cool. Do you regret it, or not? |
| What comes next | Would you leave this team tomorrow if the money was right? |

### June Abara

| About | What they say |
|---|---|
| Hello | I have been looking forward to this all week! |
| Your game | What is the part of your game you are proudest of? |
| The big win | What did it feel like when that place went crazy? |
| The rivalry | The fans live for this one. Do you feel that too? |
| The controversy | That was a hard night. Are you okay? |
| What comes next | What are you dreaming about right now? |

### Walt Pickering

| About | What they say |
|---|---|
| Hello | Sit down, sit down. I brought coffee. |
| Your game | Who taught you to play like that? |
| The big win | My neighbor honked his horn until midnight. What did you do? |
| The rivalry | I have covered this one for forty years. What is it like from the inside? |
| The controversy | Folks here want to know if that was really you. Was it? |
| What comes next | Will we still be watching you in this town next year? |

### Simone Achebe

| About | What they say |
|---|---|
| Hello | This one runs everywhere tonight. Are you ready? |
| Your game | What separates you from everybody else your age? |
| The big win | Was that the night your story changed? |
| The rivalry | Does a great player need a great rival? |
| The controversy | The country saw that clip. What should they know? |
| What comes next | When it is all over, what do you want people to say? |

### Terrence Vole

| About | What they say |
|---|---|
| Hello | Player to player. No cliches. |
| Your game | What do defenders still not know about you? |
| The big win | I saw your face in that last timeout. What were you thinking? |
| The rivalry | I had one of those guys. Does yours make you better? |
| The controversy | I have been there. What did you say to your teammates after? |
| What comes next | Your body will not do this forever. Do you have a plan? |

### Kira Osman

| About | What they say |
|---|---|
| Hello | Okay, we are rolling. Get comfortable. |
| Your game | What does your head sound like in the fourth quarter? |
| The big win | Tell me about the first ten minutes after the buzzer. |
| The rivalry | Is any of it real, or is it all for show? |
| The controversy | What were you like the morning after? |
| What comes next | If basketball ended tomorrow, who would you be? |

### Theo Lang

| About | What they say |
|---|---|
| Hello | Good to have you in the studio. |
| Your game | What has changed in your game since the start of the year? |
| The big win | What did that win prove about this group? |
| The rivalry | How do you keep a rivalry from getting personal? |
| The controversy | Looking back, how would you handle that moment now? |
| What comes next | What does the next step look like for you? |

## D. Activities: every conversation

### Film session

| Version | Conversation |
|---|---|
| 1 | Coach: Watch the weak side here. What do you see?<br>You: There. Every time. The help is late from the corner.<br>Coach: That is what I wanted you to notice. Now go use it. |
| 2 | You: Run that one back. I want to see their feet.<br>Coach: Look at the hips. They always go left when they are tired.<br>You: Okay. I know what they want to take away now. |
| 3 | Coach: Look at the hips. They always go left when they are tired.<br>You: There. Every time. The help is late from the corner.<br>Coach: That is what I wanted you to notice. Now go use it. |

### Extra reps

| Version | Conversation |
|---|---|
| 1 | Teammate: You are here early. Again. Let me rebound for you.<br>You: Nobody leaves until I make ten in a row.<br>Teammate: That is seven straight. Do not even look at me. |
| 2 | You: Same spot. Same shot. Until it is boring.<br>Teammate: You missed one! I am telling everybody.<br>You: One more. Always one more. |
| 3 | Coach: I saw the light on in the gym. Good.<br>You: Nobody leaves until I make ten in a row.<br>Coach: Feet first. The shot takes care of itself. |

### Team dinner

| Version | Conversation |
|---|---|
| 1 | Teammate: So the coach walks in, and I am still in the ice tub.<br>You: Order whatever you want. Tonight is on me. |
| 2 | Teammate: We should do this more. We play better when we eat together.<br>You: I would not want to do this with anybody else. |
| 3 | Teammate: Next time you are open in the corner, I am finding you. I promise.<br>You: Order whatever you want. Tonight is on me. |

### Recovery day

| Version | Conversation |
|---|---|
| 1 | You: Ice, stretch, sleep. That is the whole plan.<br>Coach: Go home. Rest is part of the job. |
| 2 | You: My legs already feel better just sitting here. |
| 3 | Coach: Go home. Rest is part of the job.<br>You: My legs already feel better just sitting here. |

### Kids' clinic

| Version | Conversation |
|---|---|
| 1 | You: Bend your knees, follow through, and do not be scared to miss. |
| 2 | You: Same spot. Same shot. Until it is boring.<br>You: Bend your knees, follow through, and do not be scared to miss. |

### Private workout

| Version | Conversation |
|---|---|
| 1 | Coach: Show me what you do when you are tired. That is what I am here to see.<br>You: One more. Always one more. |
| 2 | Coach: Feet first. The shot takes care of itself.<br>You: Same spot. Same shot. Until it is boring. |

### Team interview

| Version | Conversation |
|---|---|
| 1 | Coach: We need to talk about your future. We like you a lot. |

### One-off moments

| Moment | What is said |
|---|---|
| Fan day | You: Bend your knees, follow through, and do not be scared to miss. |
| Fan day | You: Sign the shoes, sign the ball, sign the hat. All of it goes out tonight. |
| Studio interview | Host: Thanks for coming in. Everybody wants to know how you got here.<br>You: One day at a time. And a lot of early mornings. |
| Studio interview | Host: Be honest. Who on your team is the worst dancer?<br>You: Me. It is not even close. |
| Some advice | Teammate: This job ends one day. Build something that does not.<br>You: I hear you. Thank you. |
| Your minutes | You: What would it take for me to play more?<br>Coach: Defend, every trip. Then I cannot take you off the floor. |
| Your minutes | You: Same spot. Same shot. Until it is boring. |
| Your minutes | You: I should be playing more. You know it too.<br>Teammate: Maybe. Careful who hears you say that. |
| One on one | You: I heard you in there. I want to fix it.<br>Coach: Good. That is all I needed to hear. |
| Family in town | Family: We are going to be the loudest people in that building.<br>You: Please do not bring the sign again. |
| Call from home | You: I know, I know. Tell everybody I miss them. |
| Call from home | You: I will call them tomorrow. |
| Former teammate | You: I left you two tickets. Do not cheer for the other side. |
| Late night out | Friend: One more round of food. Then we go. Maybe.<br>You: You said that an hour ago. |
| An hour out | You: One hour. I have got practice in the morning.<br>Friend: One hour! Everybody heard that. |
| Staying in | You: Not tonight. I am already on the couch. |
| A phone call | You: So, there is this place downtown. Are you free Thursday? |
| A phone call | You: It was good to meet you. Let me know when the next one is. |
| A free evening | Partner: No basketball for one night. Deal?<br>You: Deal. Unless there is a game on. |
| Rain check | You: Big game tomorrow. Can we do Sunday instead? |
| A hard talk | You: You deserve somebody who is here. I am sorry.<br>Partner: Thank you for being honest with me. |
| A rumor online | You: It will be gone tomorrow. Leave it. |
| A rumor online | You: It is not true, and that is all I have to say. |
| A rumor online | You: Can you get this taken down? Thank you. |
| A letter from a fan | You: Dear friend. You have no idea how much this means. |
| A letter from a fan | You: Two tickets, right behind our bench. |
| A letter from a fan | You: I am keeping this one. |
| Block and report | You: Blocked. Reported. Done. |
| Team security | You: I want you to know about an account. I will send it over. |

## E. Every dunk

Needs are out of 100. Judge score is where the dunk contest starts from.

| Dunk | Kind | Needs | Judge score |
|---|---|---|---|
| One-hand slam | Basic | Jump 48, Driving dunk 45 | 7.1 |
| Two-hand slam | Basic | Jump 50, Driving dunk 45 | 7.1 |
| Left-hand slam | Basic | Jump 54, Driving dunk 50, Handles 52 | 7.3 |
| Standing two-hand dunk | Basic | Jump 42, Standing dunk 55 | 6.8 |
| Standing one-hand dunk | Basic | Jump 46, Standing dunk 60 | 6.9 |
| Putback slam | Basic | Jump 48, Standing dunk 52 | 7.4 |
| Baseline slam | Basic | Jump 58, Driving dunk 58 | 7.6 |
| Reverse | Reverse | Jump 62, Driving dunk 60, Body control 58 | 8 |
| Two-hand reverse | Reverse | Jump 66, Driving dunk 62, Body control 60 | 8.1 |
| 180 reverse | Reverse | Jump 72, Driving dunk 70, Body control 68 | 8.5 |
| Tomahawk | Athletic | Jump 66, Driving dunk 64 | 7.9 |
| High-flying tomahawk | Athletic | Jump 84, Driving dunk 78 | 8.8 |
| Cock-back two-hand | Power | Jump 70, Driving dunk 66, Strength 66 | 8.1 |
| Hammer | Power | Jump 66, Driving dunk 62, Strength 74 | 8 |
| Double clutch | Creative | Jump 76, Driving dunk 70, Body control 74 | 8.6 |
| Double-clutch reverse | Reverse | Jump 80, Driving dunk 74, Body control 78 | 8.9 |
| Double pump | Creative | Jump 80, Driving dunk 74, Body control 76, Handles 60 | 8.8 |
| Windmill | Athletic | Jump 78, Driving dunk 74, Body control 66 | 8.7 |
| Two-hand windmill | Athletic | Jump 84, Driving dunk 80, Body control 72 | 9 |
| Reverse windmill | Reverse | Jump 86, Driving dunk 82, Body control 80 | 9.3 |
| Rock the cradle | Creative | Jump 82, Driving dunk 78, Body control 74, Handles 66 | 9 |
| 360 | Creative | Jump 84, Driving dunk 78, Body control 82 | 9.2 |
| Behind the back | Creative | Jump 88, Driving dunk 82, Body control 82, Handles 74 | 9.5 |
| Between the legs | Creative | Jump 90, Driving dunk 86, Body control 84, Handles 70 | 9.7 |
| Free-throw line | Athletic | Jump 90, Driving dunk 86 | 9.8 |
| Off the glass, self-served | Creative | Jump 84, Driving dunk 78, Handles 70, Body control 74 | 9.5 |
| One-hand alley-oop | Alley-oop | Jump 58, Driving dunk 52 | 8 |
| Two-hand alley-oop | Alley-oop | Jump 56, Driving dunk 50 | 7.9 |
| Reverse alley-oop | Alley-oop | Jump 70, Driving dunk 64, Body control 68 | 8.7 |
| Windmill alley-oop | Alley-oop | Jump 84, Driving dunk 78, Body control 76 | 9.3 |
| 360 alley-oop | Alley-oop | Jump 88, Driving dunk 80, Body control 84 | 9.5 |
| Between-the-legs alley-oop | Alley-oop | Jump 93, Driving dunk 88, Body control 88, Handles 70 | 10 |
| Off-the-backboard alley-oop | Alley-oop | Jump 74, Driving dunk 68, Body control 66 | 9.3 |

## F. Jump shot parts

| Part | Option | Effect |
|---|---|---|
| Base | Classic | Standard |
| Base | Set shot | jump 0.14, window ×1.16, effect of a contest ×1.2 |
| Base | One motion | jump 0.36, time to release ×0.9, window ×0.96 |
| Base | High riser | jump 0.72, time to release ×1.08, window ×0.95, effect of a contest ×0.8 |
| Base | Fadeaway | jump 0.46, window ×0.86, effect of a contest ×0.68, drifts back |
| Release | Over the top | Standard |
| Release | Side pocket | window ×1.05, effect of a contest ×1.08 |
| Release | Behind the head | time to release ×1.06, effect of a contest ×0.88 |
| Release | Push from the chest | time to release ×0.92, effect of a contest ×1.15 |
| Speed | Quick | time to release ×0.82, window ×0.88 |
| Speed | Normal | Standard |
| Speed | Slow | time to release ×1.24, window ×1.18 |
| Finish | Hold it high | Standard |
| Finish | Flick and wave | Standard |
| Finish | Point to the sky | Standard |
| Legs | Straight | Standard |
| Legs | Leg kick | Standard |
| Legs | Heel tuck | Standard |

## G. Training camp

| Drill | What it is |
|---|---|
| Shooting | Five racks from three |
| Athletic tests | Vertical jump and sprint timing |
| Defensive slides | Mirror the coach |
| Scrimmage | Three-on-three to 11 with the other hopefuls |

| Day | Your choices |
|---|---|
| Day one. The coach wants quick decisions with the ball. | Make the simple pass every time (decision-making)<br>Attack and see what happens (shot creation)<br>Call out coverages all day (communication) |
| Day two. Two-a-days, and legs are gone. | Win every sprint (effort)<br>Save something for the scrimmage (consistency)<br>Crash every rebound (effort) |
| Day three. Someone else is playing your spot, and playing it well. | Guard them on every possession (competing)<br>Show you can play next to them (fit)<br>Ask the coach what the team needs (coachability) |

## H. The wardrobe

| Rack | Pieces |
|---|---|
| Jackets | Suit jacket, Double-breasted suit, Tuxedo jacket, Waistcoat, Open blazer, Bomber, Varsity jacket, Denim jacket, Biker jacket, Puffer, Puffer vest, Track jacket, Windbreaker, Cardigan, Overcoat, Trench coat, Fur coat |
| Tops | T-shirt, Oversized tee, Long-sleeve tee, Tank top, Polo, Camp shirt, Dress shirt, Shirt and tie, Shirt and bow tie, Turtleneck, Sweater, Hoodie |
| Bottoms | Dress trousers, Jeans, Ripped jeans, Cargo pants, Joggers, Track pants, Wide-leg pants, Shorts |
| Shoes | Sneakers, High-tops, Dress shoes, Loafers, Chelsea boots, Work boots, Slides and socks |
| Hats | Cap, Cap, backwards, Beanie, Bucket hat, Fedora, Cowboy hat, Beret, Headphones |
| Eyewear | Dark shades, Gold aviators, Round glasses, Clear frames, Shield shades |
| Neck | Thin gold chain, Cuban link, Iced-out chain, Chain and pendant, Pearls, Scarf |
| Wrist | Gold watch, Silver watch, Beaded bracelets, Gold cuff |
| Bags | Duffel, Backpack, Tote, Briefcase, Crossbody bag |
| Patterns | Pinstripe, Check, Camo, Floral, Leopard, Stripes |

### One-tap outfits

| Outfit | What is in it |
|---|---|
| Draft night | Suit jacket, Shirt and tie, Dress trousers, Dress shoes, Silver watch |
| Black tie | Tuxedo jacket, Shirt and bow tie, Dress trousers, Loafers, Gold watch |
| The boss | Double-breasted suit, Shirt and tie, Dress trousers, Dress shoes, Dark shades, Briefcase |
| Sunday best | Suit jacket, Turtleneck, Dress trousers, Loafers, Round glasses, Thin gold chain |
| Tunnel king | Biker jacket, Oversized tee, Ripped jeans, High-tops, Dark shades, Cuban link, Duffel |
| All denim | Denim jacket, T-shirt, Jeans, Work boots, Cap, Thin gold chain |
| Letterman | Varsity jacket, Hoodie, Jeans, High-tops, Headphones, Backpack |
| Cold front | Puffer, Hoodie, Cargo pants, Work boots, Beanie |
| Long coat | Overcoat, Turtleneck, Dress trousers, Chelsea boots, Clear frames, Scarf, Tote |
| Island time | Camp shirt, Shorts, Slides and socks, Bucket hat, Gold aviators, Pearls |
| Old school | Track jacket, T-shirt, Track pants, Sneakers, Bucket hat, Cuban link |
| Big money | Fur coat, Turtleneck, Dress trousers, Loafers, Fedora, Gold aviators, Iced-out chain, Gold watch |
| Off duty | Hoodie, Joggers, Sneakers, Headphones, Backpack |
| Rodeo | Denim jacket, Dress shirt, Jeans, Chelsea boots, Cowboy hat, Gold cuff |

## I. Teams

| Team | Conference | Colors |
|---|---|---|
| Bayport Gulls | East | #1687a7, #ffffff |
| Cinder City Blaze | East | #e4432d, #ffd54a |
| Northgate Yetis | East | #dfeaf2, #27496d |
| Dusty Mesa Scorpions | West | #c9822b, #2b1a12 |
| Lakemont Herons | East | #2c6e49, #f3efe0 |
| Neon Valley Vipers | West | #7b2d8b, #c9f24b |
| Palm Point Surge | West | #ff7fa8, #143642 |
| Redstone Comets | West | #26263a, #ff5d5d |
| Harlow Anchors | East | #1b3a5c, #f0e0c0 |
| Crystal Bay Narwhals | East | #8fd8e8, #1d3557 |
| Ironwood Lumberjacks | East | #8a2f2a, #f0e0c0 |
| Frostburg Owls | East | #5b6f8f, #ffffff |
| Vista Verde Matadors | West | #0f8a6a, #ffd54a |
| Magnolia Monarchs | West | #d4a017, #3a1d4d |
| Copper Ridge Prospectors | West | #b5562a, #ffffff |
| Starfall Pilots | West | #4a55c9, #ffffff |

### Nations

| Country | Strength |
|---|---|
| United States | 84 |
| France | 80 |
| Serbia | 79 |
| Nigeria | 76 |
| Canada | 79 |
| Australia | 77 |
| Brazil | 75 |
| Japan | 74 |
| Spain | 78 |
| Germany | 79 |

### Leagues around the world

| League | Level (pro is 1) |
|---|---|
| Dynasty pro league | 1 |
| Women's Pro League | 0.97 |
| National College Association | 0.8 |
| Development League | 0.82 |
| Continental First Division | 0.93 |
| Liga Iberia | 0.9 |
| Anatolian Super League | 0.87 |
| Dragon League | 0.85 |
| Southern Cross League | 0.84 |
| Pacific Pro League | 0.82 |
| Liga del Sur | 0.81 |
| Continental Second Division | 0.79 |
| Pan-African Premier | 0.79 |
| Island Championship | 0.74 |
| Independent circuit | 0.74 |
| International | 1 |

## J. Brands and bonus targets

| Brand | Kind | Fans needed | Base pay a game | Helps |
|---|---|---|---|---|
| Zephro Drift 1 | Shoe | 0 | $40 | Speed +3 |
| Brikk Tanker | Shoe | 1500 | $90 | Dunking +3 |
| Klowdstep Puff | Shoe | 5000 | $180 | 3-point shooting +3 |
| Oota Gold Label | Shoe | 14000 | $400 | Dribbling +3 |
| Wavvo Coconut Splash | Drink | 300 | $35 | Energy ×1.12 |
| Fizzquatch Berry Roar | Drink | 2500 | $110 | Energy ×1.2 |
| Juiceton Mango Punch | Drink | 8000 | $240 | Energy ×1.28 |

Hitting the bonus target doubles that game's pay. Targets: score 10 points, dish 3 assists, hit 2 threes, grab 4 rebounds, break someone's ankles, throw down a dunk, get a steal, win the game.

## K. The movement numbers

These live in `js/motion.js`. They decide how the game feels.

| Group | Name in the code | Value |
|---|---|---|
| Speeding up | acc.base | 5.2 |
| Speeding up | acc.spd | 0.055 |
| Speeding up | acc.hnd | 0.006 |
| Speeding up | acc.tall | 0.12 |
| Speeding up | acc.tired | 0.3 |
| Braking | brake.base | 8.4 |
| Braking | brake.spd | 0.02 |
| Braking | brake.str | 0.014 |
| Turning back | turn.at | 2.6 |
| Turning back | turn.dot | -0.15 |
| Turning back | turn.soft | 0.55 |
| Turning back | turn.lose | 0.5 |
| Turning back | turn.t | 0.17 |
| Turning back | turn.spd | 0.0009 |
| Turning back | turn.hnd | 0.0004 |
| Turning back | turn.gap | 0.42 |
| Tired legs, most that is lost | tired.from | 60 |
| Tired legs, most that is lost | tired.top | 0.15 |
| Tired legs, most that is lost | tired.move | 0.15 |
| Tired legs, most that is lost | tired.shot | 0.08 |
| Tired legs, most that is lost | tired.win | 0.1 |
| Tired legs, most that is lost | tired.hands | 0.07 |
| Tired legs, most that is lost | tired.con | 0.12 |
| Energy | run.cost | 11.5 |
| Energy | run.at | 5 |
| Energy | run.rest | 9 |
| Energy | run.ball | 5 |
| Energy | run.gas | 30 |
| Contact | body.size | 0.66 |
| Contact | body.str | 110 |
| Contact | body.inch | 0.012 |
| Contact | body.speed | 0.2 |
| Contact | body.down | 0.5 |
| Contact | body.screen | 0.1 |
| Contact | body.push | 3.4 |
| Contact | body.give | 16 |
| Contact | body.bump | 2.3 |
| Contact | body.gap | 0.5 |
| Being beaten | beat.base | 0.68 |
| Being beaten | beat.spd | 0.0028 |
| Being beaten | beat.def | 0.0012 |
| Being beaten | beat.chase | 0.6 |

The career numbers (trust, draft, injuries, press, ejections, retirement) are all in `js/balance.js`, and money is in `js/money.js`. Both are short and meant to be edited.
