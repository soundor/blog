import { launched } from '../site';

/**
 * Before launch, one line over every page saying what the site is: a
 * preview whose articles are placeholders. Gone once `launched` is on.
 */
export function PreviewNotice() {
  if (launched) return null;
  return (
    <div className="border-b bg-fd-secondary/60 px-6 py-2 text-center text-xs text-fd-muted-foreground">
      <strong className="font-medium text-fd-foreground">Preview.</strong> The
      Soundor Blog has not launched yet: the articles here are Lorem ipsum
      placeholders.
    </div>
  );
}
