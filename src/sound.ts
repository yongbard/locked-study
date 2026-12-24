// Web Audio 합성 소리. 파일 없음.
let ctx: AudioContext | null = null, out: GainNode;
export let muted = false;
export function setMuted(m: boolean) { muted = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : .7, ctx.currentTime, .05); }
export function startAudio() {
  if (ctx) { void ctx.resume(); return; }
  ctx = new AudioContext();
  out = ctx.createGain(); out.gain.value = muted ? 0 : .7; out.connect(ctx.destination);
  // 낮게 깔리는 방 소리
  const src = noise(4); src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170;
  const g = ctx.createGain(); g.gain.value = .16;
  src.connect(f).connect(g).connect(out); src.start();
}
function noise(sec: number) {
  const b = ctx!.createBuffer(1, ctx!.sampleRate * sec, ctx!.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx!.createBufferSource(); s.buffer = b; return s;
}
function tone(freq: number, dur: number, vol: number, delay = 0, type: OscillatorType = 'sine') {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur);
}
function burst(freq: number, dur: number, vol: number, delay = 0, q = 1.5) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, s = noise(dur), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t);
}
/** 뒤에 깔리는 소리: 비, 바람. 빈 글이면 끈다 */
let bed: { s: AudioBufferSourceNode; g: GainNode } | null = null;
export function ambience(kind: '' | 'rain' | 'wind') {
  if (!ctx) return; if (bed) { const b = bed; b.g.gain.setTargetAtTime(0, ctx.currentTime, .4); b.s.stop(ctx.currentTime + 2.5); bed = null; } if (!kind) return;
  const s = noise(4), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.loop = true; f.type = kind === 'rain' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'rain' ? 1900 : 420; g.gain.value = 0; g.gain.setTargetAtTime(kind === 'rain' ? .07 : .12, ctx.currentTime, .8); s.connect(f).connect(g).connect(out); s.start(); bed = { s, g };
}
export const sfx = {
  train: () => { burst(150, 4.5, .9, 0, .8); for (let i = 0; i < 14; i++) { burst(320, .09, .5, .3 + i * .3); burst(260, .09, .4, .42 + i * .3); } tone(311, 1.6, .07, .2, 'triangle'); tone(392, 1.6, .06, .2, 'triangle'); },
  /** 장면에 까는 느린 가락 */
  theme: () => { [392, 440, 523, 659, 587, 523, 440, 392, 523, 587, 784, 659].forEach((f, i) => { tone(f, 3, .06, i * .62); tone(f / 2, 3.4, .035, i * .62, 'triangle'); }); },
  key: () => { tone(770, .12, .08); tone(1336, .12, .06); },
  tick: () => { burst(3200, .03, .5, 0, 4); tone(1700, .05, .05); },
  clunk: () => { burst(420, .14, 1.1); tone(95, .25, .5); tone(610, .3, .06); },
  slide: () => { for (let i = 0; i < 9; i++) burst(700 + i * 50, .09, .22, i * .06); },
  solve: () => { sfx.clunk(); [523, 784, 1047, 1568].forEach((f, i) => { tone(f, 1.8, .11, .25 + i * .13); tone(f * 2.76, .7, .02, .25 + i * .13); }); },
  pick: () => { tone(1320, .5, .1); tone(1980, .7, .07, .07); },
  wind: () => { for (let i = 0; i < 14; i++) burst(2400 + (i % 2) * 500, .035, .5, i * .085, 5); },
  lamp: () => { burst(1500, .05, .6, 0, 3); burst(300, .3, .2, .03); },
  bell: (f: number) => { tone(f, 1.6, .16); tone(f * 2.76, .8, .05); tone(f * 5.4, .3, .02); },
  door: () => { for (let i = 0; i < 26; i++) tone(170 + Math.sin(i * .9) * 28 + i * 3, .12, .045, i * .07, 'sawtooth'); burst(220, 1.4, .3); },
};
