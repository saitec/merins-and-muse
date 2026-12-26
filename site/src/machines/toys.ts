import { type Affine, type Rect, type Vec2, Spring, apply, clamp, move, mul, rotate, scale, smooth, stretch } from "./math";
import { type Cast, LOOP, type Painter, type Piece, Rig } from "./rigs";
import ROAD from "./road.json";

/* Merin's own machines. Same springs, same grammar as the six cursors:
   wind up against the move, let go, overshoot, settle. Positions are photo px in a 512 cell. */

const TAU = Math.PI * 2;

/** n-fold parts blend two copies while turning, so the lamp stays put. */
const relight = (angle: number, n: number) => {
  const q = TAU / n, turns = Math.round(angle / q - 0.5), a = angle - turns * q;
  return { a, b: a - q, w: smooth(0.12, 0.88, a / q) };
};
const turned = (c: Vec2, angle: number, n: number, s = 1): Piece => {
  const { a, b, w } = relight(angle, n);
  return { at: rotate(c, a, s), fade: { at: rotate(c, b, s), w } };
};
/** carries a rod from a→b onto a2→b2 */
const link = (a: Vec2, b: Vec2, a2: Vec2, b2: Vec2): Affine => {
  const dx = b2[0] - b[0], dy = b2[1] - b[1];
  return mul(move(dx, dy), stretch(a, [a2[0] - dx, a2[1] - dy], b));
};
const add = (a: Vec2, b: Vec2, k = 1): Vec2 => [a[0] + b[0] * k, a[1] + b[1] * k];

abstract class Toy extends Rig {
  cell: Rect = [0, 0, 512, 512];
  centre: Vec2 = [256, 256];
  beat: Vec2 = [LOOP, 0];
  /** how long the wind-up is held when it plays by itself */
  protected windup = 0.34;
  play() {
    this.press();
    this.cue.after(this.windup, () => this.release());
  }
}

class Puma extends Toy {
  readonly sheet = "puma";
  private crank = this.add(0, 70, 10);
  private static A: Vec2 = [144, 153];
  private static B: Vec2 = [329, 257];
  private static L: Vec2 = [362, 326];
  private static PA: Vec2 = [138.17, 150.12];
  private static PB: Vec2 = [323.17, 254.12];
  /** Crouches, winds both cranks back, then leaps. */
  press() {
    super.press();
    this.crank.target = Math.round(this.crank.target / TAU) * TAU - 1.0;
    this.x.target = 13; this.y.target = 11;
    this.turnBy.target = 0.05; this.stretch.target = -0.035; this.zoom.target = 0.985;
  }
  release() {
    super.release();
    this.crank.target = Math.round((this.crank.target + 1) / TAU) * TAU + 2 * TAU;
    this.x.target = this.y.target = this.turnBy.target = this.stretch.target = 0;
    this.zoom.target = 1;
    this.x.v = -1250; this.y.v = -940; this.turnBy.v = -2.5; this.stretch.v = 1.1; this.zoom.v = 0.7;
  }
  paint(p: Painter) {
    const { A, B, L, PA, PB } = Puma, a = this.crank.x;
    const pin = apply(rotate(A, a), PA), slide: Vec2 = [pin[0] - PA[0], pin[1] - PA[1]];
    p.body();
    p.piece("front", { ...turned(A, a, 5), shadow: { x: 3, y: 4, a: 0.3 } });
    p.piece("back", { ...turned(B, a, 5), shadow: { x: 3, y: 4, a: 0.3 } });
    p.piece("spring", { at: stretch(PB, add(PB, slide), L) });
    p.piece("rod", { at: move(...slide), shadow: { x: 3, y: 5, a: 0.3 } });
    p.piece("cap");
  }
}

const LAP = ROAD.length / 2;
const road = (t: number): Vec2 => {
  const u = ((t % 1) + 1) % 1 * LAP, i = Math.floor(u), f = u - i, j = (i + 1) % LAP;
  return [ROAD[2 * i] * (1 - f) + ROAD[2 * j] * f, ROAD[2 * i + 1] * (1 - f) + ROAD[2 * j + 1] * f];
};
/** Three balls that never stop running the loop. A press gathers them; letting go sends them round. */
class Meta extends Toy {
  readonly sheet = "meta";
  private at = 0.02;
  private speed = this.add(0.07, 9, 3.2);
  private gap = this.add(1 / 3, 60, 10);
  still = false;
  get awake() { return !this.still || super.awake; }
  press() { super.press(); this.speed.target = 0.015; this.gap.target = 0.052; this.zoom.target = 0.975; this.y.target = 5; }
  release() {
    super.release();
    this.speed.target = 0.07; this.speed.v = 6.2; this.gap.target = 1 / 3;
    this.zoom.target = 1; this.zoom.v = 0.8; this.y.target = 0; this.y.v = -330; this.turnBy.v = 0.7;
  }
  step(h: number, t: number, calm: boolean) {
    super.step(h, t, calm);
    this.still = calm;
    if (!calm || this.held) this.at += h * this.speed.x;
  }
  paint(p: Painter) {
    p.body();
    for (let i = 0; i < 3; i++) {
      const [x, y] = road(this.at - i * this.gap.x);
      p.piece(`ball${i + 1}`, { at: move(x - 70 - i * 40, y - 256), shadow: { x: 4, y: 6, a: 0.42 } });
    }
  }
}

/** Plunger down, drawers in; then the drawers fire one after another and the beam jumps. */
class Ey extends Toy {
  readonly sheet = "ey";
  private plunge = this.add(0, 420, 15);
  private pins = [0, 1, 2].map(() => this.add(0, 420, 15));
  private swing = this.add(0, 210, 10);
  private jump = this.add(0, 230, 12);
  protected windup = 0.36;
  press() {
    super.press();
    this.plunge.target = 21; this.y.target = 5;
    this.pins.forEach((s) => { s.target = -15; });
    this.swing.target = 0.055; this.jump.target = -9;
  }
  release() {
    super.release();
    this.plunge.target = this.y.target = this.swing.target = this.jump.target = 0;
    this.plunge.v = -420; this.y.v = -200; this.swing.v = -2.9; this.jump.v = 560;
    this.pins.forEach((s, i) => this.cue.after(i * 0.075, () => { s.target = 0; s.v = 380; }));
  }
  private get beam() {
    const d: Vec2 = [0.9616, -0.2744], h: Vec2 = [55.9, 198.7];
    return { h, d, a: this.swing.x, j: Math.max(-14, this.jump.x) };
  }
  casts(): Cast[] { const { d, j, a } = this.beam; return [{ name: "beam", x: d[0] * j, y: d[1] * j, turn: a }]; }
  paint(p: Painter) {
    const { h, d, a, j } = this.beam, y = clamp(this.plunge.x, -13, 24), cx = 294.8;
    p.body();
    p.piece("spring", { at: stretch([cx, 381.5], [cx, 381.5 + y], [cx, 439.8]) });
    p.piece("plunger", { at: move(0, y), shadow: { x: 2, y: 5, a: 0.24 } });
    this.pins.forEach((s, i) => p.piece(`pin${i + 1}`, { at: move(clamp(s.x, -19, 9), 0), shadow: { x: 3, y: 4, a: 0.26 } }));
    p.piece("cap");
    p.piece("beam", { at: mul(move(d[0] * j, d[1] * j), rotate(h, a)) });
  }
}

/** The bull backs off, then hits the sun and sets it spinning. */
class RedBull extends Toy {
  readonly sheet = "redbull";
  private bull = this.add(0, 300, 14);
  private rear = this.add(0, 260, 12);
  private sun = this.add(0, 22, 5.2);
  protected windup = 0.42;
  press() { super.press(); this.bull.target = -34; this.rear.target = 0.06; this.sun.target -= 0.35; }
  release() {
    super.release();
    this.bull.target = this.rear.target = 0;
    this.bull.v = 900; this.rear.v = -2.4;
    this.cue.after(0.1, () => { this.sun.target += 0.35 + TAU; this.sun.v = 13; this.x.v = 330; this.turnBy.v = 0.9; });
  }
  casts(): Cast[] { return [{ name: "bull", x: this.dx, turn: this.rear.x }]; }
  private get dx() { return clamp(this.bull.x, -44, 15); }
  paint(p: Painter) {
    p.body();
    p.piece("wheel", { at: rotate([357.8, 256], this.sun.x) });
    p.piece("cap", { alpha: 0.8 });
    p.piece("bull", { at: mul(move(this.dx, 0), rotate([200, 300], this.rear.x)) });
  }
}

/** A gear drives a crank, the crank rocks the horse up on its spring. */
class Ferrari extends Toy {
  readonly sheet = "ferrari";
  private gear = this.add(0, 60, 11);
  private horse = this.add(0, 170, 9);
  protected windup = 0.4;
  press() { super.press(); this.gear.target -= 0.7; this.horse.target = 0.075; this.y.target = 4; }
  release() {
    super.release();
    this.gear.target += 0.7 + TAU;
    this.horse.target = this.y.target = 0;
    this.horse.v = -2.7; this.y.v = -260; this.turnBy.v = -0.55; this.zoom.v = 0.5;
  }
  paint(p: Painter) {
    const G: Vec2 = [172, 388], pin: Vec2 = [196.6, 374.6], E0: Vec2 = [296, 431], E1: Vec2 = [306, 431], K: Vec2 = [350, 398];
    const a = this.gear.x, q = apply(rotate(G, a), pin);
    // the rod keeps its length: its far end slides toward the spring
    const L = Math.hypot(E0[0] - pin[0], E0[1] - pin[1]), dy = E0[1] - q[1];
    const e: Vec2 = [q[0] + Math.sqrt(Math.max(1, L * L - dy * dy)), E0[1]], s = e[0] - E0[0];
    p.body();
    p.piece("spring", { at: stretch(E1, add(E1, [s, 0]), K) });
    p.piece("pinion", { at: rotate([230.5, 375], a * -2) });
    p.piece("gear", { at: rotate(G, a), shadow: { x: 3, y: 4, a: 0.3 } });
    p.piece("cap");
    p.piece("link", { at: link(pin, E0, q, e), shadow: { x: 3, y: 4, a: 0.26 } });
    p.piece("horse", { at: rotate([312, 432], this.horse.x), shadow: { x: 8, y: 9, a: 0.3 } });
  }
}

/** Three-fold star on a bearing: one third back, two thirds on. */
class Mercedes extends Toy {
  readonly sheet = "mercedes";
  private star = this.add(0, 42, 8.4);
  press() { super.press(); this.star.target -= 0.5; this.zoom.target = 0.98; this.turnBy.target = -0.05; }
  release() {
    super.release();
    this.star.target += 0.5 + (4 * TAU) / 3;
    this.star.v = 9; this.zoom.target = 1; this.zoom.v = 0.7; this.turnBy.target = 0; this.turnBy.v = 1.2;
  }
  paint(p: Painter) {
    p.body();
    p.piece("star", { ...turned([256, 256], this.star.x, 3), shadow: { x: 7, y: 9, a: 0.3 } });
    p.piece("cap");
  }
}

/** The roundel, turning like the propeller people say it is. */
class Bmw extends Toy {
  readonly sheet = "bmw";
  private rotor = this.add(0, 30, 6);
  protected windup = 0.3;
  press() { super.press(); this.rotor.target -= 0.55; this.zoom.target = 0.975; }
  release() {
    super.release();
    this.rotor.target += 0.55 + TAU * 1.5; this.rotor.v = 14;
    this.zoom.target = 1; this.zoom.v = 0.9; this.turnBy.v = -0.8;
  }
  paint(p: Painter) {
    p.body();
    p.piece("rotor", turned([256, 256], this.rotor.x, 2));
    p.piece("cap");
  }
}

/** Five lights on. All out. Go. */
class F1 extends Toy {
  readonly sheet = "f1";
  private leds = [0, 1, 2, 3, 4].map(() => this.add(0, 900, 55));
  private piston = this.add(0, 420, 13);
  private ram = this.add(0, 420, 13);
  protected windup = 1.05;
  press() {
    super.press();
    this.leds.forEach((l, i) => this.cue.after(i * 0.17, () => { if (this.held) { l.target = 1; this.x.target = -2.4 * (i + 1); this.piston.target = -4.6 * (i + 1); } }));
    this.ram.target = -12;
  }
  release() {
    super.release();
    this.leds.forEach((l) => { l.target = 0; });
    this.piston.target = this.ram.target = this.x.target = 0;
    this.piston.v = 420; this.ram.v = 640; this.x.v = 900; this.stretch.v = -0.6;
  }
  paint(p: Painter) {
    const d = clamp(this.piston.x, -30, 13), r = clamp(this.ram.x, -20, 26), k = Math.SQRT1_2, y = 268.7;
    p.body();
    this.leds.forEach((l, i) => { if (l.x > 0.01) p.piece(`led${i + 1}`, { alpha: clamp(l.x) }); });
    p.piece("piston", { at: move(d, 0), shadow: { x: 2, y: 4, a: 0.24 } });
    p.piece("spring", { at: stretch([293.2, y], [293.2 + d, y], [209, y]) });
    p.piece("ram", { at: move(r * k, -r * k), shadow: { x: 3, y: 4, a: 0.24 } });
    p.piece("cap");
  }
}

/** Shakes on the pad, lifts off, floats back down to the word. */
class Isro extends Toy {
  readonly sheet = "isro";
  private up = this.add(0, 34, 6.4);
  private shake = this.add(0, 2600, 24);
  private wings = this.add(0, 120, 9);
  protected windup = 0.75;
  press() {
    super.press();
    this.up.target = 7;
    for (let i = 0; i < 12; i++) this.cue.after(0.06 * i, () => { this.shake.v += (i % 2 ? -1 : 1) * (60 + i * 16); });
  }
  release() {
    super.release();
    this.up.target = 0; this.up.v = -760; this.y.v = 200;
    this.wings.v = 4.6;
  }
  private get lift0() { return Math.min(10, this.up.x); }
  casts(): Cast[] {
    const u = -this.lift0;
    return [{ name: "arrow", x: this.shake.x + u * 0.12, y: -u * 0.86, a: 1 - 0.55 * smooth(0, 90, u), scale: 1 + u * 0.0005 }];
  }
  paint(p: Painter) {
    const w = clamp(1 - Math.abs(this.wings.x) * 0.7, 0.72, 1);
    p.body();
    // the panels are hinged on the side nearest the rocket
    p.piece("left", { at: mul(rotate([209, 130], this.wings.x * 0.22), scale([209, 130], w, 1)), shadow: { x: 3, y: 4, a: 0.2 } });
    p.piece("right", { at: mul(rotate([279, 145], -this.wings.x * 0.22), scale([279, 145], w, 1)), shadow: { x: 3, y: 4, a: 0.2 } });
    p.piece("arrow", { at: move(this.shake.x, this.lift0) });
  }
}

class Fal extends Toy {
  readonly sheet = "fal";
  private fan = this.add(0, 12, 4.2);
  protected windup = 0.28;
  press() { super.press(); this.fan.target -= 0.4; this.zoom.target = 0.97; this.turnBy.target = -0.07; }
  release() {
    super.release();
    this.fan.target += 0.4 + TAU * 2; this.fan.v = 20;
    this.zoom.target = 1; this.zoom.v = 0.9; this.turnBy.target = 0; this.turnBy.v = 1.5;
  }
  paint(p: Painter) {
    p.body();
    p.piece("fan", { ...turned([256.7, 255.7], this.fan.x, 7), shadow: { x: 5, y: 7, a: 0.26 } });
    p.piece("cap");
  }
}

/** The light switch for the whole page. */
export class Bulb extends Toy {
  readonly sheet = "bulb";
  lit = true;
  private heat = this.add(1, 130, 13);
  private coil = this.add(0, 420, 11);
  protected windup = 0.16;
  press() { super.press(); this.coil.target = 9; this.zoom.target = 0.96; this.y.target = 5; }
  release() {
    super.release();
    this.coil.target = 0; this.coil.v = -300;
    this.zoom.target = 1; this.zoom.v = 1; this.y.target = 0; this.y.v = -230; this.turnBy.v = 1;
    if (this.lit) this.heat.v = 9;
  }
  protected update() { this.heat.target = this.lit ? 1 : 0; }
  paint(p: Painter) {
    const at = stretch([307, 186], [307 - this.coil.x, 186], [205, 186]);
    p.body();
    p.piece("coil", { at });
    if (this.heat.x > 0.01) p.piece("hot", { at, alpha: clamp(this.heat.x) });
  }
}

/** Flap up, letter out. Stays open while `open` is set. */
export class Envelope extends Toy {
  readonly sheet = "envelope";
  open = false;
  private flap = this.add(0, 90, 13);
  private letter = this.add(0, 190, 13);
  protected windup = 0.26;
  press() { super.press(); if (!this.open) this.letter.target = 16; this.zoom.target = 0.985; }
  release() {
    super.release();
    this.zoom.target = 1; this.zoom.v = 0.6; this.y.v = -200;
    this.flap.target = Math.PI;
    this.cue.after(0.16, () => { this.letter.target = -104; this.letter.v = -700; });
    this.cue.after(1.7, () => this.settle());
  }
  settle() {
    if (this.open || this.held) return;
    this.letter.target = 0;
    this.cue.after(0.3, () => { if (!this.open) this.flap.target = 0; });
  }
  casts(): Cast[] { return [{ name: "flapup_", a: smooth(0.1, 1, -Math.cos(this.flap.x)) }]; }
  paint(p: Painter) {
    const y = clamp(this.letter.x, -132, 22), c = Math.cos(clamp(this.flap.x, -0.12, Math.PI + 0.12)), D = 128;
    p.body();
    if (c < -0.02) p.piece("flapup_", { at: scale([256, D], 1, -c) });
    const s = Math.max(-26, Math.min(22, y));
    p.piece("spring1", { at: stretch([146, 300], [146, 300 + s], [146, 366]) });
    p.piece("spring2", { at: stretch([366, 300], [366, 300 + s], [366, 366]) });
    p.piece("letter", { at: move(0, y), shadow: { x: 3, y: 5, a: 0.22 } });
    p.piece("cap");
    if (c > 0.02) p.piece("flap", { at: scale([256, D], 1, c), alpha: y < -4 ? 0.9 : 1 });
  }
}

/** The cone pumps; the two waves are pushed out one after the other. */
export class Speaker extends Toy {
  readonly sheet = "speaker";
  on = true;
  private cone = this.add(0, 520, 11);
  private waves = [0, 1].map(() => this.add(0, 260, 13));
  private loud = this.add(1, 160, 17);
  protected windup = 0.16;
  press() { super.press(); this.cone.target = -20; this.zoom.target = 0.985; }
  release() {
    super.release();
    this.cone.target = 0; this.cone.v = 560; this.zoom.target = 1; this.x.v = -160;
    this.waves.forEach((w, i) => this.cue.after(0.05 + i * 0.09, () => { w.v = 430; }));
  }
  protected update() { this.loud.target = this.on ? 1 : 0.2; }
  private wave(i: number) {
    const c: Vec2 = [262, 256], k = this.loud.x, s = 0.86 + 0.14 * k;
    return { c, s, x: this.waves[i].x, a: clamp(k) };
  }
  casts(): Cast[] { return [0, 1].map((i) => { const w = this.wave(i); return { name: `wave${i + 1}`, x: w.x, a: w.a }; }); }
  paint(p: Painter) {
    const d = clamp(this.cone.x, -26, 16);
    p.body();
    p.piece("cone", { at: move(d, 0), shadow: { x: 3, y: 5, a: 0.26 } });
    p.piece("spring", { at: stretch([196, 256], [196 + d, 256], [126, 256]) });
    for (const i of [0, 1]) { const w = this.wave(i); if (w.a > 0.01) p.piece(`wave${i + 1}`, { at: mul(move(w.x, 0), scale(w.c, w.s, w.s)), alpha: w.a }); }
  }
}

/** Sits on its coils, then bounces twice. */
class Sneaker extends Toy {
  readonly sheet = "sneaker";
  private coil = this.add(0, 520, 13);
  private hop = this.add(0, 120, 9);
  press() { super.press(); this.coil.target = 13; this.stretch.target = -0.06; this.hop.target = 9; }
  release() {
    super.release();
    this.coil.target = this.stretch.target = this.hop.target = 0;
    this.coil.v = -420; this.stretch.v = 1.4; this.hop.v = -640; this.turnBy.v = -1.5;
  }
  protected update() {
    const h = this.hop;
    // the floor
    if (h.x > 12) { h.x = 12; h.v *= -0.45; this.stretch.v -= 0.5; }
    this.y.x = h.x; this.y.v = 0;
  }
  paint(p: Painter) {
    const c = clamp(this.coil.x, -9, 15);
    p.body();
    p.piece("coils", { at: stretch([256, 340], [256, 340 + c], [256, 380]) });
  }
}

/** The visor flips up on its ratchet and drops. */
class Helmet extends Toy {
  readonly sheet = "helmet";
  private visor = this.add(0, 150, 10);
  protected windup = 0.22;
  press() { super.press(); this.visor.target = -0.05; this.turnBy.target = 0.04; this.zoom.target = 0.98; }
  release() {
    super.release();
    this.turnBy.target = 0; this.turnBy.v = -1.1; this.zoom.target = 1; this.zoom.v = 0.6;
    this.visor.target = 0.62; this.visor.v = 5;
    this.cue.after(1.05, () => { if (!this.held) { this.visor.target = 0; this.visor.v = -6; } });
  }
  protected update() {
    const v = this.visor;
    if (v.x < -0.05) { v.x = -0.05; v.v *= -0.35; }
    if (v.x > 0.72) { v.x = 0.72; v.v *= -0.35; }
  }
  paint(p: Painter) {
    p.body();
    p.piece("visor", { at: rotate([330, 240], this.visor.x), shadow: { x: 5, y: 8, a: 0.32 } });
    p.piece("cap");
  }
}

/** Two reels and one key. */
class Play extends Toy {
  readonly sheet = "play";
  private key = this.add(1, 420, 14);
  private reel = this.add(0, 16, 4.4);
  protected windup = 0.24;
  press() { super.press(); this.key.target = 0.88; this.zoom.target = 0.985; this.y.target = 4; this.reel.target -= 0.5; }
  release() {
    super.release();
    this.key.target = 1; this.key.v = 5.5; this.zoom.target = 1; this.y.target = 0; this.y.v = -200;
    this.reel.target += 0.5 + TAU * 2; this.reel.v = 16;
  }
  paint(p: Painter) {
    const c: Vec2 = [249, 256], s = this.key.x;
    p.body();
    p.piece("reel1", { ...turned([118, 256], this.reel.x, 3), shadow: { x: 3, y: 4, a: 0.28 } });
    p.piece("reel2", { ...turned([394, 256], this.reel.x, 3), shadow: { x: 3, y: 4, a: 0.28 } });
    p.piece("cap");
    p.piece("key", { at: scale(c, s, s), shadow: { x: 4 * s, y: 7 * s, a: 0.32 } });
  }
}

/** Chopsticks pinch, dip and pull; the noodles come along. */
class Bowl extends Toy {
  readonly sheet = "bowl";
  private pinch = this.add(0, 260, 13);
  private dip = this.add(0, 190, 9);
  private lime = this.add(0, 300, 9);
  protected windup = 0.36;
  press() { super.press(); this.dip.target = 26; this.y.target = 4; this.pinch.target = 0.07; }
  release() {
    super.release();
    this.dip.target = this.y.target = 0; this.dip.v = -760; this.y.v = -180;
    this.pinch.target = 0.09; this.cue.after(0.5, () => { if (!this.held) this.pinch.target = 0; });
    this.lime.v = -330;
  }
  paint(p: Painter) {
    const d = clamp(this.dip.x, -74, 34), along = move(-d * 0.55, d * 0.78), g: Vec2 = [452, 78], k = this.pinch.x;
    p.piece("lime", { at: mul(move(0, Math.min(6, this.lime.x)), rotate([176, 226], this.lime.x * 0.01)) });
    p.body();
    const pull = clamp(d, -60, 14) * 0.42;
    p.piece("noodles", { at: stretch([256, 272], [256, 272 + pull], [256, 386]), shadow: { x: 3, y: 5, a: 0.2 } });
    p.piece("stick1", { at: mul(along, rotate(g, -k)), shadow: { x: 6, y: 9, a: 0.24 } });
    p.piece("stick2", { at: mul(along, rotate(g, k)), shadow: { x: 6, y: 9, a: 0.24 } });
  }
}

/** Wind the rubber band, let go. */
class Plane extends Toy {
  readonly sheet = "plane";
  private prop = this.add(0, 9, 2.6);
  private fly = this.add(0, 26, 5.4);
  private bank = this.add(0, 60, 6);
  protected windup = 0.6;
  press() { super.press(); this.prop.target -= TAU; this.fly.target = 16; }
  release() {
    super.release();
    this.prop.target += TAU * 7; this.prop.v = 60;
    this.fly.target = 0; this.fly.v = -430; this.bank.v = 1.9;
  }
  protected update() {
    this.y.x = clamp(this.fly.x, -70, 20); this.y.v = 0;
    this.turnBy.x = this.bank.x; this.turnBy.v = 0;
    this.zoom.x = 1 - Math.min(0, this.fly.x) * 0.0014; this.zoom.v = 0;
  }
  paint(p: Painter) {
    const c = Math.cos(this.prop.x), fast = smooth(9, 30, Math.abs(this.prop.v));
    p.body();
    p.piece("band", { at: scale([256, 233], 1 + 0.16 * Math.sin(this.prop.x * 0.5) * Math.min(1, Math.abs(this.prop.v) / 8), 1), shadow: { x: 3, y: 4, a: 0.24 } });
    // seen from above the blade is a bar that shortens as it turns; at speed it is a blur
    p.piece("prop", { at: scale([256, 38], Math.abs(c) < 0.06 ? 0.06 : c, 1), alpha: 1 - 0.7 * fast, shadow: { x: 5, y: 7, a: 0.2 * (1 - fast) } });
    if (fast > 0.02) p.piece("prop", { alpha: 0.45 * fast });
    p.piece("cap");
  }
}

export const TOYS: Record<string, () => Rig> = {
  puma: () => new Puma(), meta: () => new Meta(), ey: () => new Ey(), redbull: () => new RedBull(), ferrari: () => new Ferrari(),
  mercedes: () => new Mercedes(), bmw: () => new Bmw(), f1: () => new F1(), isro: () => new Isro(), fal: () => new Fal(),
  bulb: () => new Bulb(), envelope: () => new Envelope(), speaker: () => new Speaker(), sneaker: () => new Sneaker(),
  helmet: () => new Helmet(), play: () => new Play(), bowl: () => new Bowl(), plane: () => new Plane(),
};
export { Spring };
