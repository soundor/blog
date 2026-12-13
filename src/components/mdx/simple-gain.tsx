import { useEffect, useRef, useState } from 'react';

// Built by pnpm build:examples into public/examples/, which is not committed.
const host = '/examples/simple-gain/index.html';

// The managed web host owns transport, audio and the editor. Removing the
// frame disposes its browsing context, including its AudioWorklet.
export function SimpleGain() {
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
  }, []);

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
      <div className="grid h-80 place-items-center overflow-hidden rounded-md border bg-fd-muted">
        {state === 'ready' ? (
          <iframe
            ref={frame}
            className="size-full"
            title="Simple Gain, with a looping plucked melody"
            src={host}
          />
        ) : state === 'missing' ? (
          <div className="p-6 text-sm" role="alert">
            The example isn’t built. Run <code>pnpm build:examples</code>, then
            reload the page.
          </div>
        ) : state === 'failed' ? (
          <div className="p-6 text-sm" role="status">
            The player couldn’t start. Try a current browser over HTTPS with
            AudioWorklet and WebAssembly enabled, or use the silent waveform
            below.
          </div>
        ) : (
          <span className="p-4 text-sm">
            The live player requires JavaScript and Web Audio.
          </span>
        )}
      </div>
      <figcaption className="mt-3 text-sm text-fd-muted-foreground">
        This preview runs on Soundor’s web runtime. If audio fails, use the
        retry control in the bottom bar.
      </figcaption>
    </figure>
  );
}
