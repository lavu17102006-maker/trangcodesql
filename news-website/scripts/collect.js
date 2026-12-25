import { readFile, writeFile } from 'node:fs/promises';
import { fetchArticle, readLimitedHtml } from '../server/scraper.js';

const categories = JSON.parse(await readFile(new URL('../data/categories.json', import.meta.url), 'utf8')).menu;
const existingData = JSON.parse(await readFile(new URL('../data/posts.json', import.meta.url), 'utf8'));
const posts = new Map(existingData.posts.map(post => [post.url, post]));
const limit = Math.min(10, Math.max(1, Number(process.argv[2]) || 10));
const report = { source: 'https://dantri.com.vn/', checkedAt: new Date().toISOString(), minimumRequestedPerCategory: 10, counts: {}, failures: [], note: '' };

const pause = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
for (const category of categories.filter(item => item.type === 'category')) {
  const isLatestListing = category.id === 'tin-moi-nhat';
  const before = isLatestListing ? posts.size : [...posts.values()].filter(post => post.category === category.id).length;
  const target = Math.min(limit, Math.max(0, 10 - before));
  if (target === 0) {
    report.counts[category.id] = before;
    continue;
  }
  let categoryUrl;
  try {
    categoryUrl = new URL(category.url);
    if (categoryUrl.protocol !== 'https:' || categoryUrl.hostname !== 'dantri.com.vn') throw new Error('URL chuyên mục không thuộc domain nguồn hợp lệ.');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let response;
    try {
      response = await fetch(categoryUrl, {
        signal: controller.signal, redirect: 'manual',
        headers: { 'User-Agent': 'TinMachStudentProject/1.0' }
      });
    } catch (error) {
      if (error.name === 'AbortError') throw new Error('Trang chuyên mục phản hồi quá thời gian cho phép.');
      throw error;
    } finally { clearTimeout(timeout); }
    if ([301, 302, 303, 307, 308].includes(response.status)) throw new Error('Trang chuyên mục chuyển hướng; crawler không đi theo redirect.');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (!response.headers.get('content-type')?.includes('text/html')) throw new Error('Nguồn không trả về trang HTML.');
    const declaredLength = Number(response.headers.get('content-length'));
    if (declaredLength > 4 * 1024 * 1024) throw new Error('Trang chuyên mục vượt giới hạn kích thước cho phép.');
    const html = await readLimitedHtml(response);
    const { load } = await import('cheerio');
    const $ = load(html);
    const articleUrls = [...new Set($('a[href]').toArray().map(node => $(node).attr('href')).filter(Boolean)
      .map(href => { try { return new URL(href, categoryUrl).href; } catch { return ''; } })
      .filter(href => /^https:\/\/dantri\.com\.vn\//.test(href) && /\/[^/]+-\d{17}\.htm$/.test(new URL(href).pathname)))];
    let added = 0;
    for (const url of articleUrls) {
      const existing = posts.get(url);
      const needsRefresh = existing && (!existing.content || !existing.publishedAt || !existing.author || !existing.image);
      if (added >= target && !needsRefresh) continue;
      if (existing && !needsRefresh) continue;
      await pause(900);
      try {
        const post = await fetchArticle(url);
        if (!isLatestListing) post.category = category.id;
        posts.set(post.url, {
          ...existing,
          ...post,
          excerpt: post.excerpt || existing?.excerpt || '',
          content: post.content || existing?.content || '',
          author: post.author || existing?.author || '',
          publishedAt: post.publishedAt || existing?.publishedAt || '',
          image: post.image || existing?.image || ''
        });
        if (!existing) added++;
      } catch (error) { report.failures.push({ category: category.id, url, error: error.message }); }
    }
  } catch (error) { report.failures.push({ category: category.id, url: category.url, error: error.message }); }
  report.counts[category.id] = isLatestListing ? posts.size : [...posts.values()].filter(post => post.category === category.id).length;
  console.log(`${category.title}: ${report.counts[category.id]} bài đã lưu`);
  await pause(900);
}

report.belowTarget = categories.filter(category => category.type === 'category' && category.id !== 'tin-moi-nhat' && (report.counts[category.id] || 0) < 10)
  .map(category => ({ category: category.id, currentCount: report.counts[category.id] || 0, missing: 10 - (report.counts[category.id] || 0) }));
report.note = 'Các mục trong belowTarget chưa đạt 10 bài; không tạo nội dung thay thế. Dữ liệu lưu là nội dung được trích xuất công khai từ HTML nguồn.';
await writeFile(new URL('../data/posts.json', import.meta.url), `${JSON.stringify({ ...existingData, collectedAt: report.checkedAt, posts: [...posts.values()] }, null, 2)}\n`);
await writeFile(new URL('../data/collection-report.json', import.meta.url), `${JSON.stringify(report, null, 2)}\n`);
console.log(`Đã lưu ${posts.size} bài vào data/posts.json; xem data/collection-report.json để biết các lượt lỗi.`);