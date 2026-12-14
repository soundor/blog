import { useId, useState, type ReactNode } from 'react';

type Shape = 'sine' | 'triangle' | 'square';

const shapes: readonly { value: Shape; label: string }[] = [
  { value: 'sine', label: 'Sine' },
  { value: 'triangle', label: 'Triangle' },
  { value: 'square', label: 'Square' },
];

/**
 * The volume curve, from 0 to 1, at `phase` (0 to 1) of a cycle: the same
 * shapes, and the same 2 ms square edges, as Simple Tremolo's processor
 * (examples/simple-tremolo/lib/src/processor.rs).
 */
function lfo(shape: Shape, phase: number, rate: number) {
  const value =
    shape === 'sine'
      ? 0.5 + 0.5 * Math.cos(2 * Math.PI * phase)
      : shape === 'triangle'
        ? 2 * Math.abs(phase - 0.5)
        : (Math.abs(phase - 0.5) - 0.25) / Math.min(0.002 * rate, 0.5) + 0.5;
  return Math.min(Math.max(value, 0), 1);
}

// One row of the drawing: 600 units wide, centred on `middle`.
function line(count: number, middle: number, y: (t: number) => number): string {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    return `${(t * 600).toFixed(1)},${(middle - y(t)).toFixed(2)}`;
  }).join(' ');
}

/** One labelled line of the drawing, 600 by 80 units, stretched to fit. */
function Row({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <div>
      <div className="text-fd-muted-foreground">{label}</div>
      <svg
        viewBox="0 0 600 80"
        preserveAspectRatio="none"
        className="h-16 w-full [&_*]:[vector-effect:non-scaling-stroke]"
        aria-hidden
        fill="none"
        stroke="currentColor"
      >
        {children}
      </svg>
    </div>
  );
}

/**
 * How a tremolo works, drawn rather than played: a steady tone, the volume
 * curve, and the tone with that curve applied, over one second. Not the
 * plugin itself: that is SimpleTremolo, in the web runtime.
 */
export function TremoloExplainer() {
  const id = useId();
  const [rate, setRate] = useState(3);
  const [depth, setDepth] = useState(75);
  const [shape, setShape] = useState<Shape>('sine');

  // The volume at time t (in seconds): 1 leaves the tone alone.
  const volume = (t: number) => {
    const cycles = t * rate;
    return 1 - (depth / 100) * (1 - lfo(shape, cycles % 1, rate));
  };
  // A steady tone, far slower than a real one so you can see its waves.
  const tone = (t: number) => Math.sin(2 * Math.PI * 36 * t);
  const lowest = Math.round(100 - depth);

  return (
    <figure className="not-prose my-8 overflow-hidden rounded-md border text-sm tabular-nums">
      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <div>
          <div className="flex justify-between gap-2 font-medium">
            <label htmlFor={`${id}-rate`}>Rate</label>
            <output htmlFor={`${id}-rate`}>{rate} times a second</output>
          </div>
          <input
            id={`${id}-rate`}
            type="range"
            min={1}
            max={8}
            value={rate}
            aria-valuetext={`${rate} times a second`}
            onChange={(event) => setRate(event.target.valueAsNumber)}
            className="h-9 w-full cursor-pointer accent-emerald-700 dark:accent-emerald-300"
          />
        </div>
        <div>
          <div className="flex justify-between gap-2 font-medium">
            <label htmlFor={`${id}-depth`}>Depth</label>
            <output htmlFor={`${id}-depth`}>{depth} %</output>
          </div>
          <input
            id={`${id}-depth`}
            type="range"
            min={0}
            max={100}
            step={5}
            value={depth}
            aria-valuetext={`${depth} percent`}
            onChange={(event) => setDepth(event.target.valueAsNumber)}
            className="h-9 w-full cursor-pointer accent-emerald-700 dark:accent-emerald-300"
          />
        </div>
        <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:col-span-2">
          <legend className="mb-2 font-medium">
            Shape of the volume curve
          </legend>
          {shapes.map(({ value, label }) => (
            <label
              key={value}
              className="flex cursor-pointer items-center gap-2"
            >
              <input
                type="radio"
                name={`${id}-shape`}
                value={value}
                checked={shape === value}
                onChange={() => setShape(value)}
                className="size-4 accent-emerald-700 dark:accent-emerald-300"
              />
              {label}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="bg-fd-muted/50 px-4 py-3">
        <div
          role="img"
          aria-label={`Over one second, a steady tone, a volume curve that dips ${rate} times to ${lowest} percent, and the tone with that volume: it swells and fades ${rate} times.`}
          className="grid gap-1"
        >
          <Row label="Original sound">
            <polyline
              className="text-fd-muted-foreground"
              strokeWidth="1.5"
              points={line(1200, 40, (t) => 36 * tone(t))}
            />
          </Row>
          <Row label="Volume">
            <path d="M0 4H600M0 76H600" strokeDasharray="3 4" opacity=".3" />
            <polyline
              strokeWidth="2"
              points={line(600, 76, (t) => 72 * volume(t))}
            />
          </Row>
          <Row label="Result">
            <polyline
              className="text-emerald-800 dark:text-emerald-300"
              strokeWidth="1.5"
              points={line(1200, 40, (t) => 36 * tone(t) * volume(t))}
            />
          </Row>
        </div>
        <div className="flex justify-between text-fd-muted-foreground">
          <span>0 s</span>
          <span>0.5 s</span>
          <span>1 s</span>
        </div>
      </div>
      <figcaption className="px-4 pt-3 pb-4 text-fd-muted-foreground">
        A drawing, not the plugin: the top line is a steady tone, the middle
        line its volume, and the green wave the two multiplied together. Real
        tones vibrate hundreds of times a second; this one is slowed down so you
        can see it.
      </figcaption>
    </figure>
  );
}
