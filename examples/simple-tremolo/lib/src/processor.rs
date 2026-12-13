//! The plugin's audio processing. Soundor's runtimes run it: the VST3
//! plugin natively, the Web host compiled to WebAssembly, in an AudioWorklet.
//! Its parameters are soundor.config.ts's, typed: `ctx.params.rate`.

use soundor::choices::Waveform;
use soundor::prelude::*;

/// How long the smoothed settings take to settle about 63 % of the way to a
/// new value: short enough to feel immediate, long enough not to click.
const SMOOTHING_SECONDS: f64 = 0.01;

/// How long the square wave takes to go from loud to quiet and back. An
/// instant switch clicks; 2 ms still sounds like a hard on/off.
pub const SQUARE_EDGE_SECONDS: f64 = 0.002;

/// How long a change of waveform crossfades from the old shape to the new.
const CROSSFADE_SECONDS: f64 = 0.005;

/// A tremolo: turns the volume down and back up, `rate` times a second.
#[derive(Default)]
pub struct PluginProcessor {
    tremolo: Tremolo,
    /// The one-pole smoothing coefficient for this sample rate.
    smoothing: f32,
    /// How much a crossfade between waveforms advances each sample.
    crossfade_step: f32,
    sample_rate: f64,
}

impl Processor for PluginProcessor {
    fn prepare(&mut self, ctx: &PrepareContext) {
        self.sample_rate = ctx.sample_rate;
        self.smoothing = (-1.0 / (SMOOTHING_SECONDS * ctx.sample_rate)).exp() as f32;
        self.crossfade_step = (1.0 / (CROSSFADE_SECONDS * ctx.sample_rate)) as f32;
        // Start at the current settings, rather than gliding from zero, with
        // the volume at its loudest.
        self.tremolo = Tremolo {
            phase: 0.0,
            rate: f64::from(ctx.params.rate),
            depth: percent(ctx.params.depth),
            mix: percent(ctx.params.mix),
            waveform: ctx.params.waveform,
            previous: ctx.params.waveform,
            crossfade: 1.0,
        };
    }

    fn reset(&mut self) {
        self.tremolo.phase = 0.0;
        self.tremolo.crossfade = 1.0;
    }

    fn process(&mut self, ctx: &mut ProcessContext) {
        let settings = Settings {
            rate: f64::from(ctx.params.rate),
            depth: percent(ctx.params.depth),
            mix: percent(ctx.params.mix),
            sample_rate: self.sample_rate,
            smoothing: self.smoothing,
            crossfade_step: self.crossfade_step,
        };
        if ctx.params.waveform != self.tremolo.waveform {
            // Fade from the shape you hear now: the old one, or the blend
            // of an unfinished fade, rounded to whichever was louder in it.
            self.tremolo.previous = if self.tremolo.crossfade < 0.5 {
                self.tremolo.previous
            } else {
                self.tremolo.waveform
            };
            self.tremolo.waveform = ctx.params.waveform;
            self.tremolo.crossfade = 0.0;
        }
        let frames = ctx.audio.frames();
        // Every channel follows the same volume curve: each starts from the
        // block's first state, and the last one leaves the next block's.
        let mut end = self.tremolo;
        for channel in ctx.audio.channels() {
            let mut tremolo = self.tremolo;
            for sample in channel {
                *sample *= tremolo.next_gain(&settings);
            }
            end = tremolo;
        }
        if ctx.audio.channel_count() == 0 {
            for _ in 0..frames {
                end.next_gain(&settings);
            }
        }
        self.tremolo = end;
        // For the editor's dial, which follows the oscillator in time.
        ctx.streams.phase.publish(self.tremolo.phase as f32);
    }
}

/// One block's targets, and the coefficients for this sample rate.
struct Settings {
    rate: f64,
    depth: f32,
    mix: f32,
    sample_rate: f64,
    smoothing: f32,
    crossfade_step: f32,
}

/// The oscillator and the smoothed settings, one sample at a time.
#[derive(Clone, Copy, Default)]
struct Tremolo {
    /// Where the oscillator is in its cycle, from 0 to 1.
    phase: f64,
    /// In hertz.
    rate: f64,
    /// 0 to 1.
    depth: f32,
    /// 0 to 1.
    mix: f32,
    waveform: Waveform,
    /// The waveform a change fades from.
    previous: Waveform,
    /// From 0 (all `previous`) to 1 (all `waveform`).
    crossfade: f32,
}

impl Tremolo {
    /// The next sample's gain, moving each setting toward its target.
    fn next_gain(&mut self, target: &Settings) -> f32 {
        let keep = target.smoothing;
        self.rate = target.rate + (self.rate - target.rate) * f64::from(keep);
        self.depth = target.depth + (self.depth - target.depth) * keep;
        self.mix = target.mix + (self.mix - target.mix) * keep;

        let mut value = lfo(self.waveform, self.phase, self.rate);
        if self.crossfade < 1.0 {
            let from = lfo(self.previous, self.phase, self.rate);
            value = from + (value - from) * self.crossfade;
            self.crossfade = (self.crossfade + target.crossfade_step).min(1.0);
        }
        let gain = gain(value, self.depth, self.mix);

        if target.sample_rate > 0.0 {
            self.phase += self.rate / target.sample_rate;
            self.phase -= self.phase.floor();
        }
        gain
    }
}

/// The oscillator, from 0 (quietest) to 1 (loudest), at `phase` (0 to 1)
/// of its cycle. Every shape starts at its loudest and is quietest halfway.
/// `rate` sets how wide the square's edges are, a fixed time in seconds.
pub fn lfo(waveform: Waveform, phase: f64, rate: f64) -> f32 {
    let value = match waveform {
        Waveform::Sine => 0.5 + 0.5 * (std::f64::consts::TAU * phase).cos(),
        Waveform::Triangle => 2.0 * (phase - 0.5).abs(),
        Waveform::Square => {
            // Loud for the first and last quarters, quiet in the middle,
            // with a straight ramp SQUARE_EDGE_SECONDS long between them.
            let width = (SQUARE_EDGE_SECONDS * rate).clamp(1e-6, 0.5);
            ((phase - 0.5).abs() - 0.25) / width + 0.5
        }
    };
    value.clamp(0.0, 1.0) as f32
}

/// The gain for an oscillator value: depth sets how far the tremolo dips,
/// mix how much of it you hear against the dry signal. Never above 1.
pub fn gain(lfo: f32, depth: f32, mix: f32) -> f32 {
    let wet = 1.0 - depth * (1.0 - lfo);
    (1.0 - mix) + mix * wet
}

fn percent(value: f32) -> f32 {
    (value / 100.0).clamp(0.0, 1.0)
}
