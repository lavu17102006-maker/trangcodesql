import test from 'node:test';
import assert from 'node:assert/strict';
import { extractLatestArticleLinks, parseArticle, validateArticleUrl } from '../server/scraper.js';
import { getPostsByCategory, importPosts, initializeStorage, normalizePost } from '../js/storage.js';

function useMemoryStorage() {
  const values = new Map();
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function samplePost(id, slug, category) {
  return {
    id, title: `Bài ${id}`, slug, excerpt: '', content: '', author: '', category,
    publishedAt: '2026-10-18T10:00:00+07:00', source: 'Dân trí',
    url: `https://dantri.com.vn/the-gioi/${slug}-20261018094532320.htm`
  };
}

test('chỉ chấp nhận URL HTTPS bài viết thuộc domain chính xác', () => {
  assert.equal(validateArticleUrl('https://dantri.com.vn/the-gioi/tin-moi-20261018094532320.htm').hostname, 'dantri.com.vn');
  for (const url of [
    'http://dantri.com.vn/the-gioi/tin-moi-20261018094532320.htm',
    'https://dantri.com.vn.attacker.test/the-gioi/tin-moi-20261018094532320.htm',
    'https://dantri.com.vn/robots.txt',
    'https://dantri.com.vn:8443/the-gioi/tin-moi-20261018094532320.htm'
  ]) assert.throws(() => validateArticleUrl(url));
});

test('lấy danh sách URL bài thật, bỏ link trùng và domain quảng cáo', () => {
  const html = `<a href="/the-gioi/tin-a-20261018094532320.htm">Tin A</a>
    <a href="https://dantri.com.vn/the-gioi/tin-a-20261018094532320.htm">Tin A lặp</a>
    <a href="https://other.test/the-gioi/tin-b-20261018094532321.htm">Quảng cáo</a>
    <a href="/the-gioi/tin-b-20261018094532321.htm">Tin B</a>
    <a href="/the-gioi.htm">Chuyên mục</a>`;
  assert.deepEqual(extractLatestArticleLinks(html, 8), [
    { url: 'https://dantri.com.vn/the-gioi/tin-a-20261018094532320.htm', title: 'Tin A' },
    { url: 'https://dantri.com.vn/the-gioi/tin-b-20261018094532321.htm', title: 'Tin B' }
  ]);
});

test('trích xuất metadata dạng text, không trả lại HTML', () => {
  const html = '<html><head><meta property="og:title" content="Tin kiểm tra"><meta property="og:description" content="Mô tả"><meta property="article:published_time" content="2026-10-18T09:00:00+07:00"></head><body><div class="singular-content"><p>Đoạn thứ nhất.</p><p>Đoạn thứ hai.</p><script>không lấy</script></div></body></html>';
  const post = parseArticle(html, 'https://dantri.com.vn/the-gioi/tin-kiem-tra-20261018094532320.htm');
  assert.equal(post.title, 'Tin kiểm tra');
  assert.equal(post.category, 'the-gioi');
  assert.equal(post.content, 'Đoạn thứ nhất.\n\nĐoạn thứ hai.');
  assert.equal(post.excerpt, 'Mô tả');
  assert.equal(post.id, 'dantri-20261018094532320');
});

test('báo lỗi nếu trang không có tiêu đề', () => {
  assert.throws(() => parseArticle('<html><body></body></html>', 'https://dantri.com.vn/the-gioi/tin-kiem-tra-20261018094532320.htm'), /không có tiêu đề/i);
});

test('ưu tiên NewsArticle JSON-LD và breadcrumb cho dữ liệu bài thật', () => {
  const html = `<html><head><script type="application/ld+json">${JSON.stringify({
    '@type': 'NewsArticle', headline: 'Bài có schema', description: 'Mô tả từ schema',
    articleSection: 'Thời sự', datePublished: '2026-10-18T10:10:26+07:00',
    author: { '@type': 'Person', name: 'Phóng viên' },
    image: ['https://cdnphoto.dantri.com.vn/photo.jpg']
  })}</script><script type="application/ld+json">${JSON.stringify({
    '@type': 'BreadcrumbList', itemListElement: [[
      { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: 'https://dantri.com.vn' },
      { '@type': 'ListItem', position: 2, name: 'Thời sự', item: 'https://dantri.com.vn/thoi-su.htm' }
    ]]
  })}</script></head><body><article><p>Nội dung bài đã thu thập.</p></article></body></html>`;
  const post = parseArticle(html, 'https://dantri.com.vn/thoi-su/bai-co-schema-20261018094532320.htm');
  assert.equal(post.title, 'Bài có schema');
  assert.equal(post.category, 'thoi-su');
  assert.equal(post.author, 'Phóng viên');
  assert.equal(post.publishedAt, '2026-10-18T10:10:26+07:00');
  assert.equal(post.content, 'Nội dung bài đã thu thập.');
  assert.equal(post.image, 'https://cdnphoto.dantri.com.vn/photo.jpg');
});

test('chuẩn hóa tác giả và chuyên mục từ cả dạng object, array', () => {
  const post = normalizePost({
    title: 'Tin kiểm tra', url: 'https://dantri.com.vn/the-gioi/tin-kiem-tra-20261018094532320.htm',
    author: { name: 'Phóng viên' }, category: ['the-gioi', 'quan-su'], extra: 'giữ nguyên'
  });
  assert.equal(post.author, 'Phóng viên');
  assert.equal(post.category, 'the-gioi');
  assert.equal(post.extra, 'giữ nguyên');
});

test('lọc chuyên mục cha bao gồm chuyên mục con ở mọi cấp', () => {
  useMemoryStorage();
  localStorage.setItem('tinmach.categories.v1', JSON.stringify([
    { id: 'the-gioi', children: [{ id: 'quan-su', children: [{ id: 'hai-quan' }] }] }
  ]));
  localStorage.setItem('tinmach.posts.v1', JSON.stringify([
    samplePost('parent', 'parent', 'the-gioi'),
    samplePost('child', 'child', 'quan-su'),
    samplePost('grandchild', 'grandchild', 'hai-quan')
  ]));
  assert.deepEqual(getPostsByCategory('the-gioi').map(post => post.id), ['parent', 'child', 'grandchild']);
  assert.deepEqual(getPostsByCategory('quan-su').map(post => post.id), ['child', 'grandchild']);
});

test('import chống trùng theo ID và Tin mới trả tất cả bài', () => {
  useMemoryStorage();
  localStorage.setItem('tinmach.categories.v1', '[]');
  localStorage.setItem('tinmach.posts.v1', JSON.stringify([samplePost('shared', 'before', 'the-gioi')]));
  const count = importPosts([samplePost('shared', 'after', 'the-gioi'), samplePost('second', 'second', 'khac')]);
  assert.equal(count, 2);
  assert.equal(getPostsByCategory('tin-moi-nhat').length, 2);
});

test('đồng bộ corpus phiên bản mới nhưng giữ bài riêng và không khôi phục bài đã xóa', async t => {
  useMemoryStorage();
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  localStorage.setItem('tinmach.categories.v1', '[]');
  localStorage.setItem('tinmach.posts.seed-version.v1', 'old-version');
  localStorage.setItem('tinmach.posts.deleted.v1', JSON.stringify(['deleted']));
  localStorage.setItem('tinmach.posts.v1', JSON.stringify([samplePost('personal', 'personal', 'the-gioi')]));
  globalThis.fetch = async path => ({
    ok: true,
    json: async () => ({
      collectedAt: 'new-version',
      posts: [samplePost('seed', 'seed', 'thoi-su'), samplePost('deleted', 'deleted', 'the-gioi')]
    })
  });

  await initializeStorage();
  const stored = JSON.parse(localStorage.getItem('tinmach.posts.v1'));
  assert.deepEqual(stored.map(post => post.id).sort(), ['personal', 'seed']);
  assert.equal(localStorage.getItem('tinmach.posts.seed-version.v1'), 'new-version');
});

test('import JSON có chủ ý khôi phục bài đã xóa', () => {
  useMemoryStorage();
  localStorage.setItem('tinmach.categories.v1', '[]');
  localStorage.setItem('tinmach.posts.v1', '[]');
  localStorage.setItem('tinmach.posts.deleted.v1', JSON.stringify(['restored']));
  importPosts([samplePost('restored', 'restored', 'the-gioi')], { restoreDeleted: true });
  assert.equal(JSON.parse(localStorage.getItem('tinmach.posts.v1'))[0].id, 'restored');
  assert.deepEqual(JSON.parse(localStorage.getItem('tinmach.posts.deleted.v1')), []);
});