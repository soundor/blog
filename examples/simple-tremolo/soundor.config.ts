import { defineSoundorConfig } from '@soundor/config';
import { vst3Runtime } from '@soundor/vst3-runtime';
import { webRuntime } from '@soundor/web-runtime';

export default defineSoundorConfig({
  plugin: {
    // A stable, globally unique reverse-DNS id. Never change it after release:
    // hosts and saved sessions identify the plugin by it.
    id: 'com.example.simple-tremolo',
    name: 'Simple Tremolo',
    kind: 'effect',
    categories: ['modulation'],
  },
  audio: {
    buses: {
      input: { direction: 'input', name: 'Input' },
      output: { direction: 'output', name: 'Output' },
    },
    layouts: {
      mono: { input: 'mono', output: 'mono' },
      stereo: { input: 'stereo', output: 'stereo' },
    },
    defaultLayout: 'stereo',
  },
  editor: { width: 640, height: 360 },
  native: {
    streams: {
      // How far the oscillator has come at the end of each block, in
      // cycles: the whole part counts them, wrapping at 27,720, and the
      // fraction is where it is in the current one. The dial's dot follows
      // it in time with the sound.
      position: { type: 'float32' },
    },
  },
  // The web runtime plays the article's preview, with the input in web/.
  runtimes: [vst3Runtime(), webRuntime({ inputs: './web/loop.js' })],
  schema: {
    parameters: {
      // How many times a second the volume goes down and back up.
      rate: {
        type: 'float32',
        label: 'Rate',
        min: 0.1,
        max: 12,
        default: 4,
        step: 0.01,
        unit: 'Hz',
        mapping: 'log',
      },
      // How far the volume dips: 0 % leaves it alone, 100 % reaches silence.
      depth: {
        type: 'float32',
        label: 'Depth',
        min: 0,
        max: 100,
        default: 75,
        step: 0.1,
        unit: '%',
      },
      // The tremolo's share of the output, against the untouched input.
      mix: {
        type: 'float32',
        label: 'Mix',
        min: 0,
        max: 100,
        default: 100,
        step: 0.1,
        unit: '%',
      },
      // The shape the volume follows. Hosts save the option's position:
      // add new shapes at the end.
      waveform: {
        type: 'choice',
        label: 'Waveform',
        options: [
          { value: 'sine', label: 'Sine' },
          { value: 'triangle', label: 'Triangle' },
          { value: 'square', label: 'Square' },
        ],
        default: 'sine',
      },
    },
  },
});
