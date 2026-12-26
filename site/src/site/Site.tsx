import { type ChangeEvent, type MouseEvent, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { Machine } from "../machines/Machine";
import type { Hourglass } from "../machines/rigs";
import type { Bulb, Envelope, Speaker } from "../machines/toys";
import { type Seat, Workshop } from "../machines/workshop";
import { Case } from "./Case";
import { ToyBox } from "./ToyBox";
import { CAPI, type Clip, ISRO, LAOS, LINKEDIN, LOOP, META, MODEL_PARTNERS, MUSE, MUSE_PARTNERS, PUMA, SCHUMI, YEARS } from "./content";
import { setSound } from "./sound";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const go = (id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  // the machine finishes its move first
  setTimeout(() => el.scrollIntoView({ behavior: calm() ? "auto" : "smooth" }), calm() ? 0 : 420);
};
const useReel = (clips: Clip[]) => {
  const [at, set] = useState(0);
  const next = useCallback(() => set((i) => (i + 1) % clips.length), [clips.length]);
  return { at, next, clips };
};

function Top() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.lights === "dark");
  const [loud, setLoud] = useState(false);
  const bulb = useRef<Seat>(null), speaker = useRef<Seat>(null);
  useEffect(() => {
    document.documentElement.dataset.lights = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#141317" : "#faf9fb");
    Workshop.shared.setDark(dark);
    if (bulb.current) { (bulb.current.rig as Bulb).lit = !dark; bulb.current.dirty = true; }
    try { localStorage.setItem("lights", dark ? "off" : "on"); } catch { /* private window */ }
  }, [dark]);
  useEffect(() => {
    setSound(loud);
    if (speaker.current) { (speaker.current.rig as Speaker).on = loud; speaker.current.rig.zoom.v += 0.3; Workshop.shared.wake(); }
  }, [loud]);
  return (
    <header className="top">
      <a className="name" href="#hello">Merin Mandanna</a>
      <nav aria-label="Page controls">
        <Machine name="bulb" seat={bulb} auto={false} className="tool" label={dark ? "Turn the lights on" : "Turn the lights off"} onPress={() => setDark((d) => !d)} />
        <Machine name="speaker" seat={speaker} auto={false} className="tool" label={loud ? "Turn sound off" : "Turn sound on"} onPress={() => setLoud((l) => !l)} />
        <Machine name="envelope" auto={false} className="tool" label="Say hi" onPress={() => go("hi")} />
      </nav>
    </header>
  );
}

const Jump = ({ name, to, label }: { name: string; to: string; label: string }) => (
  <span className={`inline i-${name}`}><Machine name={name} label={label} onPress={() => go(to)} /></span>
);

function Hello() {
  return (
    <section id="hello" className="hello">
      <h1>
        Hi, I’m <b>Merin</b>. I help companies build with <b>AI</b> at <Jump name="meta" to="ai" label="Meta, AI partnerships" />. Before that came{" "}
        <b>loud campaigns</b> at <Jump name="puma" to="puma" label="PUMA" />, <b>race-day social</b> for <Jump name="f1" to="loop" label="Formula 1 teams" /> teams,{" "}
        <b>retail puzzles</b> at <Jump name="ey" to="ey" label="EY" /> and <b>databases</b> at <Jump name="isro" to="isro" label="ISRO" />.
      </h1>
      <div className="start">
        <Machine name="arrow" label="Start" onPress={() => go("ai")} />
        <p>If you can see through it, you can press it.</p>
      </div>
    </section>
  );
}

function Ai() {
  const reel = useReel(META);
  return (
    <section id="ai" className="ai">
      <Machine name="meta" className="hero-toy" label="Meta. Show the next clip" onPress={reel.next} />
      <div className="words">
        <h2>Now I bring <b>Meta’s AI</b> to companies across India.</h2>
        <p>AI partnerships, Bengaluru, since July 2025. I sit between the people who build it and the people who sign for it, and move AI from a trial to something used every day: search, customer service, tools for staff.</p>
      </div>
      <Case {...reel} />
      <p className="big partners">
        The Meta Model API opened with eight partners: {MODEL_PARTNERS.slice(0, 6).map((n) => <span key={n}><b>{n}</b>, </span>)}
        <span className="inline i-fal"><Machine name="fal" label="fal" /></span> <b>fal</b> and <b>{MODEL_PARTNERS[6]}</b>.
      </p>
    </section>
  );
}

function Muse() {
  const reel = useReel(MUSE), schumi = useReel(SCHUMI);
  const [lit, setLit] = useState(0);
  const press = () => { setLit((n) => (n >= MUSE_PARTNERS.length ? 1 : n + 1)); };
  return (
    <section id="muse" className="muse">
      <div className="ring">
        <h2>On 15 December 2026, <b>Muse</b> landed in India with <b>19 partners</b>. Ring them.</h2>
        <Machine name="hand" className="hero-toy" label="Ring the next partner" onPress={press} />
      </div>
      <p className="names" aria-label="Launch partners">
        {MUSE_PARTNERS.map((n, i) => <span key={n} className={i < lit ? "on" : ""} data-last={i === lit - 1 || undefined}>{n}</span>)}
      </p>
      <Case {...reel} />
      <div className="schumi">
        <div className="words">
          <h2>I named my own Muse <b>Schumi</b>.</h2>
          <p>After Michael Schumacher, my favourite driver. It runs the errands. I get the Sunday race.</p>
          <Machine name="helmet" className="side-toy" label="Helmet. Show the next Schumacher clip" onPress={schumi.next} />
        </div>
        <Case {...schumi} />
      </div>
    </section>
  );
}

function Partner() {
  const reel = useReel(CAPI);
  const [hop, setHop] = useState(0);
  return (
    <section id="partner" className="partner">
      <Case {...reel} />
      <div className="words">
        <h2>
          My accounts were <span key={`f${hop}`} className={hop ? "falling go" : "falling"}>falling</span>. We got them{" "}
          <b key={`g${hop}`} className={hop ? "growing go" : "growing"}>growing</b> again.
        </h2>
        <p>Client partner at Meta, 2021 to 2025. My retail and eCommerce accounts went from a steep decline to steady double-digit growth. Part of that was a two-year push to get brands onto the Conversions API.</p>
      </div>
      <Machine name="caret" className="hero-toy" label="Push down, spring back. Show the next clip" onPress={() => { reel.next(); setHop((h) => h + 1); }} />
    </section>
  );
}

const PUMA_CLIPS = PUMA.flatMap((c, i) => c.clips.map((clip) => ({ clip, i })));
function Puma() {
  const [at, setAt] = useState(0);
  const now = PUMA_CLIPS[at].i, c = PUMA[now];
  const next = () => setAt((i) => (i + 1) % PUMA_CLIPS.length);
  return (
    <section id="puma" className="puma">
      <h2>Four times we made <b>PUMA</b> loud in India.</h2>
      <Machine name="puma" className="cat" label="PUMA. Show the next clip" onPress={next} />
      <div className="campaigns" role="group" aria-label="Campaigns">
        {PUMA.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={i === now} onClick={() => setAt(PUMA_CLIPS.findIndex((q) => q.i === i))}>{p.name}</button>
        ))}
      </div>
      <div className="words" aria-live="polite">
        <p className="big"><b>{c.name}, {c.year}.</b> {c.line}</p>
        <p>I joined as a retail analyst in 2014 and left in 2021 running digital and social, with a year and a half in Austria in between.</p>
        <Machine name="sneaker" className="side-toy" label="Sneaker" />
        <Machine name="play" className="side-toy" label="Play. Show the next clip" onPress={next} />
      </div>
      <Case clips={PUMA_CLIPS.map((p) => p.clip)} at={at} next={next} />
    </section>
  );
}

function Loop() {
  const reel = useReel(LOOP);
  return (
    <section id="loop" className="loop">
      <h2>Then <b>Salzburg</b>, posting for four race teams at once.</h2>
      <div className="paddock">
        <Machine name="ferrari" label="Ferrari" />
        <Machine name="mercedes" label="Mercedes" />
        <Machine name="bmw" label="BMW" />
        <Machine name="redbull" label="Red Bull Racing. Show the next clip" onPress={reel.next} />
        <Machine name="f1" label="Formula 1. Show the next clip" onPress={reel.next} />
      </div>
      <div className="words">
        <p className="big">At LOOP New Media I ran <b>@PUMAMotorsports</b> through Formula 1 and DTM seasons, April 2016 to August 2017.</p>
        <p>Also @puma, @pumasportstyle, PUMA’s hiring pages, and business posts for Red Bull Media House.</p>
      </div>
      <Case {...reel} />
    </section>
  );
}

function Early() {
  const reel = useReel(ISRO);
  return (
    <>
      <section id="ey" className="ey">
        <Machine name="ey" className="hero-toy" label="EY" />
        <div className="words">
          <h2>My first real job came with <b>a lot of questions</b>.</h2>
          <p>Consultant at EY in Bengaluru, 2013 to 2014, working with Titan, Purvankara and AB Mauri on retail, property and food.</p>
        </div>
      </section>
      <section id="isro" className="isro">
        <div className="words">
          <h2>And before any of it, a summer at the <b>space agency</b>.</h2>
          <p>In 2009 I was an engineering student at R.V. College, building databases at ISRO. No rockets were harmed.</p>
          <Case {...reel} />
        </div>
        <Machine name="isro" className="hero-toy" label="ISRO. Launch" />
      </section>
    </>
  );
}

function Years() {
  const glass = useRef<Seat>(null), list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    // the list follows the sand: one row for every slice that has fallen
    let raf = 0, on = false, was = -2;
    const tick = () => {
      raf = on ? requestAnimationFrame(tick) : 0;
      const run = (glass.current?.rig as Hourglass | undefined)?.run ?? 1, n = run < 0 ? -1 : Math.min(YEARS.length - 1, Math.floor(run * YEARS.length * 1.02));
      if (n === was) return;
      was = n;
      [...list.current!.children].forEach((li, i) => { (li as HTMLElement).dataset.on = i <= n ? "yes" : "no"; });
    };
    const o = new IntersectionObserver(([e]) => { on = e.isIntersecting && !calm(); if (on && !raf) raf = requestAnimationFrame(tick); });
    o.observe(list.current!);
    return () => { o.disconnect(); cancelAnimationFrame(raf); on = false; };
  }, []);
  return (
    <section id="years" className="years">
      <div className="glass">
        <h2>The whole story, in <b>six seconds</b> of sand.</h2>
        <Machine name="hourglass" className="hero-toy" seat={glass} label="Turn the hourglass over" />
      </div>
      <ol ref={list}>
        {YEARS.map(([y, where, what]) => <li key={y}><span>{y}</span><b>{where}</b><em>{what}</em></li>)}
      </ol>
    </section>
  );
}

function OffDuty() {
  const reel = useReel(LAOS);
  return (
    <section id="off" className="off">
      <h2 className="huge">
        Off duty: <b>Laos</b> <span className="inline i-plane"><Machine name="plane" label="Plane. Show the next Laos clip" onPress={reel.next} /></span> again, <b>pad thai</b>{" "}
        <span className="inline i-bowl"><Machine name="bowl" label="Pad thai" /></span> with opinions, and <b>spy thrillers</b>{" "}
        <span className="inline i-lens"><Machine name="lens" label="Magnifying glass" /></span> on the flight home.
      </h2>
      <Case {...reel} />
    </section>
  );
}

function Hi() {
  const env = useRef<Seat>(null), note = useRef<HTMLTextAreaElement>(null);
  const [state, setState] = useState<"" | "copied" | "manual">("");
  const open = (v: boolean) => {
    const r = env.current?.rig as Envelope | undefined;
    if (!r) return;
    if (v && !r.open) { r.open = true; r.release(); } else if (!v && r.open) { r.open = false; r.settle(); }
    Workshop.shared.wake();
  };
  const form = useRef<HTMLFormElement>(null), link = useRef<HTMLAnchorElement>(null);
  const draft = (k: string) => { try { return sessionStorage.getItem(`note-${k}`) || ""; } catch { return ""; } };
  const keep = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setState("");
    try { sessionStorage.setItem(`note-${e.target.name}`, e.target.value); } catch { /* private window */ }
  };
  /** a real link, because sandboxed pages refuse window.open; the click copies on the way out */
  const send = async (e: MouseEvent<HTMLAnchorElement>) => {
    const f = new FormData(form.current!), text = [String(f.get("note") || "").trim(), String(f.get("from") || "").trim()].filter(Boolean).join("\n\n");
    if (!text) { e.preventDefault(); note.current?.focus(); return; }
    open(false);
    try { await navigator.clipboard.writeText(text); setState("copied"); } catch { note.current?.select(); setState("manual"); }
  };
  return (
    <section id="hi" className="hi">
      <div className="words">
        <h2>Got an AI idea for India? Or just want to talk <b>F1 and sneakers</b>? Say <b>hi</b>.</h2>
        <Machine name="envelope" seat={env as RefObject<Seat | null>} className="hero-toy" label="Open the envelope and write" onPress={() => { open(true); setTimeout(() => note.current?.focus({ preventScroll: true }), 500); }} />
      </div>
      <form ref={form} onSubmit={(e) => { e.preventDefault(); link.current?.click(); }} onFocus={() => open(true)}>
        <label>Your note<textarea ref={note} id="note" name="note" rows={5} placeholder="Hi Merin," defaultValue={draft("note")} onChange={keep} /></label>
        <label>Your name<input id="from" name="from" autoComplete="name" defaultValue={draft("from")} onChange={keep} /></label>
        <a ref={link} className="key" href={LINKEDIN} target="_blank" rel="noopener noreferrer" onClick={send}>Copy it and open LinkedIn</a>
        <p role="status">
          {state === "copied" ? "Copied. Paste it into a LinkedIn message to Merin." : state === "manual" ? "Your note is selected. Copy it, then paste it into a LinkedIn message." : "Nothing is sent from this page. Your note goes from your clipboard to LinkedIn."}
        </p>
      </form>
    </section>
  );
}

export function Site() {
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)"), set = () => { Workshop.shared.calm = m.matches; Workshop.shared.wake(); };
    set(); m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);
  return (
    <>
      <Top />
      <main>
        <Hello /><Ai /><Muse /><Partner /><Puma /><Loop /><Early /><Years /><OffDuty /><Hi />
        <section id="box" className="box">
          <h2>Every machine on this page, on one table. <b>Throw them.</b></h2>
          <ToyBox />
        </section>
      </main>
      <footer>
        <p><b>Merin Mandanna</b>, Bengaluru</p>
        <p><a href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn</a></p>
        <p>Logos belong to their owners and are shown for work Merin did.</p>
      </footer>
    </>
  );
}
