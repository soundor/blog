import { defineInput } from '@soundor/web-runtime/input';

// Original two-bar pluck pattern at 120 BPM. Peak <= 0.16 before DSP.
const notes = [
  110, 330, 440, 523, 147, 392, 330, 294, 131, 330, 392, 494, 98, 294, 392, 330,
];

export default [
  defineInput({
    id: 'pluck',
    label: 'Pluck loop',
    start({ context, destination, timeInSeconds }) {
      const rate = context.sampleRate;
      const buffer = context.createBuffer(1, rate * 4, rate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const beat = (4 * i) / rate;
        const t = (beat % 1) / 4;
        const phase = 2 * Math.PI * notes[Math.floor(beat)] * t;
        const envelope =
          Math.min(1, t * 250, (0.25 - t) * 50) * Math.exp(-10 * t);
        data[i] =
          envelope * (0.12 * Math.sin(phase) + 0.04 * Math.sin(2 * phase));
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(destination);
      source.start(0, timeInSeconds % buffer.duration);
      return () => {
        source.stop();
        source.disconnect();
      };
    },
  }),
];
