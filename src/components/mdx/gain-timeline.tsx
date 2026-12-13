import { useId, useState } from 'react';

// One vertical stroke per time slice, showing the peak envelope rather
// than individual samples. A repeated pluck makes the chorus easy to compare.
function envelope(peak: (time: number) => number) {
  return Array.from({ length: 120 }, (_, i) => {
    const height = (44 * peak(i / 120)).toFixed(2);
    return `M${i * 5 + 2.5} -${height}V${height}`;
  }).join('');
}

export function GainTimeline({
  mode,
}: {
  readonly mode: 'automation' | 'tremolo';
}) {
  const id = useId();
  const chorus = mode === 'automation';
  const [value, setValue] = useState(chorus ? -6 : 3);
  const readout = chorus ? `${value} dB` : `${value} Hz`;
  const labels = chorus
    ? ['Verse', 'Chorus', 'Verse']
    : ['0 s', '0.5 s', '1 s'];
  function gain(t: number) {
    if (!chorus) return 0.6 - 0.4 * Math.cos(2 * Math.PI * value * t);
    // Ramp in and out over the edges of the chorus, in decibels.
    const depth = Math.max(0, Math.min(1, (t - 1 / 3) * 18, (2 / 3 - t) * 18));
    return 10 ** ((value * depth) / 20);
  }
  function input(t: number) {
    return chorus ? 0.92 * Math.exp(-1.7 * ((t * 12) % 1)) : 1;
  }
  return (
    <figure className="not-prose my-8 overflow-hidden rounded-md border text-sm tabular-nums">
      <div className="flex justify-between gap-2 p-4 font-medium">
        <label htmlFor={id}>
          {chorus ? 'Guitar gain in the chorus' : 'Tremolo speed'}
        </label>
        <output htmlFor={id}>{readout}</output>
      </div>
      <div className="bg-fd-muted/50 px-4 py-3">
        <div
          className={
            chorus ? 'grid grid-cols-3 text-center' : 'flex justify-between'
          }
        >
          {labels.map((text, i) => (
            <span key={i}>{text}</span>
          ))}
        </div>
        <svg
          viewBox="0 0 600 160"
          preserveAspectRatio="none"
          className="mt-2 h-40 w-full"
          role="img"
          aria-label={
            chorus
              ? `Guitar level dips to ${readout} during the chorus, then returns to zero dB.`
              : `The level swells ${value} times in one second.`
          }
        >
          {chorus && (
            <path
              d="M200 0V160 M400 0V160"
              stroke="currentColor"
              strokeDasharray="3 4"
              opacity=".4"
            />
          )}
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            points={Array.from(
              { length: 241 },
              (_, i) => `${i * 2.5},${(54 - 48 * gain(i / 240)).toFixed(2)}`,
            ).join(' ')}
          />
          <g
            transform="translate(0 110)"
            strokeWidth="3.5"
            stroke="currentColor"
          >
            <path
              d={envelope(input)}
              className="text-fd-muted-foreground"
              opacity=".35"
            />
            <path
              d={envelope((t) => input(t) * gain(t))}
              className="text-emerald-800 dark:text-emerald-300"
            />
          </g>
        </svg>
      </div>
      <div className="px-4 pt-2">
        <input
          id={id}
          type="range"
          min={chorus ? -18 : 1}
          max={chorus ? 0 : 6}
          value={value}
          aria-valuetext={readout}
          onChange={(event) => setValue(event.target.valueAsNumber)}
          className="h-9 w-full cursor-pointer accent-emerald-700 dark:accent-emerald-300"
        />
      </div>
      <figcaption className="px-4 pt-1 pb-4 text-fd-muted-foreground">
        {chorus
          ? 'Move the slider to lower the guitar during the chorus. The line shows the knob movement. The green bars show how much of each note comes through.'
          : 'The line shows the gain rising and falling over one second. Count the pulses in the green bars, then double the speed.'}
      </figcaption>
    </figure>
  );
}
