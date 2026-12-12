/** Words a reader gets through in a minute of technical prose. */
const wordsPerMinute = 220;

/**
 * The words of an MDX article that a reader reads: its prose and the code it
 * shows, without frontmatter, imports and exports, JSX tags, comments, URLs,
 * Markdown syntax or math.
 */
export function countWords(source: string): number {
  const text = source
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .replace(/^(?:import|export)\s[^\n]*$/gm, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}|<!--[\s\S]*?-->/g, '')
    .replace(/\$\$[\s\S]*?\$\$/g, '')
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[#>*_`|~-]/g, ' ');
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** Whole minutes to read `source`, at least one. */
export function readingMinutes(source: string): number {
  return Math.max(1, Math.round(countWords(source) / wordsPerMinute));
}
