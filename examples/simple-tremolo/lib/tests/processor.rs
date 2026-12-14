//! The processor, tested in plain Rust: `cargo test --manifest-path lib/Cargo.toml`.

use plugin::PluginProcessor;
use soundor::testing::TestProcessor;

/// A constant input of 1, so the output is the gain the tremolo applied.
fn ones(frames: usize) -> Vec<f32> {
    vec![1.0; frames]
}

fn tremolo(sample_rate: f64, rate: f64, depth: f64, mix: f64) -> TestProcessor<PluginProcessor> {
    TestProcessor::<PluginProcessor>::new()
        .sample_rate(sample_rate)
        .block_size(512)
        .parameter("rate", rate)
        .parameter("depth", depth)
        .parameter("mix", mix)
        .build()
}

#[test]
fn leaves_the_signal_unchanged_at_0_percent_depth() {
    let mut processor = tremolo(48_000.0, 4.0, 0.0, 100.0);
    let input: Vec<f32> = (0..4_800).map(|i| (i as f32 * 0.05).sin()).collect();
    let output = processor.process(std::slice::from_ref(&input));
    assert_eq!(output[0], input);
}

#[test]
fn leaves_the_signal_unchanged_at_0_percent_mix() {
    let mut processor = tremolo(48_000.0, 4.0, 100.0, 0.0);
    let input: Vec<f32> = (0..4_800).map(|i| (i as f32 * 0.05).sin()).collect();
    let output = processor.process(std::slice::from_ref(&input));
    assert_eq!(output[0], input);
}

#[test]
fn dips_rate_times_a_second_at_every_sample_rate() {
    for sample_rate in [44_100.0, 48_000.0, 96_000.0] {
        let mut processor = tremolo(sample_rate, 4.0, 100.0, 100.0);
        let frames = sample_rate as usize; // one second
        let output = processor.process(&[ones(frames)]);
        let period = sample_rate / 4.0;
        for cycle in 0..4 {
            let top = (cycle as f64 * period) as usize;
            let bottom = ((cycle as f64 + 0.5) * period) as usize;
            assert!(
                output[0][top] > 0.999,
                "{sample_rate} Hz, top {cycle}: {}",
                output[0][top]
            );
            assert!(
                output[0][bottom] < 0.001,
                "{sample_rate} Hz, bottom {cycle}: {}",
                output[0][bottom]
            );
        }
    }
}

#[test]
fn depth_sets_how_far_the_volume_dips() {
    let mut processor = tremolo(48_000.0, 4.0, 50.0, 100.0);
    let output = processor.process(&[ones(48_000)]);
    let lowest = output[0].iter().copied().fold(f32::MAX, f32::min);
    assert!((lowest - 0.5).abs() < 1e-3, "{lowest}");
}

#[test]
fn mix_blends_the_dry_signal_back_in() {
    // Full depth at half mix: the quietest point is half the input.
    let mut processor = tremolo(48_000.0, 4.0, 100.0, 50.0);
    let output = processor.process(&[ones(48_000)]);
    let lowest = output[0].iter().copied().fold(f32::MAX, f32::min);
    assert!((lowest - 0.5).abs() < 1e-3, "{lowest}");
}

#[test]
fn never_amplifies_and_stays_finite_at_the_extremes() {
    for rate in [0.1, 12.0] {
        for depth in [0.0, 100.0] {
            for mix in [0.0, 100.0] {
                let mut processor = tremolo(48_000.0, rate, depth, mix);
                let input: Vec<f32> = (0..9_600)
                    .map(|i| if i % 2 == 0 { 1.0 } else { -1.0 })
                    .collect();
                let output = processor.process(&[input]);
                for sample in &output[0] {
                    assert!(
                        sample.is_finite() && sample.abs() <= 1.0,
                        "{rate} {depth} {mix}: {sample}"
                    );
                }
            }
        }
    }
}

#[test]
fn modulates_both_stereo_channels_together() {
    let mut processor = TestProcessor::<PluginProcessor>::new()
        .channels(2)
        .parameter("depth", 100.0)
        .build();
    let output = processor.process(&[ones(9_600), ones(9_600)]);
    assert_eq!(output[0], output[1]);
}

#[test]
fn keeps_its_phase_across_blocks_of_any_size() {
    let whole = tremolo(48_000.0, 5.0, 80.0, 100.0).process(&[ones(4_800)]);
    for block_size in [1, 37, 64, 511] {
        let mut processor = TestProcessor::<PluginProcessor>::new()
            .sample_rate(48_000.0)
            .block_size(block_size)
            .parameter("rate", 5.0)
            .parameter("depth", 80.0)
            .build();
        let split = processor.process(&[ones(4_800)]);
        for (a, b) in whole[0].iter().zip(&split[0]) {
            assert!((a - b).abs() < 1e-5, "block size {block_size}: {a} != {b}");
        }
    }
}

#[test]
fn smooths_a_jump_in_depth() {
    let mut processor = tremolo(48_000.0, 0.1, 0.0, 100.0);
    processor.process(&[ones(4_800)]);
    // At 0.1 Hz the oscillator barely moves in a block: a sudden jump to
    // 100 % depth must glide rather than step.
    processor.set_parameter("depth", 100.0);
    let output = processor.process(&[ones(480)]);
    for pair in output[0].windows(2) {
        assert!(
            (pair[0] - pair[1]).abs() < 0.01,
            "{} -> {}",
            pair[0],
            pair[1]
        );
    }
}

const SINE: f64 = 0.0;
const TRIANGLE: f64 = 1.0;
const SQUARE: f64 = 2.0;

fn shape(waveform: f64, rate: f64) -> Vec<f32> {
    let mut processor = TestProcessor::<PluginProcessor>::new()
        .sample_rate(48_000.0)
        .parameter("rate", rate)
        .parameter("depth", 100.0)
        .parameter("waveform", waveform)
        .build();
    processor.process(&[ones(48_000)]).remove(0)
}

#[test]
fn the_triangle_falls_and_rises_in_straight_lines() {
    // 1 Hz: a cycle is 48,000 samples, quietest at 24,000.
    let output = shape(TRIANGLE, 1.0);
    for (frame, expected) in [
        (0, 1.0),
        (6_000, 0.75),
        (12_000, 0.5),
        (24_000, 0.0),
        (36_000, 0.5),
    ] {
        let sample = output[frame];
        assert!(
            (sample - expected).abs() < 1e-3,
            "frame {frame}: {sample} != {expected}"
        );
    }
}

#[test]
fn the_square_switches_between_loud_and_quiet_in_short_ramps() {
    let output = shape(SQUARE, 1.0);
    // Loud for the first quarter, quiet for the middle half, loud again.
    for frame in [0, 11_000, 37_000, 47_000] {
        assert!(output[frame] > 0.999, "frame {frame}: {}", output[frame]);
    }
    for frame in [13_000, 24_000, 35_000] {
        assert!(output[frame] < 0.001, "frame {frame}: {}", output[frame]);
    }
    // Each edge takes 2 ms (96 samples), never a jump.
    let biggest_step = output
        .windows(2)
        .map(|pair| (pair[0] - pair[1]).abs())
        .fold(0.0, f32::max);
    assert!(biggest_step <= 1.0 / 96.0 + 1e-4, "{biggest_step}");
}

#[test]
fn every_waveform_starts_loud_and_dips_at_the_same_time() {
    for waveform in [SINE, TRIANGLE, SQUARE] {
        let output = shape(waveform, 4.0);
        assert!(output[0] > 0.999, "waveform {waveform}");
        assert!(output[6_000] < 0.001, "waveform {waveform}");
    }
}

#[test]
fn changing_the_waveform_crossfades_instead_of_jumping() {
    let mut processor = TestProcessor::<PluginProcessor>::new()
        .sample_rate(48_000.0)
        .block_size(64)
        .parameter("rate", 2.0)
        .parameter("depth", 100.0)
        .build();
    // A sixth of a cycle in, the sine and the square are far apart.
    let before = processor.process(&[ones(4_000)]).remove(0);
    processor.set_parameter("waveform", SQUARE);
    let after = processor.process(&[ones(4_000)]).remove(0);
    let mut joined = before;
    joined.extend(after);
    // Without a crossfade the gain would leap from 0.75 to 1 here.
    let switch = (joined[4_000] - joined[3_999]).abs();
    assert!(switch < 0.002, "{switch}");
    // Nothing steeper than the square's own 2 ms edges.
    let biggest_step = joined
        .windows(2)
        .map(|pair| (pair[0] - pair[1]).abs())
        .fold(0.0, f32::max);
    assert!(biggest_step <= 1.0 / 96.0 + 1e-4, "{biggest_step}");
}

#[test]
fn publishes_where_the_oscillator_is_for_the_editor() {
    let mut processor = tremolo(48_000.0, 4.0, 100.0, 100.0);
    assert_eq!(processor.stream("position"), None);
    // 0.3 s at 4 Hz is 1.2 cycles: 0.2 of the way into the second.
    processor.process(&[ones(14_400)]);
    let position = processor.stream("position").expect("a published position");
    assert!((position - 1.2).abs() < 1e-4, "position {position}");
}

#[test]
fn publishes_no_phase_while_the_input_is_silent() {
    let mut processor = tremolo(48_000.0, 4.0, 100.0, 100.0);
    // Silence from the start: nothing for the dial.
    processor.process(&[vec![0.0; 4_800]]);
    assert_eq!(processor.stream("position"), None);
    // Sound: the phase, 0.1 s plus 0.1 s at 4 Hz in.
    processor.process(&[ones(4_800)]);
    let playing = processor.stream("position").expect("a published phase");
    assert!((playing - 0.8).abs() < 1e-4, "phase {playing}");
    // Stopped: the oscillator runs on, but the last phase stays.
    processor.process(&[vec![0.0; 4_800]]);
    assert_eq!(processor.stream("position"), Some(playing));
}

/// Plays `seconds` from `time` through the processor, a block at a time, as
/// a host does with its transport playing; returns the gain of each sample.
fn play(processor: &mut TestProcessor<PluginProcessor>, time: f64, seconds: f64) -> Vec<f32> {
    let rate = processor.sample_rate();
    let frames = (seconds * rate).round() as usize;
    let mut gains = Vec::with_capacity(frames);
    let mut done = 0;
    while done < frames {
        let block = (frames - done).min(512);
        let transport = processor.transport_mut();
        transport.playing = true;
        transport.time_seconds = Some(time + done as f64 / rate);
        gains.extend(processor.process(&[ones(block)]).remove(0));
        done += block;
    }
    gains
}

#[test]
fn starts_the_song_at_its_loudest_and_follows_a_rewind() {
    let mut processor = tremolo(48_000.0, 4.0, 100.0, 100.0);
    let first = play(&mut processor, 0.0, 0.3);
    assert!((first[0] - 1.0).abs() < 1e-6, "{}", first[0]);
    let position = processor.stream("position").expect("a position");
    assert!((position - 1.2).abs() < 1e-4, "position {position}");

    // Back to the start: loudest again, and the dial's count starts over.
    let again = play(&mut processor, 0.0, 0.1);
    assert!((again[0] - 1.0).abs() < 1e-6, "{}", again[0]);
    assert_eq!(&again[..], &first[..again.len()]);
    let position = processor.stream("position").expect("a position");
    assert!((position - 0.4).abs() < 1e-4, "position {position}");
}

#[test]
fn moves_to_the_song_position_after_a_seek() {
    let mut processor = tremolo(48_000.0, 4.0, 100.0, 100.0);
    play(&mut processor, 0.0, 0.2);
    // 10.3 s at 4 Hz is 41.2 cycles; 0.05 s more makes 41.4.
    play(&mut processor, 10.3, 0.05);
    let position = processor.stream("position").expect("a position");
    assert!((position - 41.4).abs() < 1e-3, "position {position}");
}

#[test]
fn runs_on_smoothly_when_rate_changes_during_playback() {
    let mut processor = tremolo(48_000.0, 4.0, 100.0, 100.0);
    let mut gains = play(&mut processor, 0.0, 0.3);
    processor.set_parameter("rate", 7.0);
    gains.extend(play(&mut processor, 0.3, 0.3));
    // Following the song position would leap from 1.2 cycles to 2.1 here;
    // running on, no sample moves the gain more than the LFO itself does.
    let biggest_step = gains
        .windows(2)
        .map(|pair| (pair[0] - pair[1]).abs())
        .fold(0.0, f32::max);
    assert!(biggest_step < 0.001, "{biggest_step}");
}

#[test]
fn runs_freely_without_a_playing_transport() {
    let mut processor = tremolo(48_000.0, 4.0, 100.0, 100.0);
    processor.transport_mut().time_seconds = Some(5.0);
    // Stopped: the position the host reports doesn't move the oscillator.
    processor.process(&[ones(14_400)]);
    let position = processor.stream("position").expect("a position");
    assert!((position - 1.2).abs() < 1e-4, "position {position}");
}

#[test]
fn runs_on_smoothly_when_the_host_updates_its_time_only_now_and_then() {
    // The Web host posts its transport to the audio thread once a screen
    // frame, about every 17 ms, while the processor runs every 128 samples:
    // most blocks see the same time as the one before, then it leaps ahead.
    let mut processor = TestProcessor::<PluginProcessor>::new()
        .sample_rate(48_000.0)
        .block_size(128)
        .parameter("rate", 4.0)
        .parameter("depth", 100.0)
        .parameter("mix", 100.0)
        .build();
    let rate = processor.sample_rate();
    let mut gains = Vec::new();
    let mut posted = 0.0;
    for block in 0..375 {
        let now = (block * 128) as f64 / rate;
        if now - posted >= 1.0 / 60.0 {
            posted = now;
        }
        let transport = processor.transport_mut();
        transport.playing = true;
        transport.time_seconds = Some(posted);
        gains.extend(processor.process(&[ones(128)]).remove(0));
    }
    // A 4 Hz sine at full depth moves the gain at most 2π × 4 / 2 / 48,000,
    // about 0.00026, from one sample to the next: anything more is a click.
    let biggest_step = gains
        .windows(2)
        .map(|pair| (pair[0] - pair[1]).abs())
        .fold(0.0, f32::max);
    assert!(biggest_step < 0.001, "{biggest_step}");
}
