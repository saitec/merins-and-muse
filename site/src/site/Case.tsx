import { useEffect, useRef, useState } from "react";
import type { Clip } from "./content";

const base = (import.meta.env.BASE_URL || "./").replace(/\/?$/, "/");
const url = (f: string) => `${base}evidence/${f}`;

function Reel({ clip, on }: { clip: Clip; on: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (on) v.play().catch(() => {}); else v.pause();
  }, [on]);
  if (clip.kind === "image") return <img src={url(`${clip.file}.webp`)} alt="" decoding="async" />;
  return <video ref={ref} src={on ? url(`${clip.file}.mp4`) : undefined} poster={url(`${clip.file}_poster.webp`)} muted loop playsInline preload="none" />;
}

/** A clear plastic viewer. Each press pushes the next real clip or page through it. */
export function Case({ clips, at, next }: { clips: Clip[]; at: number; next: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [pair, setPair] = useState<{ now: number; was: number | null }>({ now: at, was: null });
  if (pair.now !== at) setPair({ now: at, was: pair.now });
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.2 });
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  const calm = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clip = clips[at % clips.length], old = pair.was === null ? null : clips[pair.was % clips.length];
  return (
    <figure className="case">
      <div ref={box} className="case-frame">
        <button type="button" className="case-window" onClick={next} aria-label={clips.length > 1 ? `Next clip. Now showing: ${clip.caption}` : clip.caption}>
          {old && old !== clip && <span key={`o${at}`} className="slide out" aria-hidden><Reel clip={old} on={false} /></span>}
          <span key={`n${at}`} className={`slide ${old && old !== clip ? "in" : ""}`}><Reel clip={clip} on={seen && !calm} /></span>
        </button>
        <img className="case-shell" src={`${base}machines/case.webp`} alt="" draggable={false} loading="lazy" />
      </div>
      <figcaption>
        <span>{clip.caption}</span> <a href={clip.href} target="_blank" rel="noreferrer">{clip.source}</a>
      </figcaption>
    </figure>
  );
}
