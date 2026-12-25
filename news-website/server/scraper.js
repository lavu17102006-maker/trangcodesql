import * as cheerio from 'cheerio';

const ARTICLE_PATH = /^\/(?:[a-z0-9-]+\/)+[a-z0-9-]+-\d{17}\.htm$/i;
const MAX_HTML_BYTES = 4 * 1024 * 1024;

export function validateArticleUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new TypeError('URL không hợp lệ.'); }
  if (url.protocol !== 'https:' || url.hostname !== 'dantri.com.vn' || url.port || url.username || url.password) {
    throw new TypeError('Chỉ chấp nhận URL HTTPS thuộc đúng dantri.com.vn.');
  }
  if (!ARTICLE_PATH.test(url.pathname)) throw new TypeError('URL chưa đúng cấu trúc bài viết Dân trí.');
  return url;
}

function text($, selectors) {
  for (const selector of selectors) {
    const node = $(selector).first();
    const value = (node.attr('content') || node.text()).replace(/\s+/g, ' ').trim();
    if (value) return value;
  }
  return '';
}

function readNewsArticle($) {
  const findArticle = value => {
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = findArticle(item);
        if (found) return found;
      }
    } else if (value && typeof value === 'object') {
      const type = Array.isArray(value['@type']) ? value['@type'] : [value['@type']];
      if (type.includes('NewsArticle') || type.includes('Article')) return value;
      return findArticle(value['@graph']);
    }
    return null;
  };
  for (const script of $('script[type="application/ld+json"]').toArray()) {
    try {
      const article = findArticle(JSON.parse($(script).text()));
      if (article) return article;
    } catch { /* Ignore malformed or unrelated structured data. */ }
  }
  return null;
}

function categoryFromBreadcrumb($, url, article) {
  for (const script of $('script[type="application/ld+json"]').toArray()) {
    try {
      const data = JSON.parse($(script).text());
      const breadcrumbs = Array.isArray(data) ? data.find(item => item['@type'] === 'BreadcrumbList')
        : data?.['@type'] === 'BreadcrumbList' ? data : null;
      const entries = breadcrumbs?.itemListElement?.flat(Infinity) || [];
      const categoryUrl = entries.map(entry => entry?.item?.['@id'] || entry?.item?.url || entry?.item || '')
        .filter(item => typeof item === 'string' && item.startsWith('https://dantri.com.vn/'))
        .at(-1);
      if (categoryUrl) return new URL(categoryUrl).pathname.split('/').at(-1).replace(/\.htm$/i, '');
    } catch { /* Fall back to article metadata and URL structure. */ }
  }
  if (article?.isPartOf?.['@id']) {
    try { return new URL(article.isPartOf['@id']).pathname.split('/').at(-1).replace(/\.htm$/i, ''); }
    catch { /* Use the article URL when structured category data is invalid. */ }
  }
  return url.pathname.split('/')[1];
}

export function parseArticle(html, urlValue) {
  const url = validateArticleUrl(urlValue);
  const $ = cheerio.load(html);
  const structuredArticle = readNewsArticle($);
  const title = structuredArticle?.headline || text($, ['meta[property="og:title"]']) || text($, ['h1', 'title']);
  if (!title) throw new Error('Trang nguồn không có tiêu đề bài viết nhận diện được.');
  const contentRoot = $('.singular-content, .article-content, .content-detail, .dt-news__content').first().length
    ? $('.singular-content, .article-content, .content-detail, .dt-news__content').first()
    : $('article').first();
  const paragraphs = contentRoot.find('p').toArray().map(node => $(node).text().replace(/\s+/g, ' ').trim()).filter(Boolean);
  const category = categoryFromBreadcrumb($, url, structuredArticle);
  const author = (Array.isArray(structuredArticle?.author) ? structuredArticle.author[0] : structuredArticle?.author)?.name ||
    text($, ['meta[name="author"]', '[class*="author-name"]', '[class*="author__name"]']);
  const publishedAt = structuredArticle?.datePublished || $('meta[property="article:published_time"]').attr('content') ||
    $('meta[name="pubdate"]').attr('content') || $('time[datetime]').first().attr('datetime') || '';
  const structuredImage = Array.isArray(structuredArticle?.image) ? structuredArticle.image[0] : structuredArticle?.image;
  const image = (typeof structuredImage === 'string' ? structuredImage : structuredImage?.url) ||
    $('meta[property="og:image"]').attr('content') || '';
  const excerpt = structuredArticle?.description || text($, ['meta[property="og:description"]', 'meta[name="description"]']);
  const id = url.pathname.match(/(\d{17})\.htm$/)?.[1] || url.pathname;
  return {
    id: `dantri-${id}`, title,
    slug: url.pathname.split('/').at(-1).replace(/-\d{17}\.htm$/i, ''),
    excerpt, content: paragraphs.join('\n\n'), author,
    category, publishedAt, source: 'Dân trí', url: url.href, image
  };
}

export async function readLimitedHtml(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Trang nguồn không trả về nội dung HTML.');
  const chunks = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_HTML_BYTES) {
      await reader.cancel();
      throw new Error('Trang nguồn vượt giới hạn kích thước cho phép.');
    }
    chunks.push(Buffer.from(value));
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

export function extractLatestArticleLinks(html, limit = 8) {
  const $ = cheerio.load(html);
  const seen = new Set();
  const links = [];
  for (const node of $('a[href]').toArray()) {
    let url;
    try { url = validateArticleUrl(new URL($(node).attr('href'), 'https://dantri.com.vn').href); }
    catch { continue; }
    if (seen.has(url.href)) continue;
    const title = $(node).text().replace(/\s+/g, ' ').trim() || $(node).find('img').first().attr('alt')?.trim() || '';
    if (!title) continue;
    seen.add(url.href);
    links.push({ url: url.href, title });
    if (links.length >= Math.max(1, Math.min(12, limit))) break;
  }
  return links;
}

export async function fetchLatestArticles(limit = 8) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let response;
  let html;
  try {
    response = await fetch('https://dantri.com.vn/', {
      signal: controller.signal, redirect: 'manual',
      headers: { 'User-Agent': 'TinMachStudentProject/1.0 (public news listing refresh)' }
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) throw new Error('Trang chủ Dân trí chuyển hướng; không tự theo redirect.');
    if (!response.ok) throw new Error(`Trang chủ Dân trí trả về HTTP ${response.status}.`);
    if (!response.headers.get('content-type')?.includes('text/html')) throw new Error('Dân trí không trả về trang HTML.');
    const declaredLength = Number(response.headers.get('content-length'));
    if (declaredLength > MAX_HTML_BYTES) throw new Error('Trang chủ Dân trí vượt giới hạn kích thước.');
    html = await readLimitedHtml(response);
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('Trang chủ Dân trí phản hồi quá thời gian cho phép.');
    if (error.message.startsWith('Trang chủ Dân trí') || error.message.startsWith('Dân trí ')) throw error;
    throw new Error(`Không thể tải tin mới từ Dân trí: ${error.message}`);
  } finally { clearTimeout(timeout); }
  const links = extractLatestArticleLinks(html, limit);
  const posts = [];
  for (let index = 0; index < links.length; index += 3) {
    const group = links.slice(index, index + 3);
    const results = await Promise.all(group.map(async link => {
      try { return await fetchArticle(link.url); }
      catch { return null; }
    }));
    posts.push(...results.filter(Boolean));
  }
  if (!posts.length) throw new Error('Không tìm thấy bài viết mới có thể đọc từ trang Dân trí.');
  return posts;
}

export async function fetchArticle(urlValue) {
  let target = validateArticleUrl(urlValue);
  for (let redirect = 0; redirect <= 3; redirect++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(target, {
        signal: controller.signal, redirect: 'manual',
        headers: { 'User-Agent': 'TinMachStudentProject/1.0 (public article metadata collection)' }
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        if (redirect === 3) throw new Error('Trang nguồn chuyển hướng quá nhiều lần.');
        const location = response.headers.get('location');
        if (!location) throw new Error('Trang nguồn chuyển hướng không hợp lệ.');
        target = validateArticleUrl(new URL(location, target).href);
        continue;
      }
      if (!response.ok) throw new Error(`Trang nguồn trả về HTTP ${response.status}.`);
      if (!response.headers.get('content-type')?.includes('text/html')) throw new Error('Nguồn không trả về trang HTML.');
      const declaredLength = Number(response.headers.get('content-length'));
      if (declaredLength > MAX_HTML_BYTES) throw new Error('Trang nguồn vượt giới hạn kích thước cho phép.');
      const html = await readLimitedHtml(response);
      return parseArticle(html, target.href);
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('Trang nguồn phản hồi quá thời gian cho phép.');
      if (error.name === 'TypeError' && /fetch failed/i.test(error.message)) throw new Error(`Không thể kết nối trang nguồn: ${error.message}`);
      throw new Error(`Không thể kết nối trang nguồn: ${error.message}`);
    } finally { clearTimeout(timeout); }
  }
  throw new Error('Không thể tải trang nguồn.');
}