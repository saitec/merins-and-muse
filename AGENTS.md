# For agents

Merin Mandanna's portfolio. React, TypeScript and Vite in `site/`, and nothing else.

```bash
cd site && npm ci && npm run build
```

## Where things are

- `site/src/site/content.ts`: clips, captions, campaigns, partners, years. `Site.tsx`: the words. `site.css`: the looks.
- `site/src/machines/`: `math.ts` springs, `toys.ts` how each machine moves, `workshop.ts` the one shared canvas, `shaders.ts` light.
- `forge/`: logo to model to picture, with Blender. `docs/ADD-A-MACHINE.md` walks through it.
- `tests/use.py`: uses the page like a person.

## Rules

1. The page is about a real person. Never add a job, date, number or quote that Merin hasn't confirmed or that has no public source.
2. A logo keeps its exact outline.
3. One shared canvas. A machine at rest costs nothing.
4. No WebGL means still pictures and working buttons. Less motion means nothing moves until pressed.
5. Every clip keeps its maker's name and its link.
6. The note at the end sends nothing, and says so.

## Check it

```bash
cd site && npm run build && python3 -m http.server 5191 -d dist
```

```bash
uv run --no-project --with playwright python tests/use.py
```

## Done means

The last line says `failed: 0`, and you looked at it in light and dark, on a laptop and a phone. A push to `main` that touches `site/` goes live. That workflow builds but **doesn't run the test**, so run it yourself.
