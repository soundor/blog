import { ArrowRight, Guitar, MicVocal, Piano } from 'lucide-react';
import { useState } from 'react';

// Illustrative peak envelopes, not recordings. Draw the same clip on both
// sides of an insert so only its vertical scale changes with the gain.
function peaks(level: (i: number) => number) {
  return Array.from({ length: 96 }, (_, i) => {
    const height = Math.round(level(i) * (20 + 7 * Math.cos(i * 7.3)));
    return `M${2 * i + 1} -${height}V${height}`;
  }).join('');
}

const guitar = peaks((i) => Math.exp(-(i % 12) / 6));
const vocal = peaks((i) => {
  const phrase = i % 48;
  return phrase < 7 || phrase > 41
    ? 0
    : Math.sin(((phrase - 7) * Math.PI) / 34) *
        (0.7 + 0.3 * Math.cos(i * 0.55));
});
const piano = peaks((i) => Math.exp(-(i % 24) / 9));

function Wave({ path, db = 0 }: { path: string; db?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 -30 192 60"
      preserveAspectRatio="none"
      className="h-14 w-full rounded bg-current/10"
    >
      <path d="M0 0H192" stroke="currentColor" opacity=".55" />
      <path
        d={path}
        transform={`scale(1 ${10 ** (db / 20)})`}
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

const lanes = [
  {
    name: 'Guitar',
    Icon: Guitar,
    path: guitar,
    color: 'text-emerald-800 dark:text-emerald-300',
  },
  {
    name: 'Vocal',
    Icon: MicVocal,
    path: vocal,
    color: 'text-indigo-800 dark:text-indigo-300',
  },
];

const grid =
  'grid grid-cols-[minmax(0,1fr)_6.5rem_minmax(0,1fr)] items-center gap-x-1 sm:grid-cols-[1fr_10rem_1fr] sm:gap-x-3';

export function TrackRouting() {
  const [track, setTrack] = useState('Guitar');
  return (
    <figure className="not-prose my-8 overflow-hidden rounded-md border text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-fd-muted/40 p-3 sm:px-5">
        <span>Put Simple Gain on</span>
        <div
          className="flex gap-1"
          role="group"
          aria-label="Track with Simple Gain"
        >
          {['Guitar', 'Vocal', 'Neither'].map((name) => (
            <button
              type="button"
              key={name}
              onClick={() => setTrack(name)}
              aria-pressed={track === name}
              className="min-h-10 cursor-pointer rounded px-3 hover:bg-fd-accent aria-pressed:bg-fd-foreground aria-pressed:text-fd-background"
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-3 p-3 sm:p-5" aria-hidden="true">
        <div
          className={`${grid} text-center text-xs text-fd-muted-foreground sm:text-sm`}
        >
          <span>Recording</span>
          <span>Effect</span>
          <span>To the mix</span>
        </div>
        {lanes.map(({ name, Icon, color, path }) => (
          <div className={color} key={name}>
            <div className="mb-1 flex items-center gap-1.5 font-medium">
              <Icon size={16} />
              {name}
            </div>
            <div className={grid}>
              <Wave path={path} />
              <div className="flex items-center justify-center gap-1 text-center text-xs sm:text-sm">
                <ArrowRight className="size-3 shrink-0 sm:size-4" />
                {name === track ? (
                  <span className="rounded border border-current/40 px-1 py-1 font-medium sm:px-2">
                    Simple Gain
                    <br />
                    −6 dB
                  </span>
                ) : (
                  <span className="text-fd-muted-foreground">No effect</span>
                )}
                <ArrowRight className="size-3 shrink-0 sm:size-4" />
              </div>
              <Wave path={path} db={name === track ? -6 : 0} />
            </div>
          </div>
        ))}
      </div>
      <figcaption
        className="border-t p-3 text-fd-muted-foreground sm:px-5"
        aria-live="polite"
      >
        {track === 'Neither'
          ? 'Both tracks reach the mix at their original levels.'
          : `Only the ${track.toLowerCase()} gets quieter. Its output wave is about half as tall.`}{' '}
        The recordings on the left stay the same.
      </figcaption>
    </figure>
  );
}

export function PianoTrack() {
  return (
    <figure className="not-prose my-8 rounded-md border p-3 text-sm sm:p-5">
      <div
        className={`${grid} text-sky-800 dark:text-sky-300`}
        role="img"
        aria-label="Four MIDI notes enter a virtual piano. Its audio waveform has a peak for each note."
      >
        <svg
          viewBox="0 0 192 60"
          preserveAspectRatio="none"
          className="h-14 w-full rounded bg-current/10"
        >
          <path
            d="M48 0V60 M96 0V60 M144 0V60 M0 20H192 M0 40H192"
            opacity=".25"
            stroke="currentColor"
          />
          {[45, 25, 5, 25].map((y, i) => (
            <rect
              key={i}
              x={i * 48 + 2}
              y={y}
              width="43"
              height="10"
              rx="2"
              fill="currentColor"
            />
          ))}
        </svg>
        <div className="flex items-center justify-evenly">
          <ArrowRight size={16} />
          <Piano size={30} />
          <ArrowRight size={16} />
        </div>
        <Wave path={piano} />
      </div>
      <div
        className={`${grid} mt-2 text-center text-xs sm:text-sm`}
        aria-hidden="true"
      >
        <span>MIDI notes</span>
        <span>Virtual piano</span>
        <span>Audio</span>
      </div>
      <figcaption className="mt-4 text-fd-muted-foreground">
        Each rectangle tells the piano which note to play and how long to hold
        it. Each peak on the right is the start of a note you’d hear.
      </figcaption>
    </figure>
  );
}
