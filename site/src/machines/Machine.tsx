import { type CSSProperties, type RefObject, useEffect, useImperativeHandle, useRef, useState } from "react";
import { pressSound, releaseSound } from "../site/sound";
import { SPAN, Seat, Workshop, boundsOf, originOf } from "./workshop";

const base = (import.meta.env.BASE_URL || "./").replace(/\/?$/, "/");
/** Each cursor toy also shows the real cursor it stands for. */
const CURSOR: Record<string, string> = { arrow: "default", caret: "text", lens: "zoom-in", move: "move", hourglass: "wait" };

export type MachineProps = {
  name: string;
  label: string;
  /** any css width or height; the other follows from the shape */
  size?: CSSProperties;
  onPress?: () => void;
  /** takes its turn to play while on screen */
  auto?: boolean;
  seat?: RefObject<Seat | null>;
  className?: string;
  loose?: boolean;
};

export function Machine({ name, label, size, onPress, auto = true, seat: out, className = "", loose = false }: MachineProps) {
  const button = useRef<HTMLButtonElement>(null), box = useRef<HTMLSpanElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const seat = useRef<Seat | null>(null);
  const [live, setLive] = useState(false);
  const [x0, y0, x1, y1] = boundsOf(name), [ox, oy] = originOf(name), w = x1 - x0, h = y1 - y0;
  useImperativeHandle(out, () => seat.current!, []);

  useEffect(() => {
    const shop = Workshop.shared, s = (seat.current = new Seat(name, canvas.current!, auto, setLive));
    if (out) out.current = s;
    const drop = shop.add(s), el = box.current!;
    const fit = () => { s.fit(el.offsetWidth); shop.wake(); };
    const size = new ResizeObserver(fit);
    size.observe(el); fit();
    const near = new IntersectionObserver(([e]) => { s.near = e.isIntersecting; shop.wake(); }, { rootMargin: "700px 0px" });
    const seen = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; shop.wake(); }, { rootMargin: "40px 0px" });
    near.observe(el); seen.observe(el);
    return () => { drop(); size.disconnect(); near.disconnect(); seen.disconnect(); seat.current = null; };
  }, [name]);

  const wake = () => Workshop.shared.wake();
  const up = () => { const s = seat.current; if (s?.rig.held) { s.rig.release(); Workshop.shared.played(s); releaseSound(name); wake(); } };
  return (
    <button
      ref={button} type="button" aria-label={label} data-machine={name} data-live={live || undefined}
      className={`machine ${className}`}
      style={{ aspectRatio: `${w} / ${h}`, cursor: loose ? "grab" : CURSOR[name] ?? "pointer", ...size }}
      onPointerEnter={(e) => { const s = seat.current; if (s && e.pointerType !== "touch") { s.rig.hover = true; wake(); } }}
      onPointerMove={(e) => { const s = seat.current; if (s) { const r = box.current!.getBoundingClientRect(); s.aim(e.clientX - r.left, e.clientY - r.top, r.width); } }}
      onPointerLeave={() => { const s = seat.current; if (s) { s.rig.hover = false; s.dirty = true; up(); wake(); } }}
      onPointerDown={(e) => { if (e.button === 0) { seat.current?.rig.press(); pressSound(name); wake(); } }}
      onPointerUp={up} onPointerCancel={up}
      onClick={(e) => {
        if (e.detail === 0) { const s = seat.current; if (s) { s.rig.play(); Workshop.shared.played(s); pressSound(name); wake(); } }
        onPress?.();
      }}
    >
      <span ref={box} className="machine-box" style={{ width: `${(SPAN / w) * 100}%`, height: `${(SPAN / h) * 100}%`, left: `${((ox - x0) / w) * 100}%`, top: `${((oy - y0) / h) * 100}%` }}>
        <img src={`${base}machines/${name}.still.webp`} alt="" loading="lazy" decoding="async" draggable={false} />
        <canvas ref={canvas} aria-hidden width={8} height={8} />
      </span>
    </button>
  );
}
