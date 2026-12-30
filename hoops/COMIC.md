# Comic scenes: how they are put together

On the court the game is low-poly 3D (`js/poly.js`). Off the court it is moving to an inked 2D comic. The press conference is the first scene: `js/comicpress.js`, built on `js/comic.js`. No image files are used. Everything is paths and flat color, so every player looks like their save and nothing extra is downloaded.

## A scene

A scene is a class that extends `Stage` and is handed to `cine()` like any other scene. The caption, choices, Skip, voices and tap-to-advance come with `cine()`.

```js
class LockerRoom extends Stage {
  constructor(o) { super(); this.me = new Figure(look, { team, face: 'tired' }); this.cast = [this.me, this.coach]; this.layers = [...]; this.still(); }
  still()  { this.stills = [this.wall = plate(1500, 850, (g, w, h) => { /* paint once */ })]; }
  layout() { this.frame(x0, y0, x1, y1, { l, t, r, b }); }  // which box of the picture fills which box of the screen
  level()  { return say.level(); }                          // the voice, for the mouths
  tick(dt) { }                                              // anything else that moves
}
```

| Part | Format |
|---|---|
| Layers | `this.layers`, back to front: `{ z, y?, draw(g, stage) }`. `z` is depth: 1 moves with the camera, `.8` is a far wall, `1.2` is the front row. `y` sets a different depth for up and down. `{ screen: 1 }` draws in screen pixels, for flashes and inset panels. |
| Units | 0,0 is the hollow of the seated player's neck. The head sits at y -128, the table edge at 280, hands near 306. |
| Still pictures | `plate(w, h, draw)` paints once to its own canvas. List them in `this.stills` so they are freed on the way out. |
| Cast | `this.cast[i]` moves its mouth when a line has `a: i`. |
| Lines | `{ a, w: name, k: job, t: text, f2: small print, f: s => s.answer('happy') }`. `f` runs when the line starts: use it to change pose, face or framing. |

## A person

`new Figure(look, options)`. `look` is the same object the 3D models use, straight from the save. Parts are painted in this order, each one recolored from the look:

1. back hair (afro, locs, braids, bun, long, wrap)
2. body: jersey with team name and number, or `fit`: `suit` (with `tie`), `warm`, `hoodie`, `polo`, `tee`
3. towel `tow`, lanyard `lan`
4. ears, head (`slim` for a narrower one), beard, eyes, brows, nose, mouth
5. front hair, 14 styles
6. cap, headband, goggles, glasses `specs`
7. arms: skin, sleeve, tattoo, wristband, or the coat's own sleeve

Each part goes through `cel(g, path, color, { sh, hi, dots })`: flat color, a hard cool shadow, a hard warm light, printed dots, then the ink line. `dusk()` and `glow()` make the shadow and light colors.

| Option | Choices |
|---|---|
| `face` | `calm`, `happy`, `locked`, `tired` (add `grin` for teeth) |
| `pose` | `rest`, `lean`, `gesture`, `point`, `mic`, `think`. A pose is where the two hands go, which hand shape, and how far to lean. Elbows are worked out. |
| `turn`, `gaze` | -1 to 1, left to right |
| `held` | a function that draws what is in the right hand |

Breathing, blinking, weight shifts and nods run by themselves. The mouth has three shapes: closed, open, wide. They follow the loudness of the recording. When there is no sound they run on a timer for as long as the line is up.

## Speed and memory

- 3D drawing stops while a comic scene is up, and picks up again afterwards.
- People move 12 times a second, like drawn animation. The camera moves at 30.
- If a phone falls behind, the picture gets a little softer until it keeps up.
- `Stage.exit()` removes the canvas and frees the still pictures. Paths are made once, never while drawing.

## The next four scenes

| Scene | New art | Already there |
|---|---|---|
| Locker room | stalls wall, bench, a standing lower body | coach in a suit, seated teammates, towels, all faces |
| Film session | dark room plate, screen glow as a front layer, a remote | seated figures, `lean` and `think`, coach with `point` |
| Team dinner | restaurant plate, food and glasses on the table, `fork` and `toast` poses | the table, three or four seated figures, hoodies and tees |
| Draft night | stage plate, card, a handshake pose, team caps | suits, caps, the inset panel, flashes, front row |

Run `node test/comic.js scene` and `node test/comic.js leak` after adding one.
