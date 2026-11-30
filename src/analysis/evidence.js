const normalizeQuote = value => value.normalize('NFKC').replace(/\*{1,3}|`|\u00ad/gu, '').replace(/\s+/gu, ' ')
  .trim().replace(/^["“”‘’]|["“”‘’]$/gu, '').trim().toLowerCase();
export const matchingQuote = (quote, text) => typeof quote === 'string' && normalizeQuote(quote).length >= 12 && normalizeQuote(text).includes(normalizeQuote(quote));
export const sourceSupports = (source, quote) => Boolean(source && [source.excerpt, source.pageText].some(text => text && matchingQuote(quote, text)));
