# 🔩 Merin's corner of the internet

Merin Mandanna's portfolio, where every logo is a small see-through machine.
Press one and it runs.

**Hosted version:** https://saitec.github.io/merins-and-muse/ · **Cloud artifact version:** https://claude.ai/artifact/LK5Yfc1NX2aFZ8x6ZpBoLA

![Going through the site](docs/film/tour.gif)

```
   ╭──────────╮      press       ╭──────────╮     let go      ╭──────────╮
   │  at rest │  ─────────────▶  │ winds up │  ────────────▶  │   fires  │──╮
   ╰──────────╯                  ╰──────────╯                 ╰──────────╯  │
        ▲                                                                   │
        ╰──────────────────────  overshoots, settles  ◀─────────────────────╯
```

---

## 📚 What's in here

| | Where | What it is |
|---|---|---|
| 🌐 | [`site/`](site) | The website: React, TypeScript, Vite. Nothing else. |
| 🏭 | [`forge/`](forge) | Makes the machines: logo outline → 3D model → Blender picture |
| 🧪 | [`tests/`](tests) | Uses the page like a person and checks 34 things |
| 🎬 | [`docs/film/`](docs/film) | Screen recordings, light and dark |
| 📸 | [`docs/screens/`](docs/screens) | Every section, light and dark, desktop and phone |
| 🔧 | [`docs/ADD-A-MACHINE.md`](docs/ADD-A-MACHINE.md) | How to build your own |

---

## 🚀 Run it

You need [Node](https://nodejs.org) 20 or newer.

```bash
cd site
npm install
npm run dev
```

Open the address it prints. To make the version you put online:

```bash
npm run build
```

The finished site lands in `site/dist`. It is plain files, so any web host will do.

### 🌍 Putting changes live

You don't have to do anything. Change a file in `site/` on the `main` branch and GitHub
rebuilds the page by itself in a minute or two. Watch it under the **Actions** tab.

If you fork this, turn it on once for your copy: enable workflows under the **Actions** tab,
then **Settings → Pages → Source → GitHub Actions**.
Your address will be `https://<your name>.github.io/<repository name>/`.

---

## ✍️ Change the words, clips or dates

Three files hold almost everything Merin might want to edit.

| To change | Open |
|---|---|
| 🎞️ Clips, captions, campaigns, partners, the year list, LinkedIn link | [`site/src/site/content.ts`](site/src/site/content.ts) |
| 💬 Headlines and paragraphs | [`site/src/site/Site.tsx`](site/src/site/Site.tsx) |
| 🎨 Colours, sizes, spacing | [`site/src/site/site.css`](site/src/site/site.css) |

**Add a clip.** Put `name.mp4` and a first-frame picture `name_poster.webp` in `site/public/evidence/`,
then add one line to a list in `content.ts`:

```ts
video("name", "What people are looking at", "Who made it", "YouTubeID", 42),
```

**Add a year.** One line in `YEARS`:

```ts
["2027", "Company", "What you did"],
```

> ⚠️ **Please check these facts against your own records, Merin.**
> They come from your public LinkedIn profile, your posts and news coverage: job titles and dates,
> the 52% rise for En Pointe, the awards for Suede Gully and Propah Lady, "steep decline to steady
> double-digit growth" for your Meta accounts, and the off-duty lines (Laos, pad thai, spy thrillers, F1).

---

## 🧰 The 24 machines

![Throwing them around](docs/film/table.gif)

```
┌─────────────┬──────────────────────────────────────────────────────────────┐
│ PUMA        │ Two cranks and a spring in the leg. Crouches, then leaps.    │
│ Meta        │ Three balls race round the loop.                             │
│ Ferrari     │ A gear and a crank lift the horse into a rear.               │
│ Mercedes    │ The star is a turbine on a bearing.                          │
│ BMW         │ The roundel spins like a propeller.                          │
│ Red Bull    │ Winds back, then charges the sun.                            │
│ Formula 1   │ Start lights and a piston.                                   │
│ EY          │ Three drawers in the E, a plunger in the Y, a beam above.    │
│ ISRO        │ The arrow lifts off and the solar panels open.               │
│ fal         │ An impeller in the middle of the mark.                       │
├─────────────┼──────────────────────────────────────────────────────────────┤
│ Bulb        │ Turns the lights of the whole site on and off.               │
│ Speaker     │ Turns sound on and off.                                      │
│ Envelope    │ Opens, and takes you to the note.                            │
│ Play button │ A tape deck. Runs the clips.                                 │
│ Sneaker     │ Coils in the sole.                                           │
│ Helmet      │ The visor is on a gear.                                      │
│ Plane       │ A rubber-band propeller.                                     │
│ Pad thai    │ The chopsticks pinch.                                        │
├─────────────┼──────────────────────────────────────────────────────────────┤
│ Arrow, hand, text caret, zoom lens, four-way move, hourglass               │
│             │ The six original see-through cursors.                        │
└─────────────┴──────────────────────────────────────────────────────────────┘
```

Some of them do a job as well:

- 👆 Machines in the first sentence take you to that part of the story.
- ☝️ The hand rings all 19 Muse partners, one press each.
- 🐆 The cat changes the campaign.
- ⏳ The sand lights up the years as it falls.
- ✥ On the table at the end, throw anything. The four arrows tidy up.

---

## 🌗 Light and dark

Light is the default. The bulb switches it, and the page remembers.

| Light | Dark |
|---|---|
| ![](docs/screens/light-hello.jpg) | ![](docs/screens/dark-hello.jpg) |
| ![](docs/screens/light-puma.jpg) | ![](docs/screens/dark-puma.jpg) |
| ![](docs/screens/light-salzburg.jpg) | ![](docs/screens/dark-salzburg.jpg) |
| ![](docs/screens/light-isro.jpg) | ![](docs/screens/dark-isro.jpg) |
| ![](docs/screens/light-years.jpg) | ![](docs/screens/dark-years.jpg) |
| ![](docs/screens/light-hi.jpg) | ![](docs/screens/dark-hi.jpg) |

Dark uses the same pictures. A small program on the graphics card darkens them, keeps the plastic
glowing and turns the shadow into coloured light.

### 📱 On a phone

| | | |
|---|---|---|
| ![](docs/screens/light-phone-hello.jpg) | ![](docs/screens/dark-phone-salzburg.jpg) | ![](docs/screens/light-phone-table.jpg) |

---

## 🧠 How it works

```
   forge/                                     site/
   ──────                                     ─────
   logo.svg                                   Machine.tsx     a button shaped like the logo
      │  shape.py, toys.py                         │
      ▼                                            ▼
   3D plastic shell + moving parts            Workshop        one hidden canvas draws every
      │  render.py (Blender)                       │          machine that is awake
      ▼                                            ▼
   shell, each part, shadow, masks            Rig (toys.ts)   springs decide where parts sit
      │  pack.py                                   │
      ▼                                            ▼
   puma.webp + sheets.json  ─────────────▶    shaders.ts      stacks shell, parts, shadow
```

1. **The pictures are real renders.** Each logo's exact outline becomes a hollow plastic shell. Blender
   photographs the shell, every moving part and the shadow separately.
2. **The motion is live.** Every part hangs on a spring, worked out 240 times a second. Nothing is a
   recorded animation, so you can interrupt it whenever you like.
3. **It stays light.** One shared canvas, however many machines are on the page. A machine at rest costs
   nothing. Pictures load just before you reach them.
4. **It falls back politely.** No WebGL, or the graphics card gives up? Still pictures take over and every
   button keeps working. With "reduce motion" on, nothing moves unless you press it.

| File | Job |
|---|---|
| [`machines/math.ts`](site/src/machines/math.ts) | Springs, turns and stretches |
| [`machines/rigs.ts`](site/src/machines/rigs.ts) | The six original cursors |
| [`machines/toys.ts`](site/src/machines/toys.ts) | Merin's 18 machines |
| [`machines/shaders.ts`](site/src/machines/shaders.ts) | How a machine is lit, in both modes |
| [`machines/workshop.ts`](site/src/machines/workshop.ts) | The shared canvas, loading, and whose turn it is |
| [`site/ToyBox.tsx`](site/src/site/ToyBox.tsx) | Throwing and bumping on the table |

---

## 🧪 Check it still works

You need Python with [uv](https://docs.astral.sh/uv/). Build first, then serve it:

```bash
cd site && npm run build && python3 -m http.server 5191 -d dist
```

In another window:

```bash
uv run --no-project --with playwright playwright install chromium
```

```bash
uv run --no-project --with playwright python tests/use.py
```

It presses, drags, types, scrolls, unplugs the graphics card and tries five screen sizes. The last line
should say `failed: 0`. On an M3 Pro a long scroll ran at a typical 17 ms a frame.

---

## 📝 Good to know

- The note at the end sends nothing. It copies what you wrote and opens LinkedIn.
- Clips play silently and link to where they came from.
- The page stores two things in the visitor's own browser: lights on or off, and an unfinished note.
- Company logos belong to those companies.

**Guides:** [How to change something](CONTRIBUTING.md) · [notes for agents](AGENTS.md) · [whose work we use](THIRD-PARTY.md)
