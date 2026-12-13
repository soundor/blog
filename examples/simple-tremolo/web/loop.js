import { defineInput } from '@soundor/web-runtime/input';

// An original four-chord pad, two seconds a chord: Am7, Fmaj7, C, G.
// Sustained notes make the tremolo easy to hear. Peak <= 0.2 before DSP.
const chords = [
  [220, 261.63, 329.63, 392],
  [174.61, 220, 261.63, 329.63],
  [130.81, 196, 261.63, 329.63],
  [196, 246.94, 293.66, 392],
];
const seconds = 2;

export default [
  defineInput({
    id: 'pad',
    label: 'Chord loop',
    start({ context, destination, timeInSeconds }) {
      const rate = context.sampleRate;
      const length = rate * seconds * chords.length;
      const buffer = context.createBuffer(1, length, rate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        const t = (i / rate) % seconds;
        const notes = chords[Math.floor(i / rate / seconds)];
        // A soft attack, a long sustain and a short release into the next chord.
        const envelope = Math.min(1, t / 0.08, (seconds - t) / 0.06);
        let sample = 0;
        for (const frequency of notes) {
          const phase = 2 * Math.PI * frequency * (i / rate);
          sample +=
            Math.sin(phase) +
            0.3 * Math.sin(2 * phase) +
            0.1 * Math.sin(3 * phase);
        }
        data[i] = 0.035 * envelope * sample;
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
