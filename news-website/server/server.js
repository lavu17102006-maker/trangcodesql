import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchArticle, fetchLatestArticles } from './scraper.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT) || 4173;
const LIVE_CACHE_MS = 90 * 1000;
let latestCache = null;
let latestRefresh = null;

app.disable('x-powered-by');
app.use(express.json({ limit: '8kb' }));
app.post('/api/crawl', async (request, response) => {
  try {
    if (typeof request.body?.url !== 'string') return response.status(400).json({ error: 'Cần cung cấp URL bài viết.' });
    const post = await fetchArticle(request.body.url);
    return response.json({ post });
  } catch (error) {
    return response.status(400).json({ error: error.message || 'Không thể thu thập bài viết.' });
  }
});
app.get('/api/latest', async (request, response) => {
  const forceRefresh = request.query.refresh === '1';
  if (!forceRefresh && latestCache && latestCache.expiresAt > Date.now()) {
    return response.json({ posts: latestCache.posts, updatedAt: latestCache.updatedAt, cached: true });
  }
  try {
    if (!latestRefresh) {
      latestRefresh = fetchLatestArticles(8).then(posts => {
        latestCache = { posts, updatedAt: new Date().toISOString(), expiresAt: Date.now() + LIVE_CACHE_MS };
        return latestCache;
      }).finally(() => { latestRefresh = null; });
    }
    const result = await latestRefresh;
    return response.json({ posts: result.posts, updatedAt: result.updatedAt, cached: false });
  } catch (error) {
    return response.status(502).json({ error: error.message || 'Không thể cập nhật tin mới từ Dân trí.' });
  }
});
app.use((request, response, next) => {
  if (/^\/(?:node_modules|server|scripts|tests)(?:\/|$)|^\/(?:package(?:-lock)?\.json|README\.md)$/i.test(request.path)) {
    return response.sendStatus(404);
  }
  return next();
});
app.use(express.static(path.resolve(here, '..'), { extensions: ['html'] }));
app.listen(port, () => console.log(`Tin Mạch đang chạy tại http://localhost:${port}`));