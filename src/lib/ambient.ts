"use client";

import {
  Activity, AudioLines, AudioWaveform, Bell, CloudRain, Droplets, FlameKindling, MoonStar, Music2, TrainFront, Waves,
  Wind, type LucideIcon,
} from "lucide-react";

// Procedurally generated ambience. No audio files, no licensing questions.
//
// Every sound here is steady, wordless and free of sudden loud moments, so it stays in the background while
// someone reads or thinks. Keep it that way when adding one.

export type LayerId =
  | "rain" | "ocean" | "stream" | "wind" | "crickets"
  | "fire" | "train" | "chords" | "bowls"
  | "brown" | "pink" | "white";

type LayerInfo = { id: LayerId; label: string; Icon: LucideIcon };

export const LAYER_GROUPS: { title: string; layers: LayerInfo[] }[] = [
  {
    title: "Outside",
    layers: [
      { id: "rain", label: "Rain", Icon: CloudRain },
      { id: "ocean", label: "Ocean waves", Icon: Waves },
      { id: "stream", label: "Stream", Icon: Droplets },
      { id: "wind", label: "Wind", Icon: Wind },
      { id: "crickets", label: "Night crickets", Icon: MoonStar },
    ],
  },
  {
    title: "Cosy and slow",
    layers: [
      { id: "fire", label: "Campfire", Icon: FlameKindling },
      { id: "train", label: "Night train", Icon: TrainFront },
      { id: "chords", label: "Slow chords", Icon: Music2 },
      { id: "bowls", label: "Singing bowls", Icon: Bell },
    ],
  },
  {
    title: "Steady noise",
    layers: [
      { id: "brown", label: "Deep hum", Icon: AudioWaveform },
      { id: "pink", label: "Soft static", Icon: AudioLines },
      { id: "white", label: "White noise", Icon: Activity },
    ],
  },
];

export const LAYERS = LAYER_GROUPS.flatMap((g) => g.layers);

const noise = () => Math.random() * 2 - 1;
const tone = (hz: number, t: number) => Math.sin(2 * Math.PI * hz * t);

/** Adds one short sound to a loop, `at` seconds in. What runs past the end wraps to the start, so the seam is silent. */
type Add = (at: number, seconds: number, sound: (t: number) => number) => void;

// Sounds made of separate events are painted once into a loop. The lengths differ, so a mix takes long to repeat.
const PAINTED = {
  crackle: {
    seconds: 23,
    paint: (add: Add) => {
      for (let n = 0; n < 23 * 7; n++) {
        const loud = 0.04 + 0.4 * Math.random() ** 4;
        const decay = 0.001 + 0.005 * Math.random();
        add(Math.random() * 23, decay * 6, (t) => noise() * loud * Math.exp(-t / decay));
      }
    },
  },
  bubbles: {
    seconds: 17,
    paint: (add: Add) => {
      for (let n = 0; n < 17 * 45; n++) {
        const hz = 350 + 1000 * Math.random() ** 2;
        const loud = 0.03 + 0.1 * Math.random();
        add(Math.random() * 17, 0.12, (t) => tone(hz * (1 + 3 * t), t) * loud * Math.min(1, t / 0.004) * Math.exp(-t / 0.022));
      }
    },
  },
  chirps: {
    seconds: 19,
    paint: (add: Add) => {
      for (const { hz, every, loud } of [{ hz: 3700, every: 0.95, loud: 0.1 }, { hz: 4150, every: 1.9, loud: 0.05 }]) {
        for (let at = 0; at < 18; at += every) {
          if (Math.random() < 0.2) continue;
          const start = at + Math.random() * 0.12;
          for (let p = 0; p < 4; p++) add(start + p * 0.036, 0.024, (t) => tone(hz, t) * loud * Math.sin((Math.PI * t) / 0.024) ** 2);
        }
      }
    },
  },
  rails: {
    seconds: 7.6,
    paint: (add: Add) => {
      for (let n = 0; n < 4; n++) {
        for (const [after, loud] of [[0, 0.4], [0.24, 0.28]]) {
          add(n * 1.9 + after, 0.5, (t) => tone(72, t) * loud * Math.min(1, t / 0.012) * Math.exp(-t / 0.07));
        }
      }
    },
  },
  bowls: {
    seconds: 42,
    paint: (add: Add) => {
      [196, 293.66, 220, 329.63, 196, 220].forEach((hz, n) => {
        for (const [ratio, loud, decay] of [[1, 0.3, 3.6], [2.76, 0.08, 1.8], [5.1, 0.02, 0.8]]) {
          add(n * 7 + Math.random(), decay * 6, (t) =>
            tone(hz * ratio, t) * loud * Math.min(1, t / 0.05) * (0.8 + 0.2 * tone(0.8, t)) * Math.exp(-t / decay));
        }
      });
    },
  },
};

function noiseBuffer(ctx: AudioContext, kind: "white" | "pink" | "brown", seconds = 4): AudioBuffer {
  const len = ctx.sampleRate * seconds;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let b0 = 0,
      b1 = 0,
      b2 = 0,
      b3 = 0,
      b4 = 0,
      b5 = 0,
      b6 = 0,
      last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === "white") out[i] = w * 0.5;
      else if (kind === "pink") {
        // Paul Kellet's refined pink noise filter.
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      } else {
        last = (last + 0.02 * w) / 1.02;
        out[i] = last * 3.5;
      }
    }
    // Slow noise ends far from where it began, which clicks at the seam. Lead the last 40 ms back to the start.
    if (kind === "brown") {
      const tail = Math.round(ctx.sampleRate * 0.04);
      const jump = out[len - 1] - out[0];
      for (let i = 1; i <= tail; i++) out[len - 1 - tail + i] -= (jump * i) / tail;
    }
  }
  return buf;
}

type Layer = { gain: GainNode; stop: () => void };

export class AmbientEngine {
  private ctx: AudioContext;
  private master: GainNode;
  private layers = new Map<LayerId, Layer>();
  private buffers = new Map<string, AudioBuffer>();

  constructor() {
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.8;
    // Holds back the peaks when many layers play at once, instead of letting them clip.
    const limiter = new DynamicsCompressorNode(this.ctx, { threshold: -8, knee: 6, ratio: 20, attack: 0.003, release: 0.25 });
    this.master.connect(limiter).connect(this.ctx.destination);
  }

  private buffer(kind: "white" | "pink" | "brown") {
    let b = this.buffers.get(kind);
    if (!b) {
      b = noiseBuffer(this.ctx, kind);
      this.buffers.set(kind, b);
    }
    return b;
  }

  private source(kind: "white" | "pink" | "brown") {
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer(kind);
    src.loop = true;
    return src;
  }

  private painted(name: keyof typeof PAINTED) {
    let b = this.buffers.get(name);
    if (!b) {
      const { seconds, paint } = PAINTED[name];
      const rate = 24000;
      b = this.ctx.createBuffer(1, Math.round(rate * seconds), rate);
      const out = b.getChannelData(0);
      paint((at, secs, sound) => {
        const start = Math.round(at * rate);
        for (let i = 0; i < secs * rate; i++) out[(start + i) % out.length] += sound(i / rate);
      });
      this.buffers.set(name, b);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = b;
    src.loop = true;
    return src;
  }

  private filter(type: BiquadFilterType, hz: number, q = 0.7) {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.Q.value = q;
    return f;
  }

  private level(v: number) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    return g;
  }

  private lfo(freq: number, depth: number, target: AudioParam) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.frequency.value = freq;
    g.gain.value = depth;
    osc.connect(g).connect(target);
    osc.start();
    return osc;
  }

  private build(id: LayerId): Layer {
    const out = this.ctx.createGain();
    out.gain.value = 0;
    out.connect(this.master);
    const nodes: AudioScheduledSourceNode[] = [];

    if (id === "white" || id === "pink") {
      const s = this.source(id);
      s.connect(out);
      nodes.push(s);
    } else if (id === "brown") {
      const s = this.source("brown");
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 500;
      s.connect(lp).connect(out);
      nodes.push(s);
    } else if (id === "rain") {
      const s = this.source("pink");
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 500;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 7000;
      const shimmer = this.ctx.createGain();
      shimmer.gain.value = 0.85;
      s.connect(hp).connect(lp).connect(shimmer).connect(out);
      nodes.push(s, this.lfo(0.23, 0.12, shimmer.gain));
      // Occasional heavier drops.
      const d = this.source("white");
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2500;
      bp.Q.value = 3;
      const dg = this.ctx.createGain();
      dg.gain.value = 0.25;
      d.connect(bp).connect(dg).connect(out);
      nodes.push(d, this.lfo(7.3, 0.2, dg.gain));
    } else if (id === "wind") {
      const s = this.source("brown");
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 420;
      bp.Q.value = 0.9;
      const g = this.ctx.createGain();
      g.gain.value = 1.2;
      s.connect(bp).connect(g).connect(out);
      nodes.push(s, this.lfo(0.07, 260, bp.frequency), this.lfo(0.11, 0.5, g.gain));
    } else if (id === "ocean") {
      // Two swells of different length, so the waves never fall into step.
      for (const [hz, loud] of [[0.095, 0.5], [0.067, 0.4]]) {
        const s = this.source("pink");
        const lp = this.filter("lowpass", 750);
        const g = this.level(loud);
        s.connect(lp).connect(g).connect(out);
        nodes.push(s, this.lfo(hz, 450, lp.frequency), this.lfo(hz, loud * 0.7, g.gain));
      }
    } else if (id === "stream") {
      const s = this.source("pink");
      s.connect(this.filter("bandpass", 900, 0.5)).connect(this.level(0.7)).connect(out);
      const b = this.painted("bubbles");
      b.connect(this.level(2.2)).connect(out);
      nodes.push(s, b);
    } else if (id === "crickets") {
      const s = this.source("brown");
      s.connect(this.filter("lowpass", 350)).connect(this.level(0.3)).connect(out);
      const c = this.painted("chirps");
      c.connect(out);
      nodes.push(s, c);
    } else if (id === "fire") {
      const s = this.source("brown");
      const g = this.level(0.5);
      s.connect(this.filter("lowpass", 300)).connect(g).connect(out);
      const c = this.painted("crackle");
      c.connect(this.filter("lowpass", 5000)).connect(out);
      nodes.push(s, this.lfo(0.31, 0.15, g.gain), c);
    } else if (id === "train") {
      const s = this.source("brown");
      const g = this.level(0.7);
      s.connect(this.filter("lowpass", 260)).connect(g).connect(out);
      const r = this.painted("rails");
      r.connect(out);
      nodes.push(s, this.lfo(0.13, 0.12, g.gain), r);
    } else if (id === "chords") {
      // Notes of one pentatonic scale swell at their own pace. Any of them sound well together, and the
      // pattern does not repeat, so there is no tune to follow.
      const lp = this.filter("lowpass", 900);
      lp.connect(out);
      [130.81, 196, 220, 261.63, 293.66, 329.63].forEach((hz, i) => {
        const o = this.ctx.createOscillator();
        o.type = "triangle";
        o.frequency.value = hz;
        const g = this.level(0.05);
        o.connect(g).connect(lp);
        nodes.push(o, this.lfo(1 / (17 + i * 5.3), 0.05, g.gain));
      });
    } else if (id === "bowls") {
      const b = this.painted("bowls");
      b.connect(out);
      nodes.push(b);
    }

    nodes.forEach((n) => {
      try {
        n.start();
      } catch {}
    });
    return {
      gain: out,
      stop: () =>
        nodes.forEach((n) => {
          try {
            n.stop();
          } catch {}
        }),
    };
  }

  async resume() {
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  async suspend() {
    if (this.ctx.state === "running") await this.ctx.suspend();
  }

  setVolume(id: LayerId, v: number) {
    let layer = this.layers.get(id);
    if (!layer && v > 0) {
      layer = this.build(id);
      this.layers.set(id, layer);
    }
    if (layer) layer.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.3);
  }

  setMaster(v: number) {
    this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2);
  }

  // Arpeggio diulang 3x (~4 detik) supaya terdengar meski sedang tidak di depan layar.
  chime(repeats = 3) {
    const t0 = this.ctx.currentTime;
    for (let r = 0; r < repeats; r++) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const t = t0 + r * 1.3 + i * 0.15;
        const decay = r === repeats - 1 && i === 3 ? 2 : 0.9;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = "triangle";
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        o.connect(g).connect(this.ctx.destination);
        o.start(t);
        o.stop(t + decay + 0.1);
      });
    }
  }

  close() {
    this.layers.forEach((l) => l.stop());
    void this.ctx.close();
  }
}
