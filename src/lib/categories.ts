/**
 * The categories an article can be in: one each. The order here is the
 * order of the category navigation. Their URLs are `/category/<id>/`, so an
 * ID never changes once articles are published in it.
 *
 * Provisional, until the editorial plan settles them.
 */
export interface Category {
  readonly title: string;
  /** One sentence for the category's page and its metadata. */
  readonly description: string;
}

export const categories = {
  tutorials: {
    title: 'Tutorials',
    description: 'Step-by-step guides to building audio software.',
  },
  dsp: {
    title: 'DSP',
    description: 'Digital signal processing for audio, from theory to code.',
  },
  engineering: {
    title: 'Engineering',
    description: 'How audio software is designed, built, tested and shipped.',
  },
  'ai-development': {
    title: 'AI Development',
    description: 'Building audio software with AI coding agents.',
  },
  'audio-development': {
    title: 'Audio Development',
    description: 'Plugins, hosts, formats and the platforms they run on.',
  },
} as const satisfies Record<string, Category>;

export type CategoryId = keyof typeof categories;

export const categoryIds = Object.keys(categories) as [
  CategoryId,
  ...CategoryId[],
];
