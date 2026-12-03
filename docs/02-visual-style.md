# 02 · Visual style: "Glass Atlas"

Match `reference/screenshots/*.png` and `reference/mockup-Main.dc.html` (the approved mockup). When in doubt, copy the values from the mockup.

## Mood

Dark ocean, translucent low-poly hex land, glowing light beams on the player groups. Cartoon-like, not cute: disasters are serious (roofs torn off, trees flattened, fields of dust, boats of families leaving).

## Tokens (`css/base.css`)

```css
:root{
  --bg:#061020;            /* page behind the canvas */
  --panel:rgba(7,22,40,.64);
  --panel-line:rgba(110,231,220,.20);
  --text:#e6f6f4;
  --muted:#8fb3b8;
  --accent:#5eead4;        /* teal: selected, good */
  --warn:#fbbf24;          /* amber: primary button, current phase */
  --bad:#fb7185;           /* red: bad effect, gap */
  --alarm:#ef4444;         /* wildcard */
  --radius:14px;
  --blur:14px;
}
```

- Panels: `background: var(--panel); border:1px solid var(--panel-line); border-radius:14px; backdrop-filter: blur(14px); box-shadow:0 10px 40px rgba(0,0,0,.35)`.
- Fonts: **Space Grotesk 600** for headings and numbers, **Inter 400/600** for body. Body 14–15 px; small terms 11.5–12 px; headings 20–30 px.
- Role colours: pac `#4fd1c5`, car `#f6ad55`, ind `#63b3ed`, sth `#f687b3`, nth `#b794f4`, mdb `#68d391`, risk `#fc8181`, un `#faf089`.
- Role icons: 24×24 stroke SVG paths in `content/roles.json → icon` (stroke 1.6, round caps), drawn in a 36 px rounded square tinted with the role colour.
- Primary button: amber fill `#fbbf24`, dark text. Secondary: outline teal.
- Effect pills: green-tinted for good (`g:1`), red-tinted for bad (`g:0`), always with ↑/↓ arrows.

## Layout (1440×900)

- Full-screen WebGL canvas behind everything.
- Header row (top 18 px): logo card · round pills · timer card · "How to play" · "Insights · the real research behind it".
- Phase strip under the round pills: 4 pills (Climate News 0:08 · Deal window 1:30 · Decide 0:40 · Impact + debrief 0:40), current one amber.
- Left column (24 px, 296 px wide): **You play** card (role, goal, 2 personal meters, Change role) and **AI players** list.
- Right column (296 px): **Where is 2040 heading?** future map, **World meters**, **Island gap**.
- Bottom centre: clip strip (REC CLIP badge, place, metaphor line, real-world term, clip buttons) and decision tray (round title, 3 decision cards, Lock-in button).
- Map area between the columns stays clear so the disaster is visible.

## 3D world: `src/engine/hexworld.js` (finished)

```js
const world = HexWorld.create(canvas, {
  style: 'glass',          // the approved look
  clip: 'tour',            // starting clip
  maxDpr: 1.5,
  onStatus: s => {}        // {id,label,where,status,term} — status is the metaphor, term the real-world term
});
world.setClip('typhoon');  // 'tour' | 'typhoon' | 'drought' | 'sea' (Flood) | 'landslide' | 'move'
world.destroy();
```

- Flat (not globe) hex map of the world, centred on the Indian/Pacific Ocean, with fictional close-up islands at real places (Fiji, Madagascar, Maldives, Tuvalu).
- Light beams mark the 8 player groups (tall, wide, pulsing).
- Clips (each a few KB of keyframes): typhoon with heavy rain, roofs blown off and trees collapsing; drought with crops wilting and a lake drying; flood over an atoll (water to mid-house); landslide on a Fiji hillside; displacement with boats full of people.
- `onStatus` fires when a clip's caption changes: use `status` as the big line and `term` as the small "Real-world term" line in the clip strip.

## Motion

- Map dot moves with a 600 ms ease; trail draws in.
- Mara card fades/slides up 200 ms.
- Wildcard: red frame pulse 0.9 s, hazard stripes scroll, card shakes twice on entry, countdown ring empties over 20 s.
- `prefers-reduced-motion`: no shake, no stripe scroll, no camera fly (cut instead).
