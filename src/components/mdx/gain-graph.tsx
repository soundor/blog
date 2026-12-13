import { useId, useState } from 'react';

// Leave room for +12 dB on a fixed ±1 scale.
const peak = 0.24;

function trace(multiplier: number) {
  return Array.from({ length: 321 }, (_, i) => {
    const sample = peak * Math.sin((i * Math.PI) / 40);
    return `${2 * i},${(90 - sample * 90 * multiplier).toFixed(3)}`;
  }).join(' ');
}

export function GainGraph() {
  const id = useId();
  const [db, setDb] = useState(-6);
  const linear = 10 ** (db / 20);
  const result = peak * linear;
  const value = `${db > 0 ? '+' : ''}${db.toFixed(1)} dB`;
  return (
    <figure className="not-prose my-8 overflow-hidden rounded-md border">
      <output
        htmlFor={id}
        className="flex items-end px-1 py-4 text-center text-base font-medium tabular-nums sm:px-6 sm:text-xl"
      >
        <span className="flex-1">
          <span className="flex items-center justify-center gap-2 text-xs font-normal text-fd-muted-foreground sm:text-sm">
            <span
              aria-hidden
              className="hidden w-6 border-t-2 border-dashed sm:block"
            />
            Input peak
          </span>
          {peak.toFixed(3)}
        </span>
        <span className="text-fd-muted-foreground">×</span>
        <span className="flex-1">
          <span className="block text-xs font-normal text-fd-muted-foreground sm:text-sm">
            Multiplier
          </span>
          {linear.toFixed(3)}
        </span>
        <span className="text-fd-muted-foreground">≈</span>
        <span className="flex-1 text-emerald-800 dark:text-emerald-300">
          <span className="flex items-center justify-center gap-2 text-xs font-normal sm:text-sm">
            <span aria-hidden className="hidden w-6 border-t-2 sm:block" />
            Output peak
          </span>
          {result.toFixed(result < 0.001 ? 5 : 3)}
        </span>
      </output>
      <svg
        viewBox="0 0 640 180"
        preserveAspectRatio="none"
        className="h-36 w-full bg-fd-muted/50"
        role="img"
        aria-label="Sine wave with dashed input and solid output at the same frequency"
      >
        <path
          stroke="currentColor"
          opacity=".15"
          d="M0 90H640 M0 45H640 M0 135H640 M160 0V180 M320 0V180 M480 0V180"
        />
        <g fill="none" stroke="currentColor" strokeWidth="2">
          <polyline
            vectorEffect="non-scaling-stroke"
            points={trace(1)}
            className="text-fd-muted-foreground"
            strokeDasharray="4 5"
          />
          <polyline
            vectorEffect="non-scaling-stroke"
            points={trace(linear)}
            className="text-emerald-800 dark:text-emerald-300"
          />
        </g>
      </svg>
      <div className="px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between text-sm">
          <label htmlFor={id} className="font-medium tabular-nums">
            Gain: {value}
          </label>
          <button
            type="button"
            className="min-h-8 cursor-pointer text-fd-muted-foreground underline underline-offset-4"
            onClick={() => setDb(0)}
          >
            Reset to 0 dB
          </button>
        </div>
        <input
          id={id}
          className="h-9 w-full cursor-pointer accent-emerald-700 dark:accent-emerald-300"
          type="range"
          min={-60}
          max={12}
          step={0.1}
          value={db}
          aria-valuetext={value}
          onChange={(event) => setDb(event.target.valueAsNumber)}
        />
        <div className="flex justify-between text-sm text-fd-muted-foreground">
          <span>−60 dB</span>
          <span>+12 dB</span>
        </div>
      </div>
    </figure>
  );
}
