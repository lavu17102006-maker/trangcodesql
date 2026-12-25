export function flattenCategories(categories) {
  return categories.flatMap(category => [category, ...flattenCategories(category.children || [])]);
}

export function findCategory(categories, id) {
  return flattenCategories(categories).find(category => category.id === id) || null;
}

export function formatDate(value) {
  if (!value) return 'Thời gian chưa cập nhật';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Thời gian chưa cập nhật';
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function sortNewest(posts) {
  return [...posts].sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0));
}

export function articleHref(post) { return `article.html?id=${encodeURIComponent(post.id)}`; }

export function safeImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}