/**
 * Every page's metadata, built in one place from the page's own data: title,
 * description, canonical URL, robots, Open Graph, the social card and
 * structured data.
 */
import {
  absolute,
  language,
  launched,
  siteDescription,
  siteName,
  siteUrl,
  soundor,
} from '../site.ts';

/** The image social networks show for a page without one of its own (1280×640). */
export const defaultImage = {
  url: absolute('/social-preview.png'),
  width: 1280,
  height: 640,
  alt: siteName,
} as const;

export interface PageMeta {
  /** The page's own title; the site's name is added to it. */
  title: string;
  description: string;
  /** The page's canonical path, such as `/an-article/`. */
  path: string;
  /** Keep the page out of search results even after launch. */
  noindex?: boolean;
  /** An absolute or site URL of a raster image for social cards. */
  image?: string;
  imageAlt?: string;
  article?: {
    published: string;
    modified?: string;
    section: string;
  };
  /** Structured data (schema.org objects), only for real content. */
  jsonLd?: readonly object[];
}

/** Whether a page may be indexed: never before launch. */
export function indexable(noindex = false): boolean {
  return launched && !noindex;
}

export function pageHead(page: PageMeta) {
  const url = absolute(page.path);
  const title = page.path === '/' ? page.title : `${page.title} | ${siteName}`;
  const image = page.image
    ? { url: absolute(page.image), alt: page.imageAlt ?? page.title }
    : defaultImage;
  const meta: Record<string, string>[] = [
    { title },
    { name: 'description', content: page.description },
    { property: 'og:title', content: page.title },
    { property: 'og:description', content: page.description },
    { property: 'og:url', content: url },
    { property: 'og:type', content: page.article ? 'article' : 'website' },
    { property: 'og:image', content: image.url },
    { property: 'og:image:alt', content: image.alt },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: page.title },
    { name: 'twitter:description', content: page.description },
    { name: 'twitter:image', content: image.url },
  ];
  if ('width' in image) {
    meta.push(
      { property: 'og:image:width', content: String(image.width) },
      { property: 'og:image:height', content: String(image.height) },
    );
  }
  if (!indexable(page.noindex)) {
    meta.push({ name: 'robots', content: 'noindex' });
  }
  if (page.article) {
    meta.push(
      {
        property: 'article:published_time',
        content: page.article.published,
      },
      ...(page.article.modified
        ? [
            {
              property: 'article:modified_time',
              content: page.article.modified,
            },
          ]
        : []),
      { property: 'article:section', content: page.article.section },
      // No `article:author` or `article:tag`: the head keeps one tag per
      // property, so a list would lose all but one. The structured data has
      // them all.
    );
  }
  return {
    meta,
    links: [{ rel: 'canonical', href: url }],
    scripts: (page.jsonLd ?? []).map((data) => ({
      type: 'application/ld+json',
      // `<` escaped, so no string in the data can close the script element.
      children: JSON.stringify(data).replaceAll('<', '\\u003c'),
    })),
  };
}

/** Soundor, the blog's publisher, as schema.org describes an organization. */
export const publisher = {
  '@type': 'Organization',
  name: 'Soundor',
  url: soundor,
  logo: {
    '@type': 'ImageObject',
    url: absolute('/soundor-publisher-logo.png'),
    width: 180,
    height: 180,
  },
} as const;

export function blogPostingJsonLd(post: {
  url: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  image?: string;
  section: string;
  tags: readonly string[];
  authors: readonly {
    name: string;
    url?: string;
    type?: 'Organization' | 'Person';
  }[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    url: absolute(post.url),
    mainEntityOfPage: { '@type': 'WebPage', '@id': absolute(post.url) },
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    inLanguage: language,
    image: post.image ? absolute(post.image) : defaultImage.url,
    articleSection: post.section,
    keywords: post.tags.join(', ') || undefined,
    author: post.authors.map((author) => ({
      '@type': author.type ?? 'Person',
      name: author.name,
      url: author.url,
    })),
    publisher,
    isPartOf: { '@type': 'Blog', name: siteName, url: `${siteUrl}/` },
  };
}

export function breadcrumbJsonLd(
  items: readonly { name: string; path: string }[],
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

export { siteDescription, siteName };
