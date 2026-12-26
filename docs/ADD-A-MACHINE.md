# 🔧 Add a machine

From an outline to something you can press. Allow an evening for the first one.

```
 1 outline ──▶ 2 model ──▶ 3 picture ──▶ 4 pack ──▶ 5 motion ──▶ 6 place it
   .svg         toys.py      Blender       pack.py     toys.ts      Site.tsx
```

You need [Blender](https://www.blender.org), [uv](https://docs.astral.sh/uv/) and Node.
Everything below runs inside `forge/`. Each machine lives in a 512 × 512 square, with 0,0 at the top left.

---

## 1️⃣ Outline

Save the logo as `forge/logos/acme.svg`. Use the official file. One closed shape works best.

## 2️⃣ Model

Add a function to `forge/toys.py`. This one is a plastic shell with a spring inside:

```python
def acme():
    t = Toy('acme')
    P = soften(fit(logo('acme'), w=440, c=(256, 256)), 1.2, 1.2)   # the exact outline, corners eased
    t.shell(P, [.85, .10, .12])                                      # the plastic and its colour
    t.screws((120, 256), (392, 256))                                 # fixed, part of the shell picture
    t.add(spring((200, 256), (312, 256), 12, 2.2, 8, 16), STEEL, 'p:coil')   # 'p:' means it can move
    t.save()
```

| Word | Makes |
|---|---|
| `shell` | A hollow plastic case with a ledge and a floor |
| `plate`, `disc`, `ring`, `bar`, `gear` | Flat parts and the shapes to cut them from |
| `rod`, `spring`, `tube`, `ball`, `lathe`, `screw` | Hardware |
| `STEEL`, `WHITE`, `spun(x, y)` | What it's made of |

A name like `'p:coil'` gives that part its own picture. `'fix'` bakes it into the shell.

```bash
bash t.sh acme
```

> 🪤 Don't store your own values in `t.info` under `cx`, `cy` or `span`. Those move the camera.

## 3️⃣ Picture

A rough one first. It takes under a minute:

```bash
CPU=1 bash r.sh out/acme 16 body,parts,shadow,mask
```

Look at `out/acme/l_body.png`. When you like it, use 128 instead of 16. Leave out `CPU=1` to use the
graphics card, which is faster. If a mask comes out as a plain box, the card ran out of memory: go back to `CPU=1`.

## 4️⃣ Pack

```bash
bash p.sh acme
```

This writes three pictures to `site/public/machines/` (full, small, still) and adds the part positions to `sheets.json`.

## 5️⃣ Motion

Add a class to `site/src/machines/toys.ts` and list it in `TOYS` at the bottom of that file:

```ts
class Acme extends Toy {
  readonly sheet = "acme";
  private squash = this.add(0, 260, 9);   // where it starts, stiffness, how quickly it calms down
  press() { super.press(); this.squash.target = 0.3; this.y.target = 8; }
  release() { super.release(); this.squash.target = 0; this.y.target = 0; this.y.v = -500; }
  paint(p: Painter) {
    p.body();
    p.piece("coil", { at: scale([200, 256], 1 - this.squash.x, 1), shadow: { x: 3, y: 4, a: 0.3 } });
  }
}
```

The feel comes from four beats. Keep all four:

```
   wind up against the move  ▸  let go  ▸  overshoot  ▸  settle
```

`press` sets where the springs want to go. `release` lets go and gives a kick with `.v` (speed).

## 6️⃣ Place it

```tsx
<Machine name="acme" label="Run the Acme machine" size={{ width: 320 }} />
```

To put it on the table at the end, add `["acme", "Acme"]` to `BOX` in `content.ts`.

---

## 🩺 If something looks wrong

| You see | Try |
|---|---|
| A black or white square | A render failed. Run step 3 again with `CPU=1`. |
| A moving part leaves a hole behind | It was added as `'fix'`. Use `'p:name'`. |
| A part drifts off its pin | The point in `scale` or `rotate` must match the point in `toys.py`. |
| It never stops moving | Raise the third number in `this.add`. |
| Only a still picture shows | Open the page with `?probe` and look at `workshop.broken` in the console. |
