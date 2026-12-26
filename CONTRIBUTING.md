# Changing something

## A word, a date or a caption

1. Open [`site/src/site/content.ts`](site/src/site/content.ts) for clips, captions and years, or [`site/src/site/Site.tsx`](site/src/site/Site.tsx) for headlines and paragraphs.
2. Press the pencil. Change only what's between the quote marks.
3. Commit. It's live in a minute or two.

If Merin says something is wrong, it's wrong. Fix it first and tidy later.

## Anything bigger

You need Node 20 or newer.

```bash
cd site && npm install
```

```bash
npm run dev
```

| I want to | Go to |
|---|---|
| Add a clip or a year | "Change the words" in the [README](README.md) |
| Add a machine | [docs/ADD-A-MACHINE.md](docs/ADD-A-MACHINE.md) |
| Change how one moves | `site/src/machines/toys.ts` |
| Change colours | `site/src/site/site.css` |

Before you push, run the check in the README, "Check it still works". It should end with `failed: 0`.

## If a bad version goes live

`git revert <commit>` and push. The old version comes back the same way the bad one arrived.

## You see this, do that

| You see | Do |
|---|---|
| The Actions tab is red | Usually a missing comma or quote in `content.ts`. The old page stays up |
| Nothing deployed | Only changes inside `site/` deploy |
| A clip shows a blank box | It needs its `_poster.webp` too |
