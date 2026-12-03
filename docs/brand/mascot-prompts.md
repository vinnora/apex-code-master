# Orbi, the Vinnora pangolin: prompt pack for Apex Code Master

**Orbi** is Vinnora's mascot: a pangolin that curls into an orb (our loading spinner) and echoes the Wild Orbit identity. Use the name in UI copy, alt text and file names.

Use these to generate every mascot pose the app needs. Each prompt is **Character lock + Output spec + one Pose**.

**Always attach** `Vinnora Pangolin Mascot Model Sheet.png` (and the front view crop) as the reference image, so every pose is the same character. If your tool supports a seed or "character reference" strength, keep it the same for the whole set.

---

## 1. Character lock (paste first, every time)

```
A cute 3D chibi pangolin mascot for the brand Vinnora, rendered like a premium soft-vinyl / clay toy, Pixar-quality.
Body, head top, back, arms and tail are covered in overlapping leaf-shaped scales alternating Vinnora Orange (#F36B21) and Midnight Navy (#17243A); each scale has a faint leaf-vein texture and a soft satin sheen.
Face, muzzle, belly and inner ears are warm cream (#FAF8F5 to #FFF0E5) with soft segmented belly plates.
Large glossy dark-brown eyes with two white highlights, small rounded dark-brown nose, gentle friendly smile, very light peach blush on the cheeks.
Small rounded ears. Short rounded brown claws on paws and feet (never sharp).
Thick tapering tail covered in the same scales, curling up behind the body.
Chibi proportions: head about 40% of total height, small round body, short stubby limbs.
Soft studio lighting from the top-left, subtle ambient occlusion, one soft contact shadow under the feet.
Match the attached model sheet exactly: same face, same scale pattern, same colours.
```

## 2. Output spec (paste after the lock)

```
Full body, centred, the whole character visible with even margin on all sides.
Square 1:1, 2048 x 2048.
Plain flat background in #FAF8F5 with nothing else in it (it will be cut out), or transparent PNG if supported.
No text, no letters, no numbers, no logos, no watermark, no other characters.
```

## 3. Negative prompt (if your tool has one)

```
realistic fur, realistic animal, scary, sharp teeth, sharp claws, extra limbs, extra fingers, different colours, green or red scales, gradient background, scenery, text, letters, numbers, logo, watermark, brand logos, cloud company logos, blurry, low detail
```

---

## 4. Poses

`Exists` means you already have a usable image in Downloads. Re-generate it only if it no longer matches the model sheet.

### A. Code workspace: the core moments

| File name | Where it shows | Pose prompt (add after lock + spec) |
|---|---|---|
| `idle-wave` | Home hero, first visit | `Standing, waving hello with the right paw raised high, big happy smile, tail curled up behind. A thin navy orbit ring with one small orange dot circles the character at waist height.` *(Exists: "Cheerful Pangolin Orbit Greeting")* |
| `thinking` | Empty editor, before first run | `Standing, one paw on chin, eyes looking up and to the side, small thoughtful smile, tail relaxed.` *(Exists: "Thoughtful Orange and Navy Pangolin")* |
| `curl-ball` | **Compiling / loading spinner** | `Side view, the pangolin fully curled into a perfect round ball, only the overlapping orange and navy scales visible, scales arranged in a clean spiral like a rolled-up pangolin, tail wrapped around the outside, no face visible.` |
| `curl-peek` | Loading takes long (after 3 s) | `Curled into a ball but peeking out: just the eyes and nose visible between the scales, curious expression.` |
| `running-tests` | Tests running | `Sitting at a small rounded navy laptop, typing with both paws, focused happy expression, tip of tongue showing, tail swaying.` *(Exists: "Cheerful Pangolin with Laptop")* |
| `success-jump` | **All tests passed** | `Jumping in the air with both arms up, eyes squeezed shut with joy, mouth open laughing, tail flicked up, small orange and navy leaf-scales floating around like confetti.` *(Exists: "Joyful Jumping Pangolin Mascot")* |
| `partial-pass` | Some tests passed | `Standing, one paw giving a thumbs up, the other paw scratching the back of the head, sheepish lopsided smile, one eyebrow raised.` |
| `tests-failed` | Tests failed | `Leaning forward holding a large magnifying glass, examining a tiny friendly cartoon beetle sitting on a paper scroll, curious and determined expression, not sad.` |
| `compile-error` | Compile error | `Standing, holding an unrolled paper scroll with one wavy red underline on it, the other paw holding a pencil to the chin, concentrating, eyebrows slightly furrowed.` |
| `exception` | Runtime exception | `Startled, eyes wide, scales slightly puffed out, a small comic puff of grey smoke rising from a tiny navy laptop in front of it, hands up in surprise, still cute and funny.` |
| `governor-limit` | Governor limit hit | `Straining to hold up a tall wobbly stack of plain cardboard boxes above its head, one sweat drop on the forehead, determined grin, knees slightly bent.` |
| `timeout` | Run timed out | `Sitting and holding a large orange hourglass, a small patient yawn, eyes half closed.` |

### B. Learner journey

| File name | Where it shows | Pose prompt |
|---|---|---|
| `install-app` | "Install the app in your org" step | `Carrying a neat cardboard parcel tied with an orange ribbon in both arms, walking forward, cheerful.` |
| `connect-org` | "Connect your org" step | `Holding a glowing round plug on a navy cable, plugging it into a soft white puffy cloud shape that floats beside it, excited smile. The cloud is plain white with no symbols.` |
| `connected` | "Org connected" toast | `Giving a big thumbs up with both paws, winking, proud smile.` *(Exists: "Winking Pangolin Orbit Mascot")* |
| `stage-unlocked` | New stage unlocked | `Turning a large golden key in a big round padlock that is popping open with a few small sparkles, delighted expression.` |
| `stage-locked` | Locked stage card | `Sitting calmly next to a closed navy padlock, pointing back over its shoulder with one paw, friendly encouraging smile.` |
| `hint` | Hint button / tips | `Standing, pointing straight up with one paw, a small glowing warm lightbulb floating above the paw, bright idea expression.` *(Exists: "Cheerful Pangolin Mascot Pointing Upwards")* |
| `level-complete` | Level finished | `Holding a shiny golden trophy cup above the head with both paws, eyes closed in pride, orange and navy leaf-scale confetti around.` |
| `streak` | Daily streak | `Holding a small lit clay diya lamp in both paws, warm glow on the face, proud gentle smile.` |
| `daily-challenge` | Problem of the day | `Holding up one large blank calendar page with both paws, excited, tail up.` |
| `leaderboard` | Leaderboard top | `Standing on the top step of a three-step navy podium, arms raised, a small orange medal on a ribbon around the neck.` |
| `empty-state` | No results / nothing yet | `Peeking out from inside an open empty cardboard box, only the head and paws on the rim visible, curious.` |
| `not-found` | 404 page | `Holding a blank white sign board with both paws, slightly confused head tilt.` *(Exists: "Cheerful Pangolin Holding Blank Sign". The app writes "404" on the sign in HTML.)* |
| `rate-limited` | Too many runs | `Sitting cross-legged, relaxed, sipping from a small cup of steaming chai, eyes closed contentedly.` |
| `goodbye` | Disconnect / session ended | `Waving goodbye with a small navy backpack on, turning slightly away, warm smile.` |
| `maintenance` | Site maintenance | `Wearing a small orange hard hat, holding a big wrench, thumbs up.` *(Exists: "Pangolin Maintenance Crew")* |
| `sleeping` | Offline / late night | `Loosely curled up asleep on the side, eyes closed, tiny smile, three small floating bubbles above the head.` |

### C. One mascot per level (level cards and level pages)

| File name | Pose prompt |
|---|---|
| `level-beginner` | `Sitting and reading a small open book with an orange cover, a tiny sapling in a clay pot beside it, curious happy face.` |
| `level-intermediate` | `Wearing small navy headphones, typing on a rounded laptop, confident smile.` |
| `level-master` | `Standing tall and confident on a smooth rock, a short navy cape flowing behind, one fist on the hip, the other paw raised, determined smile.` |

### D. Expression sheet (for small avatars in result messages)

```
Head and shoulders only, 8 expressions of the same character in a neat 4 x 2 grid on a plain #FAF8F5 background, equal spacing, each facing the viewer:
1 happy smile, 2 wink, 3 surprised, 4 thinking, 5 determined, 6 sad but hopeful, 7 laughing, 8 sleepy.
No text, no labels, no borders.
```

---

## 5. After generating

1. Remove the background (transparent PNG).
2. Export each pose at **512 px** (in-page) and **256 px** (toasts), named as in the tables, for example `success-jump-512.png`.
3. Put them in `public/brand/mascot/`.
4. Keep the originals at 2048 px somewhere safe.

The animation (bounce, curl-spin, confetti) is done in the website code, not in the image, so plain stills are enough.
