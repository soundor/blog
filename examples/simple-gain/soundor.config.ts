import { defineSoundorConfig } from '@soundor/config';
import { vst3Runtime } from '@soundor/vst3-runtime';
import { webRuntime } from '@soundor/web-runtime';

export default defineSoundorConfig({
  plugin: {
    // A stable, globally unique reverse-DNS id. Never change it after release:
    // hosts and saved sessions identify the plugin by it.
    id: 'com.example.simple-gain',
    name: 'Simple Gain',
  },
  editor: { width: 336, height: 184 },
  // The web runtime plays the article's preview, with the input in web/.
  runtimes: [vst3Runtime(), webRuntime({ inputs: './web/loop.js' })],
  schema: {
    parameters: {
      // In decibels: lib/src/processor.rs converts it to a linear gain.
      gain: {
        type: 'float32',
        label: 'Gain',
        min: -60,
        max: 12,
        default: 0,
        step: 0.1,
        unit: 'dB',
      },
      mute: { type: 'boolean', label: 'Mute', default: false },
    },
  },
});
