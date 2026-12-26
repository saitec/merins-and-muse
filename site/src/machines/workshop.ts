import { Program, loadTexture } from "./gl";
import { type Affine, ID, type Rect, type Vec2, bounds, invert, move, mul } from "./math";
import { CURSORS, LOOP, type Painter, type Part, type Rig, type SandState } from "./rigs";
import { QUAD_VS, SAND_FS, SHADOW_FS, SPRITE_FS } from "./shaders";
import SHEETS from "./sheets.json";
import { TOYS } from "./toys";

/* The original stage painted six toys on one full-page canvas. This page scrolls and has two dozen of them,
   so one hidden WebGL canvas paints every toy that is on screen and moving, and each toy keeps its own small
   canvas in the page. They scroll with the text, and a toy at rest costs nothing. */

type Sprite = [number, number, number, number, number, number];
type Sheet = { size: number[]; sprites: Record<string, number[]>; bounds: number[]; solo: string[] };
const sheets = SHEETS as unknown as Record<string, Sheet>;

const FILES = ["body", "parts", "mask", "mask2", "shadow"] as const;
const BODY = 0, PARTS = 1, MASK = 2, MASK2 = 3, SHADOW = 4, OWN = 5;
const STEP = 1 / 240;
/** Seconds everything stands still before the first toy plays. */
const HOLD = 1;
/** A toy's canvas is its 512 cell plus room for its shadow, in photo px. */
export const SPAN = 640;
const EDGE = 64;
const MAXPX = 1280;
const mat = (m: Affine) => [m[0], m[1], 0, m[2], m[3], 0, m[4], m[5], 1];
const EVERYWHERE: Rect = [-1e5, -1e5, 1e5, 1e5];
const RED = [1, 0, 0, 0], GREEN = [0, 1, 0, 0], BLUE = [0, 0, 1, 0], ALPHA = [0, 0, 0, 1];
const PHOTO = [1 / 1536, 1 / 1024, 0, 0];

/** The box each toy really fills inside its cell: buttons hug this. */
const CURSOR_BOUNDS: Record<string, Rect> = {
  arrow: [141, 44, 423, 459], hand: [559, 24, 932, 462], caret: [1144, 51, 1368, 446],
  lens: [65, 534, 462, 957], move: [545, 520, 969, 950], hourglass: [1107, 538, 1412, 948],
};
export const boundsOf = (name: string) => CURSOR_BOUNDS[name] ?? (sheets[name].bounds as unknown as Rect);
const CELLS: Record<string, Vec2> = { arrow: [0, 0], hand: [512, 0], caret: [1024, 0], lens: [0, 512], move: [512, 512], hourglass: [1024, 512] };
export const originOf = (name: string): Vec2 => { const c = CELLS[name] ?? [0, 0]; return [c[0] - EDGE, c[1] - EDGE]; };
export const isCursor = (name: string) => name in CELLS;
export const NAMES = [...Object.keys(CURSORS), ...Object.keys(TOYS)];

export class Seat {
  readonly rig: Rig;
  readonly ctx: CanvasRenderingContext2D;
  readonly origin: Vec2;
  /** device px per photo px */
  px = 0;
  visible = false;
  near = false;
  dirty = true;
  shown = false;
  last = -99;
  private debt = 0;
  private time = 0;
  constructor(readonly name: string, readonly canvas: HTMLCanvasElement, readonly auto: boolean, readonly onLive: (on: boolean) => void, readonly onPlay?: () => void) {
    this.rig = (CURSORS[name] ?? TOYS[name])();
    this.ctx = canvas.getContext("2d")!;
    this.origin = originOf(name);
  }
  /** css width of the canvas */
  fit(width: number) {
    const size = Math.min(MAXPX, Math.max(8, Math.round(width * Math.min(window.devicePixelRatio || 1, 2))));
    if (size === this.canvas.width) return;
    this.canvas.width = this.canvas.height = size;
    this.px = size / SPAN;
    this.dirty = true;
  }
  /** css px inside the canvas box → photo px */
  aim(x: number, y: number, width: number) {
    const k = SPAN / width;
    this.rig.pointer = [this.origin[0] + x * k, this.origin[1] + y * k];
  }
  advance(dt: number, calm: boolean) {
    this.debt += dt;
    while (this.debt >= STEP) { this.debt -= STEP; this.time += STEP; this.rig.step(STEP, this.time, calm); }
  }
}

const base = (import.meta.env.BASE_URL || "./").replace(/\/?$/, "/");
type Loaded = { small?: WebGLTexture; big?: WebGLTexture; want: "" | "small" | "big"; failed?: boolean };

export class Workshop {
  static readonly shared = new Workshop();
  readonly seats = new Set<Seat>();
  private gl: WebGL2RenderingContext | null = null;
  private canvas!: HTMLCanvasElement;
  private progs!: { shadow: Program; sprite: Program; sand: Program };
  private tex = new Map<string, Loaded>();
  private photo: { small?: WebGLTexture[]; big?: WebGLTexture[]; want: "" | "small" | "big"; failed?: boolean } = { want: "" };
  private bound: WebGLTexture | null = null;
  private jobs: (() => void)[] = [];
  private raf = 0;
  private last = 0;
  private clock = 0;
  private hold = HOLD;
  private nextTurn = 0.2;
  private dark = 0;
  private darkGoal = 0;
  calm = false;
  broken = false;
  /** simple counters for testing */
  stats = { frames: 0, painted: 0, ms: 0 };

  private constructor() {}

  private boot() {
    if (this.gl || this.broken) return;
    this.canvas = document.createElement("canvas");
    this.canvas.width = 2048; this.canvas.height = 1280;
    const gl = this.canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl) { this.broken = true; return; }
    this.gl = gl;
    this.setup();
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.stop(); for (const s of this.seats) { s.shown = false; s.onLive(false); } });
    this.canvas.addEventListener("webglcontextrestored", () => {
      this.tex.clear(); this.photo = { want: "" }; this.bound = null; this.jobs = [];
      this.setup();
      for (const s of this.seats) s.dirty = true;
      this.start();
    });
  }
  private setup() {
    const gl = this.gl!;
    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.enable(gl.SCISSOR_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    this.progs = {
      shadow: new Program(gl, QUAD_VS, SHADOW_FS, { uShadow: SHADOW, uMask: MASK }),
      sprite: new Program(gl, QUAD_VS, SPRITE_FS, { uTex: BODY, uMask: MASK }),
      sand: new Program(gl, QUAD_VS, SAND_FS, { uGlass: MASK2, uBody: BODY }),
    };
  }

  add(seat: Seat) {
    this.boot();
    this.seats.add(seat);
    if (!this.broken) this.start();
    return () => { this.seats.delete(seat); };
  }
  setDark(on: boolean, now = false) {
    this.darkGoal = on ? 1 : 0;
    if (now) this.dark = this.darkGoal;
    for (const s of this.seats) s.dirty = true;
    this.start();
  }
  wake() { this.start(); }

  // ---------------------------------------------------------------- pictures, loaded when a toy comes near the screen
  private fetchSheet(name: string, size: "small" | "big") {
    const t = this.tex.get(name) ?? { want: "" as const };
    this.tex.set(name, t);
    if (t[size] || t.want || (size === "small" && t.big) || t.failed) return;
    t.want = size;
    this.load(`${base}machines/${name}${size === "small" ? ".s" : ""}.webp`).then(
      (up) => this.jobs.push(() => {
        const gl = this.gl!;
        gl.activeTexture(gl.TEXTURE0 + OWN);
        t[size] = up(); t.want = ""; this.bound = t[size]!;
        if (size === "big" && t.small) { gl.deleteTexture(t.small); t.small = undefined; }
        for (const s of this.seats) if (s.name === name) s.dirty = true;
      }),
      () => { t.want = ""; t.failed = true; },
    );
  }
  /** a dropped connection gets three more tries */
  private load(url: string, tries = 3): Promise<() => WebGLTexture> {
    return loadTexture(this.gl!, url).catch((e) => {
      if (!tries) throw e;
      return new Promise<void>((ok) => setTimeout(ok, 900 * (4 - tries))).then(() => this.load(url, tries - 1));
    });
  }
  private fetchPhoto(size: "small" | "big") {
    const p = this.photo;
    if (p[size] || p.big || p.want || p.failed) return;
    p.want = size;
    Promise.all(FILES.map((f) => this.load(`${base}craft/cursors/${f}${size === "small" && f !== "shadow" ? ".s" : ""}.webp`))).then(
      (ups) => {
        const got: WebGLTexture[] = [];
        ups.forEach((up, i) => this.jobs.push(() => {
          const gl = this.gl!;
          gl.activeTexture(gl.TEXTURE0 + i);
          got[i] = up();
          if (i < ups.length - 1) { const prev = p.small?.[i]; if (prev) gl.bindTexture(gl.TEXTURE_2D, prev); return; }
          p[size] = got; if (p.want === size) p.want = "";
          got.forEach((t, j) => { gl.activeTexture(gl.TEXTURE0 + j); gl.bindTexture(gl.TEXTURE_2D, t); });
          if (size === "big" && p.small) { p.small.forEach((t) => gl.deleteTexture(t)); p.small = undefined; }
          for (const s of this.seats) if (isCursor(s.name)) s.dirty = true;
        }));
      },
      () => { p.want = ""; p.failed = true; },
    );
  }
  private ready(s: Seat) {
    const size = s.px > 1.05 ? "big" : "small";
    if (isCursor(s.name)) { this.fetchPhoto(size); return !!(this.photo.big || this.photo.small); }
    this.fetchSheet(s.name, size);
    const t = this.tex.get(s.name)!;
    return !!(t.big || t.small);
  }

  // ---------------------------------------------------------------- the clock
  start() {
    if (this.raf || !this.gl || document.hidden) return;
    this.last = 0;
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      const dt = this.last ? Math.min((now - this.last) / 1000, 0.05) : 0;
      this.last = now;
      this.frame(dt);
    };
    this.raf = requestAnimationFrame(tick);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }

  /** The toys on screen take turns, in reading order. */
  private turns(dt: number) {
    if (this.calm) return;
    if (this.hold > 0) { this.hold -= dt; return; }
    this.clock += dt;
    if (this.clock < this.nextTurn) return;
    const free = [...this.seats].filter((s) => s.auto && s.visible && s.shown && !s.rig.held && !s.rig.hover && this.clock - s.last >= LOOP);
    if (!free.length) { this.nextTurn = this.clock + 0.3; return; }
    free.sort((a, b) => a.last - b.last || (a.canvas.compareDocumentPosition(b.canvas) & 4 ? -1 : 1));
    free[0].last = this.clock;
    free[0].rig.play();
    free[0].onPlay?.();
    this.nextTurn = this.clock + 1.1;
  }
  played(s: Seat) { s.last = this.clock; }

  frame(dt: number) {
    const gl = this.gl!, t0 = performance.now();
    if (gl.isContextLost()) return;
    this.jobs.shift()?.();
    if (this.dark !== this.darkGoal) {
      const d = this.darkGoal - this.dark;
      this.dark = Math.abs(d) < 0.004 ? this.darkGoal : this.dark + d * Math.min(1, dt * 9);
      for (const s of this.seats) s.dirty = true;
    }
    this.turns(dt);
    const list: Seat[] = [];
    let alive = this.jobs.length > 0 || this.dark !== this.darkGoal || this.hold > 0;
    for (const s of this.seats) {
      if (s.near && s.px) { if (!this.ready(s) && !this.tex.get(s.name)?.failed) alive = true; }
      if (!s.visible || !s.px) continue;
      alive = true;
      const awake = s.rig.awake;
      if (awake) s.advance(dt, this.calm);
      if ((awake || s.dirty) && this.ready(s)) { list.push(s); s.dirty = false; }
    }
    if (list.length) this.paint(list);
    this.stats.frames++; this.stats.painted += list.length; this.stats.ms += performance.now() - t0;
    if (!alive) this.stop();
  }

  // ---------------------------------------------------------------- painting
  private paint(list: Seat[]) {
    const { canvas } = this, gl = this.gl!, W = canvas.width, H = canvas.height;
    list.sort((a, b) => b.canvas.width - a.canvas.width);
    let i = 0;
    while (i < list.length) {
      // pack as many toys as fit on the hidden canvas, paint them, copy each to its own place, repeat
      const batch: [Seat, number, number][] = [];
      let x = 0, y = 0, row = 0;
      for (; i < list.length; i++) {
        const n = list[i].canvas.width;
        if (x + n > W) { x = 0; y += row; row = 0; }
        if (y + n > H) break;
        batch.push([list[i], x, y]);
        x += n; row = Math.max(row, n);
      }
      if (!batch.length) { i++; continue; }
      for (const [s, sx, sy] of batch) {
        const n = s.canvas.width;
        gl.viewport(sx, H - sy - n, n, n);
        gl.scissor(sx, H - sy - n, n, n);
        gl.clear(gl.COLOR_BUFFER_BIT);
        this.paintSeat(s);
      }
      for (const [s, sx, sy] of batch) {
        const n = s.canvas.width;
        s.ctx.clearRect(0, 0, n, n);
        s.ctx.drawImage(canvas, sx, sy, n, n, 0, 0, n, n);
        if (!s.shown) { s.shown = true; s.onLive(true); }
      }
    }
  }

  private pose(r: Rig) {
    const l = r.lift.x;
    const arc = Math.sin(Math.min(Math.PI, Math.max(0, r.spin)));
    const z = r.zoom.x;
    return { l: l + (z - 1) * 9, arc, full: z * (1 + 0.035 * l) + 0.05 * arc };
  }
  private squash(r: Rig) { return [1 - 0.6 * r.stretch.x, 1 + r.stretch.x]; }

  private paintSeat(s: Seat) {
    const r = s.rig, [ox, oy] = s.origin, k = 2 / SPAN;
    const uView = [k, -k, -ox * k - 1, 1 + oy * k];
    if (!isCursor(s.name)) {
      const gl = this.gl!, t = this.tex.get(s.name)!, tex = (t.big ?? t.small)!;
      if (this.bound !== tex) { gl.activeTexture(gl.TEXTURE0 + OWN); gl.bindTexture(gl.TEXTURE_2D, tex); this.bound = tex; }
    }
    this.paintShadow(s, uView);
    this.paintRig(s, uView);
  }

  private map(sheet: Sheet, sp: Sprite) {
    const [w, h] = sheet.size;
    return [1 / w, 1 / h, (sp[0] - sp[4]) / w, (sp[1] - sp[5]) / h];
  }

  private paintShadow(s: Seat, uView: number[]) {
    const r = s.rig, { shadow } = this.progs, c = r.centre, { l, arc, full } = this.pose(r);
    const live = Math.min(1, arc * 2.2), own = sheets[s.name], uDark = this.dark;
    const cast = { uView, uTilt: [0, 0, 0, 0], uStretch: [1, 1], uPose: [c[0], c[1], 1, 0], uCastStretch: this.squash(r), uLive: [0, 0, 0, 0], uDark };
    const main = [r.x.x + 7 * l, r.y.x + 9 * l, r.zoom.x * (1 + 0.03 * l), Math.min(1, 1 - 0.12 * l) * (1 - live)];
    if (own) {
      const cell: Rect = [-EDGE, -EDGE, 512 + EDGE, 512 + EDGE];
      const one = (name: string, x = 0, y = 0, turn = 0, z = 1, a = 1) => {
        const sp = own.sprites[name] as unknown as Sprite | undefined;
        if (!sp || a < 0.004) return;
        // the shadow picture is stored at half size: 640 photo px on 320 of sheet
        const [w, h] = own.size, q = sp[2] / SPAN;
        shadow.draw({ ...cast, uShadow: OWN, uMask: OWN, uCell: cell, uRect: cell,
          uMap: [q / w, q / h, (sp[0] + EDGE * q) / w, (sp[1] + EDGE * q) / h],
          uCast: [main[0] + x, main[1] + y, main[2] * z, main[3] * a], uCastTurn: r.turnBy.x + turn });
      };
      one("shadow");
      for (const t of r.casts()) one(`shadow_${t.name}`, t.x, t.y, t.turn, t.scale, t.a);
      return;
    }
    shadow.draw({ ...cast, uShadow: SHADOW, uMask: MASK, uMap: PHOTO, uCell: r.cell,
      uRect: [r.cell[0] - 60, r.cell[1] - 60, r.cell[2] + 60, r.cell[3] + 60],
      uCast: main, uCastTurn: r.turnBy.x + (r.spin > Math.PI / 2 ? r.spin - Math.PI : r.spin) });
    // the shadow quad itself must not rotate; only the silhouette inside it does
    if (live > 0.001) shadow.draw({
      uView, uTilt: [0, 0, 0, 0], uStretch: [1, 1], uPose: [c[0], c[1], 1, 0], uDark: 0, uShadow: SHADOW, uMask: MASK, uMap: PHOTO,
      uRect: [c[0] - 300, c[1] - 300, c[0] + 300, c[1] + 300], uCell: r.cell,
      uCast: [0, 0, 1, 0], uCastStretch: [1, 1], uLive: [0.86, 0.56, 0.66, live * (1 - this.dark * 0.6)], uLiveSpin: [r.spin + r.turnBy.x, full],
    });
  }

  private paintRig(seat: Seat, uView: number[]) {
    const r = seat.rig, { sprite, sand } = this.progs, c = r.centre, { l, full } = this.pose(r), uDark = this.dark, own = sheets[seat.name];
    const uTilt = [r.tiltX.x, r.tiltY.x, r.x.x - 2 * l, r.y.x - 5 * l];
    const uStretch = this.squash(r);
    const pose = (spin: number) => ({ uPose: [c[0], c[1], full, spin + r.turnBy.x], uTilt, uStretch, uView, uDark });
    const plain = { uSoft: [0, 0, 0, 0], uSheen: [0, 0, 0, 0], uBlend: [0, 0], uMix: 0, uInvB: mat(ID), uClip: EVERYWHERE, uAlpha: 1, uMap: PHOTO };
    const sheen = [(r.pointer[0] - c[0]) * 0.9, Math.max(0, l) * 0.55, c[0], c[1]];
    const place = (p: Omit<Part, "mask">, look: Record<string, unknown>, spin: number, alpha: number) => {
      const at = p.at ?? ID;
      let rect = bounds(p.src, at);
      if (p.to) {
        const q = bounds(p.src, p.to.at);
        rect = [Math.min(rect[0], q[0]), Math.min(rect[1], q[1]), Math.max(rect[2], q[2]), Math.max(rect[3], q[3])];
      }
      const u = { ...pose(spin), ...plain, ...look, uAlpha: alpha * (p.alpha ?? 1), uSrc: p.src, uClip: p.clip ?? EVERYWHERE } as Record<string, number | number[]>;
      if (p.shadow) {
        const cast = mul(move(p.shadow.x, p.shadow.y), at);
        const b = bounds(p.src, cast);
        sprite.draw({ ...u, uRect: [b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8], uInv: mat(invert(cast)), uSoft: [0.08, 0.05, 0.08, p.shadow.a] });
      }
      sprite.draw({
        ...u, uRect: rect, uInv: mat(invert(at)),
        ...(p.fade ? { uInvB: mat(invert(p.fade.at)), uMix: p.fade.w } : null),
        ...(p.to ? { uInvB: mat(invert(p.to.at)), uBlend: p.to.y } : null),
      });
    };
    const piece: Painter["piece"] = (name, p = {}) => {
      const sp = own.sprites[name] as unknown as Sprite;
      if (!sp) return;
      const look = { uTex: OWN, uMask: OWN, uChannel: ALPHA, uMap: this.map(own, sp), ...(name === "body" ? { uSheen: sheen } : null) };
      place({ src: [sp[4], sp[5], sp[4] + sp[2], sp[5] + sp[3]], ...p }, look, 0, 1);
    };
    const painter: Painter = {
      piece,
      body: (spin = 0, alpha = 1) => {
        if (own) return piece("body", { alpha });
        sprite.draw({ ...pose(spin), ...plain, uTex: BODY, uMask: MASK, uChannel: RED, uAlpha: alpha, uRect: r.cell, uSrc: r.cell, uInv: mat(ID), uSheen: sheen });
      },
      part: (p: Part, spin = 0, alpha = 1) =>
        place(p, { uTex: PARTS, uMask: p.mask === "c" ? MASK2 : MASK, uChannel: p.mask === "c" ? RED : p.mask === "g" ? GREEN : BLUE }, spin, alpha),
      sand: (s: SandState, spin: number) => sand.draw({
        ...pose(spin), uRect: [1156, 602, 1362, 884],
        uGravity: s.gravity, uHi: s.hi, uLo: s.lo, uScroll: s.scroll, uStream: s.stream, uAlpha: s.alpha,
      }),
    };
    r.paint(painter);
  }
}
if (import.meta.env.DEV || new URLSearchParams(location.search).has("probe")) (window as unknown as { workshop: Workshop }).workshop = Workshop.shared;
document.addEventListener("visibilitychange", () => (document.hidden ? Workshop.shared.stop() : Workshop.shared.start()));
