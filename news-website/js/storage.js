const CATEGORY_KEY = 'tinmach.categories.v1';
const POSTS_KEY = 'tinmach.posts.v1';
const POSTS_SEED_VERSION_KEY = 'tinmach.posts.seed-version.v1';
const DELETED_POSTS_KEY = 'tinmach.posts.deleted.v1';
const MAX_LOCALSTORAGE_BYTES = 4 * 1024 * 1024;

export function normalizePost(post) {
  if (!post || typeof post !== 'object' || !post.title || !post.url) {
    throw new TypeError('Bài viết cần có tiêu đề và URL.');
  }
  const canonicalUrl = new URL(post.url);
  if (canonicalUrl.protocol !== 'https:' || canonicalUrl.hostname !== 'dantri.com.vn') {
    throw new TypeError('URL bài viết không thuộc nguồn Dân trí hợp lệ.');
  }
  const rawCategory = post.category;
  const categoryId = Array.isArray(rawCategory) ? String(rawCategory[0] ?? '') : String(rawCategory ?? '');
  const rawAuthor = post.author;
  const author = typeof rawAuthor === 'string' ? rawAuthor : String(rawAuthor?.name ?? '');
  const id = String(post.id || canonicalUrl.pathname.match(/(\d{17})/)?.[1] || canonicalUrl.pathname);
  return {
    ...post,
    id,
    title: String(post.title),
    slug: String(post.slug || canonicalUrl.pathname.split('/').at(-1)?.replace(/\.htm$/, '') || id),
    excerpt: String(post.excerpt || ''),
    content: String(post.content || ''),
    author,
    category: categoryId,
    publishedAt: String(post.publishedAt || ''),
    source: String(post.source || 'Dân trí'),
    url: canonicalUrl.href,
    image: typeof post.image === 'string' ? post.image : ''
  };
}

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function readDeletedIds() {
  return new Set(readArray(DELETED_POSTS_KEY).map(String));
}

function writeDeletedIds(ids) {
  localStorage.setItem(DELETED_POSTS_KEY, JSON.stringify([...ids]));
}

export function getCategories() { return readArray(CATEGORY_KEY); }
export function getPosts() { return readArray(POSTS_KEY).map(normalizePost); }
export function getPostById(id) { return getPosts().find(post => post.id === String(id)) || null; }
export function getPostsByCategory(categoryId) {
  const id = String(categoryId);
  if (id === 'tin-moi-nhat') return getPosts();
  const categories = getCategories();
  const findInTree = items => {
    for (const category of items) {
      if (category.id === id) return category;
      const nested = findInTree(category.children || []);
      if (nested) return nested;
    }
    return null;
  };
  const selected = findInTree(categories);
  if (!selected) return [];
  const includedIds = new Set();
  const addCategoryTree = category => {
    includedIds.add(category.id);
    for (const child of category.children || []) addCategoryTree(child);
  };
  addCategoryTree(selected);
  return getPosts().filter(post => includedIds.has(post.category));
}

function uniquePosts(posts) {
  const unique = [];
  for (const post of posts.map(normalizePost)) {
    const conflicts = unique.filter(item => item.id === post.id || item.url === post.url);
    const merged = conflicts.reduce((result, item) => ({ ...result, ...item }), {});
    for (let index = unique.length - 1; index >= 0; index--) {
      if (conflicts.includes(unique[index])) unique.splice(index, 1);
    }
    unique.push({ ...merged, ...post });
  }
  return unique;
}

function writePosts(posts) {
  const payload = JSON.stringify(uniquePosts(posts));
  if (new Blob([payload]).size > MAX_LOCALSTORAGE_BYTES) {
    throw new DOMException('Dữ liệu vượt giới hạn an toàn của LocalStorage.', 'QuotaExceededError');
  }
  try {
    localStorage.setItem(POSTS_KEY, payload);
  } catch (error) {
    if (error?.name === 'QuotaExceededError') {
      throw new Error('LocalStorage đã hết dung lượng. Hãy xóa bài đã lưu hoặc giảm ảnh; nội dung không bị cắt.', { cause: error });
    }
    throw error;
  }
}

export function savePost(post) {
  const normalized = normalizePost(post);
  const deletedIds = readDeletedIds();
  deletedIds.delete(normalized.id);
  const posts = getPosts();
  writePosts([...posts, normalized]);
  writeDeletedIds(deletedIds);
  return normalized;
}

export function deletePost(id) {
  const posts = getPosts();
  const remaining = posts.filter(post => post.id !== String(id));
  writePosts(remaining);
  const deletedIds = readDeletedIds();
  deletedIds.add(String(id));
  writeDeletedIds(deletedIds);
  return remaining.length !== posts.length;
}

export function importPosts(data, { restoreDeleted = false } = {}) {
  const incoming = Array.isArray(data) ? data : data?.posts;
  if (!Array.isArray(incoming)) throw new TypeError('JSON cần là một mảng bài viết hoặc có thuộc tính posts.');
  const deletedIds = readDeletedIds();
  const normalizedIncoming = incoming.map(normalizePost);
  const allowedIncoming = normalizedIncoming.filter(post => restoreDeleted || !deletedIds.has(post.id));
  const posts = uniquePosts([...getPosts(), ...allowedIncoming]);
  writePosts(posts);
  if (restoreDeleted) {
    for (const post of normalizedIncoming) deletedIds.delete(post.id);
    writeDeletedIds(deletedIds);
  }
  return posts.length;
}

export async function initializeStorage() {
  const readValidArray = key => {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : null;
    } catch { return null; }
  };
  if (!readValidArray(CATEGORY_KEY)) {
    const response = await fetch('data/categories.json');
    if (!response.ok) throw new Error('Không tải được danh sách chuyên mục.');
    const data = await response.json();
    localStorage.setItem(CATEGORY_KEY, JSON.stringify(data.menu));
  }
  const response = await fetch('data/posts.json');
  if (!response.ok) throw new Error('Không tải được dữ liệu ban đầu.');
  const seedData = await response.json();
  const seedVersion = String(seedData.collectedAt || 'unversioned');
  const existingPosts = readValidArray(POSTS_KEY);
  if (!existingPosts) {
    const deletedIds = readDeletedIds();
    writePosts((seedData.posts || []).filter(post => !deletedIds.has(String(post.id))));
    localStorage.setItem(POSTS_SEED_VERSION_KEY, seedVersion);
  } else {
    try { existingPosts.forEach(normalizePost); }
    catch (error) { throw new Error(`Dữ liệu bài viết trong LocalStorage không hợp lệ: ${error.message}`); }
    if (localStorage.getItem(POSTS_SEED_VERSION_KEY) !== seedVersion) {
      const deletedIds = readDeletedIds();
      const incoming = (seedData.posts || []).filter(post => !deletedIds.has(String(post.id)));
      writePosts([...existingPosts, ...incoming]);
      localStorage.setItem(POSTS_SEED_VERSION_KEY, seedVersion);
    }
  }
}