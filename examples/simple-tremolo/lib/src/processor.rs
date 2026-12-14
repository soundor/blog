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

/// Below this (about -100 dB), the input counts as silence: the dial stops.
const SILENCE: f32 = 1e-5;

/// The cycle count wraps here: 27,720 is a multiple of every whole number
/// up to 12, the most cycles the editor's dial shows in one turn.
pub const CYCLES: u32 = 27_720;

/// A transport more than this far from where the oscillator's own clock
/// puts it has jumped (a rewind, a seek, a loop), and the oscillator follows
/// it. Hosts report the time late or coarsely: the Web host posts it to the
/// audio thread about once a screen frame, 17 ms, so it is always behind.
const JUMP_SECONDS: f64 = 0.05;

/// A tremolo: turns the volume down and back up, `rate` times a second.
#[derive(Default)]
pub struct PluginProcessor {
    tremolo: Tremolo,
    /// The one-pole smoothing coefficient for this sample rate.
    smoothing: f32,
    /// How much a crossfade between waveforms advances each sample.
    crossfade_step: f32,
    sample_rate: f64,
    /// Where the transport will be at the next block if it plays on, while
    /// it plays.
    playhead: Option<f64>,
    /// The time the host last reported, while it plays: a host that reports
    /// the same time again has not caught up yet, rather than gone back.
    reported: Option<f64>,
}

impl Processor for PluginProcessor {
    fn prepare(&mut self, ctx: &PrepareContext) {
        self.sample_rate = ctx.sample_rate;
        self.smoothing = (-1.0 / (SMOOTHING_SECONDS * ctx.sample_rate)).exp() as f32;
        self.crossfade_step = (1.0 / (CROSSFADE_SECONDS * ctx.sample_rate)) as f32;
        // Start at the current settings, rather than gliding from zero, with
        // the volume at its loudest.
        self.playhead = None;
        self.reported = None;
        self.tremolo = Tremolo {
            phase: 0.0,
            cycle: 0,
            rate: f64::from(ctx.params.rate),
            depth: percent(ctx.params.depth),
            mix: percent(ctx.params.mix),
            waveform: ctx.params.waveform,
            previous: ctx.params.waveform,
            crossfade: 1.0,
        };
    }

    fn reset(&mut self) {
        self.playhead = None;
        self.reported = None;
        self.tremolo.phase = 0.0;
        self.tremolo.cycle = 0;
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
        self.follow_transport(ctx.transport, settings.rate, frames);
        // Every channel follows the same volume curve: each starts from the
        // block's first state, and the last one leaves the next block's.
        let mut end = self.tremolo;
        let mut sounding = false;
        for channel in ctx.audio.channels() {
            let mut tremolo = self.tremolo;
            for sample in channel {
                sounding |= sample.abs() > SILENCE;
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
        // For the editor's dial, which follows the oscillator in time while
        // there is sound to hear: when the host stops, the dial stops too.
        if sounding {
            let position = f64::from(self.tremolo.cycle) + self.tremolo.phase;
            ctx.streams.position.publish(position as f32);
        }
    }
}

impl PluginProcessor {
    /// Keeps the oscillator in step with the song: when the transport starts
    /// or jumps, it moves to where it would be at that time, `time × rate`
    /// cycles from the timeline's start, so the song's start is always the
    /// loudest point. While the transport plays on, the oscillator runs on
    /// by itself, so changing Rate never makes it jump. Without a playing
    /// transport, it runs freely.
    fn follow_transport(&mut self, transport: &Transport, rate: f64, frames: usize) {
        let (true, Some(time)) = (transport.playing, transport.time_seconds) else {
            self.playhead = None;
            self.reported = None;
            return;
        };
        // Only a time the host has not reported before says where it is now;
        // until the next one, the oscillator's own clock runs on.
        let fresh = self.reported != Some(time);
        self.reported = Some(time);
        let now = match self.playhead {
            Some(expected) if !fresh => expected,
            Some(expected) if (time - expected).abs() <= JUMP_SECONDS => time,
            _ => {
                let cycles = time.max(0.0) * rate;
                self.tremolo.phase = cycles.fract();
                self.tremolo.cycle = (cycles.floor() % f64::from(CYCLES)) as u32;
                time
            }
        };
        if self.sample_rate > 0.0 {
            self.playhead = Some(now + frames as f64 / self.sample_rate);
        }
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
    /// Which cycle it is in, counting from 0 and wrapping at [`CYCLES`].
    cycle: u32,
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
            if self.phase >= 1.0 {
                self.phase -= 1.0;
                self.cycle = (self.cycle + 1) % CYCLES;
            }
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
