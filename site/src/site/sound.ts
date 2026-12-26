/** Small plastic clicks, made on the spot. Off until the speaker is pressed. */
let ctx: AudioContext | null = null;
let on = false;
export const setSound = (v: boolean) => { on = v; if (v) { ctx ??= new AudioContext(); void ctx.resume(); } };

const tone = (at: number, f: number, to: number, len: number, gain: number, type: OscillatorType = "sine") => {
  const o = ctx!.createOscillator(), g = ctx!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(ctx!.destination); o.start(at); o.stop(at + len + 0.02);
};
const tick = (at: number, hz: number, gain: number) => {
  const n = Math.floor(ctx!.sampleRate * 0.018), b = ctx!.createBuffer(1, n, ctx!.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5);
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
  s.buffer = b; f.type = "bandpass"; f.frequency.value = hz; f.Q.value = 1.4; g.gain.value = gain;
  s.connect(f).connect(g).connect(ctx!.destination); s.start(at);
};
/** every machine has its own size of click */
const pitch = (name: string) => 0.8 + ([...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 9) * 0.06;
export const pressSound = (name: string) => { if (!on || !ctx) return; const t = ctx.currentTime, p = pitch(name); tick(t, 2300 * p, 0.5); tone(t, 210 * p, 120 * p, 0.05, 0.12); };
export const releaseSound = (name: string) => { if (!on || !ctx) return; const t = ctx.currentTime, p = pitch(name); tick(t, 3400 * p, 0.42); tone(t + 0.004, 330 * p, 260 * p, 0.09, 0.1, "triangle"); };
