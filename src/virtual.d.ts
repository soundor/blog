/** What src/lib/derived.ts derives from each article's text, by slug (plugins/article-data.ts). */
declare module 'virtual:article-data' {
  const data: Readonly<Record<string, import('./lib/derived.ts').Derived>>;
  export default data;
}
