import { useState } from 'react';

const samples = [0.2, 0.6, 0.4, 0, -0.4, -0.6, -0.2, 0.2];

export function SamplePlot() {
  const [index, select] = useState(1);
  const input = samples[index]!;
  return (
    <figure className="not-prose my-8 overflow-hidden rounded-md border text-sm tabular-nums">
      <div className="flex flex-wrap justify-between gap-2 p-4">
        <span>
          Sample {index + 1} of {samples.length}
        </span>
        <output className="font-medium text-emerald-800 dark:text-emerald-300">
          {input} × 0.5 = {input * 0.5}
        </output>
      </div>
      <div
        className="relative flex bg-fd-muted/50 px-1"
        role="group"
        aria-label="Select a sample to halve its amplitude"
      >
        <div className="absolute inset-x-0 top-1/2 border-t border-fd-muted-foreground/60" />
        {samples.map((sample, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Sample ${i + 1}: ${sample}`}
            aria-pressed={i === index}
            onClick={() => select(i)}
            className="relative h-44 flex-1 cursor-pointer text-emerald-800 hover:bg-fd-accent focus-visible:-outline-offset-2 aria-pressed:bg-emerald-700/10 dark:text-emerald-300 dark:aria-pressed:bg-emerald-300/10"
          >
            <span
              className="absolute left-1/2 w-px bg-current"
              style={{
                top: `${50 - Math.max(0, sample) * 55}%`,
                height: `${Math.abs(sample) * 55}%`,
              }}
            />
            <span
              className="absolute left-1/2 size-2.5 -translate-1/2 rounded-full bg-current"
              style={{ top: `${50 - sample * 55}%` }}
            />
            {i === index && (
              <span
                className="absolute left-1/2 size-3 -translate-1/2 rotate-45 border-2 border-current bg-fd-background"
                style={{ top: `${50 - sample * 0.5 * 55}%` }}
              />
            )}
            <span
              className="absolute inset-x-0 text-xs sm:text-sm"
              style={{
                top: `calc(${50 - sample * 55}% + ${sample < 0 ? 8 : -27}px)`,
              }}
            >
              {sample}
            </span>
          </button>
        ))}
      </div>
      <figcaption className="p-4 text-fd-muted-foreground">
        Select a dot to see where it lands at half amplitude. The diamond marks
        the result. At zero, the two coincide.
      </figcaption>
    </figure>
  );
}
