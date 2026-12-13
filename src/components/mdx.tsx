import { Callout } from 'fumadocs-ui/components/callout';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';
import type { ReactNode } from 'react';

import { SimpleGain, SimpleTremolo } from './mdx/example-player';
import { GainGraph } from './mdx/gain-graph';
import { GainTimeline } from './mdx/gain-timeline';
import { Prompt } from './mdx/prompt';
import { SamplePlot } from './mdx/sample-plot';
import { PianoTrack, TrackRouting } from './mdx/tracks';
import { TremoloExplainer } from './mdx/tremolo-explainer';
import { VideoCard } from './mdx/video-card';

/**
 * An illustration with its caption. The image inside is Markdown, so a file
 * beside the article is bundled with its size:
 *
 * ```mdx
 * <Figure caption="What the figure shows.">
 *   ![Description for screen readers](./diagram.svg)
 * </Figure>
 * ```
 */
export function Figure({
  caption,
  children,
  maxWidth,
}: {
  readonly caption?: ReactNode;
  readonly children: ReactNode;
  readonly maxWidth?: number;
}) {
  return (
    <figure className="article-figure mx-auto" style={{ maxWidth }}>
      {children}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/**
 * The components an article can use. Fumadocs' own come first (code blocks
 * with titles and copying, callouts, tabs, steps, headings with anchors,
 * tables, images); the blog adds its own after them. Interactive
 * components (audio demos, DSP visualizations, the Soundor web runtime) are
 * added here too, each in its own file under src/components/mdx/ and loaded
 * only by the articles that use them.
 */
export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    Callout,
    Figure,
    GainGraph,
    GainTimeline,
    PianoTrack,
    Prompt,
    SamplePlot,
    SimpleGain,
    SimpleTremolo,
    Step,
    Steps,
    Tab,
    Tabs,
    TrackRouting,
    TremoloExplainer,
    VideoCard,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;
