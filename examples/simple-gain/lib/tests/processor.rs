//! The processor, tested in plain Rust: `cargo test --manifest-path lib/Cargo.toml`.

use plugin::PluginProcessor;
use soundor::testing::TestProcessor;

#[test]
fn mute_ramps_and_restores_the_latest_knob_setting() {
    let mut p = TestProcessor::<PluginProcessor>::new().build();
    let input = [vec![1.0; 4]];
    p.set_parameter("mute", 1.0);
    assert_eq!(p.process(&input)[0], [1.0, 0.75, 0.5, 0.25]);
    p.set_parameter("gain", -20.0);
    assert_eq!(p.process(&input)[0], [0.0; 4]);
    p.set_parameter("mute", 0.0);
    let fade = p.process(&input);
    for (sample, expected) in fade[0].iter().zip([0.0, 0.025, 0.05, 0.075]) {
        assert!((sample - expected).abs() < 1e-6);
    }
    assert!((p.process(&input)[0][0] - 0.1).abs() < 1e-6);
}

#[test]
fn opening_a_muted_project_starts_silent() {
    let mut p = TestProcessor::<PluginProcessor>::new()
        .parameter("mute", 1.0)
        .build();
    assert_eq!(p.process(&[vec![1.0; 4]])[0], [0.0; 4]);
}

#[test]
fn ramps_both_channels_and_settles() {
    let mut p = TestProcessor::<PluginProcessor>::new().build();
    let input = [vec![0.1; 64], vec![-0.1; 64]];
    assert_eq!(p.process(&input), input);
    let mut from = 1.0;
    for db in [12.0, -60.0, 0.0] {
        p.set_parameter("gain", db);
        let to = 10.0_f32.powf(db as f32 / 20.0);
        let ramp = p.process(&input);
        let stable = p.process(&input);
        for ch in 0..2 {
            for i in 0..64 {
                let expected = from + (to - from) * i as f32 / 64.0;
                assert!((ramp[ch][i] - input[ch][i] * expected).abs() < 1e-6);
                assert!((stable[ch][i] - input[ch][i] * to).abs() < 1e-6);
            }
        }
        from = to;
    }
}

#[test]
fn leaves_the_signal_unchanged_at_0_db() {
    let mut processor = TestProcessor::<PluginProcessor>::new()
        .parameter("gain", 0.0)
        .build();
    let output = processor.process(&[vec![1.0, 0.5, -1.0]]);
    assert_eq!(output[0], [1.0, 0.5, -1.0]);
}

#[test]
fn applies_the_gain_in_decibels() {
    let mut processor = TestProcessor::<PluginProcessor>::new()
        .sample_rate(48_000.0)
        .block_size(256)
        .parameter("gain", -20.0)
        .build();
    let output = processor.process(&[vec![1.0, 0.5, -1.0]]);
    // -20 dB is a tenth of the amplitude.
    for (sample, expected) in output[0].iter().zip([0.1, 0.05, -0.1]) {
        assert!((sample - expected).abs() < 1e-6, "{sample} != {expected}");
    }
}
