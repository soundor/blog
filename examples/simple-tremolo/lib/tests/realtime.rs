//! The processor runs on the audio thread, where an allocator call can take
//! a lock and miss the audio's deadline: it must make none while processing.

use plugin::PluginProcessor;
use soundor::testing::{CountingAllocator, TestProcessor};

#[global_allocator]
static ALLOCATOR: CountingAllocator = CountingAllocator;

#[test]
fn processing_does_not_allocate() {
    // Every path: each waveform, a change of waveform (its crossfade), and
    // settings that move while the smoothing follows them.
    for waveform in [0.0, 1.0, 2.0] {
        let mut processor = TestProcessor::<PluginProcessor>::new()
            .block_size(256)
            .build();
        let input = vec![0.5_f32; 4_096];
        processor.process(&[input.clone(), input.clone()]);
        processor.set_parameter("waveform", waveform);
        processor.set_parameter("rate", 12.0);
        processor.set_parameter("depth", 0.0);
        processor.set_parameter("mix", 50.0);
        processor.process(&[input.clone(), input]);
        assert_eq!(processor.allocations(), 0, "waveform {waveform}");
    }
    for block_size in [1, 64, 512, 4096] {
        let mut processor = TestProcessor::<PluginProcessor>::new()
            .block_size(block_size)
            .build();
        let input: Vec<f32> = (0..24_000)
            .map(|frame| (frame as f32 * 0.01).sin())
            .collect();
        processor.process(&[input.clone(), input]);
        assert_eq!(processor.allocations(), 0, "block size {block_size}");
    }
    // A playing transport, and a jump of it.
    let mut processor = TestProcessor::<PluginProcessor>::new()
        .block_size(256)
        .build();
    let input = vec![0.5_f32; 256];
    for time in [0.0, 256.0 / 48_000.0, 12.5] {
        let transport = processor.transport_mut();
        transport.playing = true;
        transport.time_seconds = Some(time);
        processor.process(&[input.clone(), input.clone()]);
    }
    assert_eq!(processor.allocations(), 0, "playing transport");
}
