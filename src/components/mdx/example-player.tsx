import { useEffect, useRef, useState } from 'react';

/**
 * An example's web build, from pnpm build:examples (examples/<name>/ built
 * into public/examples/<name>/, which is not committed). The managed web host
 * owns transport, audio and the editor. Removing the frame disposes its
 * browsing context, including its AudioWorklet. Nothing plays until the
 * reader presses Play in the host's bar.
 */
export function ExamplePlayer({
  name,
  title,
  height,
  caption,
}: {
  /** The folder in examples/. */
  readonly name: string;
  /** The frame's accessible name: the plugin and what it plays. */
  readonly title: string;
  /**
   * The frame's height, for the editor and the host's bar: pixels, or a CSS
   * length for an editor wider than tall, which the host scales to the width.
   */
  readonly height: number | string;
  readonly caption: string;
}) {
  const host = `/examples/${name}/index.html`;
  const frame = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<
    'loading' | 'ready' | 'missing' | 'failed'
  >('loading');

  useEffect(() => {
    const supported =
      window.isSecureContext && window.AudioWorkletNode && window.WebAssembly;
    void (
      supported
        ? fetch(host, { method: 'HEAD' })
        : Promise.reject(new Error('Web Audio is unavailable'))
    ).then(
      (response) => setState(response.ok ? 'ready' : 'missing'),
      () => setState('failed'),
    );
  }, [host]);

  useEffect(() => {
    if (state !== 'ready') return;
    const timer = window.setTimeout(() => {
      if (!frame.current?.contentDocument?.querySelector('[role="toolbar"]')) {
        setState('failed');
      }
    }, 30000);
    return () => window.clearTimeout(timer);
  }, [state]);

  return (
    <figure className="not-prose my-6">
      <div
        className="grid place-items-center overflow-hidden rounded-md border bg-fd-muted"
        style={{ height }}
      >
        {state === 'ready' ? (
          <iframe ref={frame} className="size-full" title={title} src={host} />
        ) : state === 'missing' ? (
          <div className="p-6 text-sm" role="alert">
            The example isn’t built. Run <code>pnpm build:examples</code>, then
            reload the page.
          </div>
        ) : state === 'failed' ? (
          <div className="p-6 text-sm" role="status">
            The player couldn’t start. Try a current browser over HTTPS with
            AudioWorklet and WebAssembly enabled.
          </div>
        ) : (
          <span className="p-4 text-sm">
            The live player requires JavaScript and Web Audio.
          </span>
        )}
      </div>
      <figcaption className="mt-3 text-sm text-fd-muted-foreground">
        {caption}
      </figcaption>
    </figure>
  );
}

export function SimpleGain() {
  return (
    <ExamplePlayer
      name="simple-gain"
      title="Simple Gain, with a looping plucked melody"
      height={320}
      caption="This preview runs on Soundor’s web runtime. If audio fails, use the retry control in the bottom bar."
    />
  );
}

export function SimpleTremolo() {
  return (
    <ExamplePlayer
      name="simple-tremolo"
      title="Simple Tremolo, with a looping chord progression"
      height="min(480px, calc(56vw + 110px))"
      caption="The plugin’s Rust audio code, compiled to WebAssembly, running in Soundor’s web runtime. Press Play in the bar at the bottom. If audio fails, use the retry control there."
    />
  );
}
