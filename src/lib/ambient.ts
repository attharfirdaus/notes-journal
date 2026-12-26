"use client";

import {
  Activity, AudioLines, AudioWaveform, Bird, CloudRain, Coffee, Droplets, FlameKindling, MoonStar, Waves, Wind,
  type LucideIcon,
} from "lucide-react";

// Nature and rooms are real recordings: generated ones sound artificial. Sources and licences are in
// public/ambience/CREDITS.md. Plain noise is generated.

type Noise = "brown" | "pink" | "white";
export type LayerId =
  | "rain" | "waves" | "stream" | "wind" | "birds" | "summer-night" | "fireplace" | "coffee-shop" | Noise;

/** `loop` is the loop length of the recording in seconds. Without it the layer is generated noise. */
type LayerInfo = { id: LayerId; label: string; Icon: LucideIcon; loop?: number };

export const LAYER_GROUPS: { title: string; layers: LayerInfo[] }[] = [
  {
    title: "Outside",
    layers: [
      { id: "rain", label: "Rain", Icon: CloudRain, loop: 48 },
      { id: "waves", label: "Ocean waves", Icon: Waves, loop: 70 },
      { id: "stream", label: "Forest stream", Icon: Droplets, loop: 60 },
      { id: "wind", label: "Wind", Icon: Wind, loop: 60 },
      { id: "birds", label: "Morning birds", Icon: Bird, loop: 60 },
      { id: "summer-night", label: "Summer night", Icon: MoonStar, loop: 42 },
    ],
  },
  {
    title: "Indoors",
    layers: [
      { id: "fireplace", label: "Fireplace", Icon: FlameKindling, loop: 60 },
      { id: "coffee-shop", label: "Coffee shop", Icon: Coffee, loop: 60 },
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

/** Each recording carries this much of the other end of its loop on both sides, in seconds. */
const MARGIN = 0.25;

function noiseBuffer(ctx: AudioContext, kind: Noise, seconds = 4): AudioBuffer {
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

export class AmbientEngine {
  private ctx: AudioContext;
  private master: GainNode;
  private layers = new Map<LayerId, GainNode>();

  constructor() {
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.8;
    // Holds back the peaks when many layers play at once, instead of letting them clip.
    const limiter = new DynamicsCompressorNode(this.ctx, { threshold: -8, knee: 6, ratio: 20, attack: 0.003, release: 0.25 });
    this.master.connect(limiter).connect(this.ctx.destination);
  }

  private async recording(id: LayerId) {
    const res = await fetch(`/ambience/${id}.mp3`);
    if (!res.ok) throw new Error(`${id}: ${res.status}`);
    return this.ctx.decodeAudioData(await res.arrayBuffer());
  }

  private start(id: LayerId, buffer: AudioBuffer, out: GainNode, loop?: number) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    // A recording can arrive seconds after the click, so it eases in instead of breaking in.
    const fade = new GainNode(this.ctx, { gain: 0 });
    fade.gain.setValueAtTime(0, this.ctx.currentTime);
    fade.gain.linearRampToValueAtTime(1, this.ctx.currentTime + 1.5);
    fade.connect(out);
    if (loop) {
      src.loopStart = MARGIN;
      src.loopEnd = MARGIN + loop;
      src.connect(fade);
    } else {
      // Noise is denser than a recording, so it plays lower to sound as loud.
      const lower = new GainNode(this.ctx, { gain: 0.6 });
      const soft = new BiquadFilterNode(this.ctx, { type: "lowpass", frequency: id === "brown" ? 500 : 20000 });
      src.connect(soft).connect(lower).connect(fade);
    }
    src.start(0, loop ? MARGIN : 0);
  }

  async resume() {
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  async suspend() {
    if (this.ctx.state === "running") await this.ctx.suspend();
  }

  /** Returns a promise only when the recording still has to be fetched. It rejects if that fails. */
  setVolume(id: LayerId, v: number): Promise<void> | undefined {
    let out = this.layers.get(id);
    let loading: Promise<void> | undefined;
    if (!out && v > 0) {
      const gain = new GainNode(this.ctx, { gain: 0 });
      gain.connect(this.master);
      this.layers.set(id, gain);
      out = gain;
      const loop = LAYERS.find((l) => l.id === id)?.loop;
      if (loop) {
        loading = this.recording(id).then(
          (b) => this.start(id, b, gain, loop),
          (e) => {
            this.layers.delete(id); // so the next try fetches again
            throw e;
          },
        );
      } else this.start(id, noiseBuffer(this.ctx, id as Noise), gain);
    }
    out?.gain.setTargetAtTime(v, this.ctx.currentTime, 0.3);
    return loading;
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
    void this.ctx.close();
  }
}
