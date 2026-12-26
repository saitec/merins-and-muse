import { type PointerEvent, useEffect, useRef } from "react";
import { Machine } from "../machines/Machine";
import { BOX } from "./content";

type Body = { el: HTMLElement; x: number; y: number; vx: number; vy: number; a: number; va: number; hx: number; hy: number; r: number; home: boolean };

/** Every machine on one table. Drag and throw them; the four arrows put everything back. */
export function ToyBox() {
  const table = useRef<HTMLDivElement>(null), bodies = useRef<Body[]>([]), raf = useRef(0);
  const drag = useRef<{ b: Body; id: number; px: number; py: number; t: number; far: number } | null>(null);

  useEffect(() => {
    const measure = () => {
      bodies.current = [...table.current!.querySelectorAll<HTMLElement>(".loose")].map((el) => {
        el.style.transform = "";
        return { el, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, home: false, hx: el.offsetLeft + el.offsetWidth / 2, hy: el.offsetTop + el.offsetHeight / 2, r: Math.min(el.offsetWidth, el.offsetHeight) * 0.46 };
      });
    };
    measure();
    let w = table.current!.offsetWidth;
    const o = new ResizeObserver(() => { const n = table.current!.offsetWidth; if (n !== w) { w = n; measure(); } });
    o.observe(table.current!);
    return () => { o.disconnect(); cancelAnimationFrame(raf.current); raf.current = 0; };
  }, []);

  const run = () => {
    if (raf.current) return;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.03) : 0.016;
      last = now;
      const W = table.current!.offsetWidth, H = table.current!.offsetHeight, list = bodies.current;
      let moving = !!drag.current;
      for (const b of list) {
        if (drag.current?.b === b) continue;
        if (b.home) { b.vx += (-b.x * 90 - b.vx * 13) * dt; b.vy += (-b.y * 90 - b.vy * 13) * dt; b.va += (-b.a * 90 - b.va * 13) * dt; }
        else { const f = Math.exp(-dt * 3.2); b.vx *= f; b.vy *= f; b.va *= f; }
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
        const cx = b.hx + b.x, cy = b.hy + b.y;
        if (cx < b.r) { b.x = b.r - b.hx; b.vx = Math.abs(b.vx) * 0.55; } else if (cx > W - b.r) { b.x = W - b.r - b.hx; b.vx = -Math.abs(b.vx) * 0.55; }
        if (cy < b.r) { b.y = b.r - b.hy; b.vy = Math.abs(b.vy) * 0.55; } else if (cy > H - b.r) { b.y = H - b.r - b.hy; b.vy = -Math.abs(b.vy) * 0.55; }
        if (b.home && Math.hypot(b.x, b.y) < 0.3 && Math.hypot(b.vx, b.vy) < 3) { b.x = b.y = b.a = b.vx = b.vy = b.va = 0; b.home = false; }
        if (b.home || Math.hypot(b.vx, b.vy) > 2 || Math.abs(b.va) > 0.02) moving = true;
      }
      // toys knock into each other
      if (!list.some((b) => b.home)) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const p = list[i], q = list[j], dx = q.hx + q.x - p.hx - p.x, dy = q.hy + q.y - p.hy - p.y, d = Math.hypot(dx, dy) || 1, over = (p.r + q.r) * 0.94 - d;
        if (over <= 0) continue;
        if (Math.hypot(p.vx, p.vy) + Math.hypot(q.vx, q.vy) < 1 && !drag.current) continue;
        const nx = dx / d, ny = dy / d, hold = drag.current?.b;
        const a = hold === p ? 0 : hold === q ? 1 : 0.5;
        p.x -= nx * over * a; p.y -= ny * over * a; q.x += nx * over * (1 - a); q.y += ny * over * (1 - a);
        const rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (rel < 0) { p.vx += rel * nx * 0.9; p.vy += rel * ny * 0.9; q.vx -= rel * nx * 0.9; q.vy -= rel * ny * 0.9; q.va -= rel * 0.002; p.va += rel * 0.002; }
      }
      for (const b of list) b.el.style.transform = b.x || b.y || b.a ? `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.a}rad)` : "";
      raf.current = moving ? requestAnimationFrame(tick) : 0;
    };
    raf.current = requestAnimationFrame(tick);
  };

  const find = (t: EventTarget) => bodies.current.find((b) => b.el === (t as HTMLElement).closest(".loose"));
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const b = find(e.target);
    if (b) drag.current = { b, id: e.pointerId, px: e.clientX, py: e.clientY, t: performance.now(), far: 0 };
  };
  const moveBy = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.px, dy = e.clientY - d.py, now = performance.now(), dt = Math.max(0.004, (now - d.t) / 1000);
    d.far += Math.hypot(dx, dy);
    if (d.far < 6) return;
    if (!table.current!.hasPointerCapture(e.pointerId)) { table.current!.setPointerCapture(e.pointerId); d.b.el.classList.add("held"); }
    d.b.x += dx; d.b.y += dy; d.b.home = false;
    d.b.vx = d.b.vx * 0.6 + (dx / dt) * 0.4; d.b.vy = d.b.vy * 0.6 + (dy / dt) * 0.4;
    d.b.a += (Math.max(-0.35, Math.min(0.35, d.b.vx * 0.00018)) - d.b.a) * 0.15; d.b.va = 0;
    d.px = e.clientX; d.py = e.clientY; d.t = now;
    run();
  };
  const upAt = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    d.b.el.classList.remove("held");
    if (d.far >= 6) {
      if (performance.now() - d.t > 90) d.b.vx = d.b.vy = 0;
      const v = Math.hypot(d.b.vx, d.b.vy), k = v > 2600 ? 2600 / v : 1;
      d.b.vx *= k; d.b.vy *= k; d.b.va = d.b.vx * 0.0012;
      run();
    }
  };
  const tidy = () => { for (const b of bodies.current) b.home = true; run(); };
  return (
    <div ref={table} className="table" onPointerDown={down} onPointerMove={moveBy} onPointerUp={upAt} onPointerCancel={upAt}>
      {BOX.map(([name, label]) => (
        <div key={name} className="spot">
          <Machine name={name} loose={name !== "move"} className={`loose toy-${name}`} label={name === "move" ? "Put every machine back" : `Play ${label}`} onPress={name === "move" ? tidy : undefined} />
        </div>
      ))}
    </div>
  );
}
