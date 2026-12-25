import { importPosts, initializeStorage, getCategories, getPosts, getPostById, getPostsByCategory } from './storage.js';
import { articleHref, findCategory, flattenCategories, formatDate, safeImageUrl, sortNewest } from './utils.js';

const page = document.body.dataset.page;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function makeHeader(categories) {
  const header = element('header', 'site-header');
  const masthead = element('div', 'masthead page-shell');
  const brand = element('a', 'brand', 'Tin Mạch'); brand.href = 'index.html';
  const tagline = element('p', 'brand-tagline', 'Tin tức, rõ mạch.');
  const tools = element('div', 'header-tools');
  const date = element('time', 'today-date', new Intl.DateTimeFormat('vi-VN', { dateStyle: 'full' }).format(new Date()));
  const crawlerLink = element('a', 'crawler-link', 'Công cụ thu thập'); crawlerLink.href = 'crawler.html';
  tools.append(date, crawlerLink); masthead.append(brand, tagline, tools);
  const navWrap = element('div', 'nav-wrap');
  const nav = element('nav', 'main-nav page-shell'); nav.setAttribute('aria-label', 'Chuyên mục');
  const toggle = element('button', 'menu-toggle', '☰'); toggle.type = 'button'; toggle.setAttribute('aria-label', 'Mở danh mục'); toggle.setAttribute('aria-expanded', 'false');
  const items = element('div', 'nav-items');
  for (const category of categories) {
    const item = element('div', 'nav-item');
    const link = element('a', 'nav-link', category.title);
    link.href = category.type === 'home' ? 'index.html' : `category.html?id=${encodeURIComponent(category.id)}`;
    if (category.id === new URLSearchParams(location.search).get('id')) link.setAttribute('aria-current', 'page');
    item.append(link);
    if (category.children?.length) {
      const dropdown = element('div', 'nav-dropdown');
      const appendChildren = (parent, children, depth = 0) => {
        for (const child of children) {
          const childLink = element('a', `dropdown-level-${depth}`, child.title);
          childLink.href = `category.html?id=${encodeURIComponent(child.id)}`;
          if (child.id === new URLSearchParams(location.search).get('id')) childLink.setAttribute('aria-current', 'page');
          parent.append(childLink);
          appendChildren(parent, child.children || [], depth + 1);
        }
      };
      appendChildren(dropdown, category.children);
      item.append(dropdown);
    }
    items.append(item);
  }
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded)); items.classList.toggle('is-open', !expanded);
  });
  nav.append(toggle, items); navWrap.append(nav); header.append(masthead, navWrap);
  return header;
}

function makeFooter(categories) {
  const footer = element('footer', 'site-footer');
  const inner = element('div', 'footer-inner page-shell');
  const identity = element('div', 'footer-identity'); identity.append(element('a', 'footer-brand', 'Tin Mạch'), element('p', '', 'Một nhịp đọc tin, nhiều góc nhìn. Nội dung dẫn nguồn rõ ràng từ các nguồn công khai.'));
  const links = element('div', 'footer-column'); links.append(element('h2', '', 'Khám phá'));
  for (const [label, href] of [['Trang chủ', 'index.html'], ['Tin mới', 'category.html?id=tin-moi-nhat'], ['Liên hệ', 'mailto:toasoan@tinmach.local']]) { const a = element('a', '', label); a.href = href; links.append(a); }
  const topics = element('div', 'footer-column'); topics.append(element('h2', '', 'Chuyên mục'));
  for (const category of categories.slice(1, 7)) { const a = element('a', '', category.title); a.href = `category.html?id=${encodeURIComponent(category.id)}`; topics.append(a); }
  const contact = element('div', 'footer-column'); contact.append(element('h2', '', 'Tòa soạn')); contact.append(element('p', '', 'Email: toasoan@tinmach.local'), element('p', '', 'Thông tin liên hệ mẫu'));
  inner.append(identity, links, topics, contact);
  const bottom = element('div', 'footer-bottom page-shell', `© ${new Date().getFullYear()} Tin Mạch · Dự án học tập`); footer.append(inner, bottom); return footer;
}

function handleImageError(image, label = 'TIN MẠCH') {
  image.addEventListener('error', () => {
    const placeholder = element('div', `${image.className} image-placeholder`, label);
    image.replaceWith(placeholder);
  }, { once: true });
}

function makeCard(post, featured = false) {
  const card = element('article', featured ? 'lead-card' : 'side-card');
  const imageUrl = safeImageUrl(post.image);
  if (imageUrl) { const image = element('img', 'story-image'); image.src = imageUrl; image.alt = ''; image.loading = 'lazy'; handleImageError(image); card.append(image); }
  else card.append(element('div', 'image-placeholder', 'TIN MẠCH'));
  const body = element('div', 'story-copy');
  const category = findCategory(getCategories(), post.category);
  if (category) body.append(element('p', 'story-category', category.title));
  const title = element('h2', '', post.title); const link = element('a', 'story-title', post.title); link.href = articleHref(post); title.replaceChildren(link);
  body.append(title);
  if (post.excerpt) body.append(element('p', 'story-excerpt', post.excerpt));
  body.append(element('time', 'story-date', formatDate(post.publishedAt)));
  card.append(body); return card;
}

function makeListItem(post) {
  const item = element('article', 'list-item'); const imageUrl = safeImageUrl(post.image);
  if (imageUrl) { const image = element('img', 'list-image'); image.src = imageUrl; image.alt = ''; image.loading = 'lazy'; handleImageError(image, 'TM'); item.append(image); }
  else item.append(element('div', 'list-image image-placeholder', 'TM'));
  const copy = element('div', 'list-copy'); const category = findCategory(getCategories(), post.category);
  if (category) copy.append(element('p', 'story-category', category.title));
  const heading = element('h3'); const link = element('a', '', post.title); link.href = articleHref(post); heading.append(link); copy.append(heading);
  if (post.excerpt) copy.append(element('p', 'story-excerpt', post.excerpt));
  copy.append(element('time', 'story-date', formatDate(post.publishedAt))); item.append(copy); return item;
}

function renderListing(posts, category = null) {
  const sorted = sortNewest(posts); const lead = document.querySelector('#lead-grid');
  const list = document.querySelector('#article-list');
  lead.classList.toggle('lead-grid--few', sorted.length < 3);
  document.querySelector('#page-title').textContent = category?.title || 'Tin mới đáng chú ý';
  document.querySelector('#post-count').textContent = `${sorted.length} bài viết`;
  lead.replaceChildren(); list.replaceChildren();
  if (!sorted.length) {
    lead.append(element('div', 'empty-state', 'Chưa có bài viết trong chuyên mục này. Hãy thử thu thập URL từ trang công cụ.'));
    return;
  }
  const [featured, ...others] = sorted;
  const featureCard = makeCard(featured, true); lead.append(featureCard);
  if (others.length) {
    const side = element('div', 'side-stories');
    for (const post of others.slice(0, 2)) side.append(makeCard(post));
    lead.append(side);
  }
  for (const post of others.slice(2)) list.append(makeListItem(post));
  if (!list.childElementCount) list.append(element('p', 'empty-state compact', 'Đang hiển thị toàn bộ bài viết đã có.'));
}

function renderArticle() {
  const post = getPostById(new URLSearchParams(location.search).get('id'));
  const detail = document.querySelector('#article-detail');
  if (!post) { detail.append(element('div', 'empty-state', 'Không tìm thấy bài viết trong dữ liệu đã lưu.')); return; }
  const backButton = element('button', 'back-button', '← Quay lại');
  backButton.type = 'button';
  backButton.addEventListener('click', () => {
    if (history.length > 1) history.back();
    else location.href = 'index.html';
  });
  detail.append(backButton);
  const category = findCategory(getCategories(), post.category);
  const categoryLink = document.querySelector('#article-category-link');
  if (category) { categoryLink.textContent = category.title; categoryLink.href = `category.html?id=${encodeURIComponent(category.id)}`; }
  detail.append(element('p', 'story-category', category?.title || 'Tin tức'));
  detail.append(element('h1', 'article-title', post.title));
  detail.append(element('p', 'article-deck', post.excerpt));
  const meta = element('div', 'article-meta');
  if (post.author) meta.append(element('span', '', `Tác giả: ${post.author}`));
  meta.append(element('time', '', formatDate(post.publishedAt)), element('span', '', `Nguồn: ${post.source}`)); detail.append(meta);
  const imageUrl = safeImageUrl(post.image);
  if (imageUrl) { const image = element('img', 'article-hero-image'); image.src = imageUrl; image.alt = post.title; handleImageError(image, 'Ảnh chưa tải được'); detail.append(image); }
  const content = element('div', 'article-content');
  const paragraphs = post.content.split(/\n+/).map(text => text.trim()).filter(Boolean);
  if (paragraphs.length) for (const paragraph of paragraphs) content.append(element('p', '', paragraph));
  else content.append(element('p', 'content-notice', 'Nội dung toàn văn chưa được thu thập. Mở nguồn để đọc bài viết gốc.'));
  detail.append(content);
  const source = element('a', 'source-link', 'Đọc tại nguồn Dân trí ↗'); source.href = post.url; source.target = '_blank'; source.rel = 'noopener noreferrer'; detail.append(source);
  const related = sortNewest(getPostsByCategory(post.category).filter(item => item.id !== post.id)).slice(0, 3);
  const relatedList = document.querySelector('#related-list');
  for (const item of related) relatedList.append(makeListItem(item));
}

function renderCurrentListing() {
  const params = new URLSearchParams(location.search);
  const category = page === 'category' ? findCategory(getCategories(), params.get('id')) : null;
  const posts = page === 'category' ? (category ? getPostsByCategory(category.id) : []) : getPosts();
  renderListing(posts, category || (page === 'category' ? { title: 'Không tìm thấy chuyên mục' } : null));
  const count = document.querySelector('#post-count');
  if (count) count.textContent = `${posts.length} bài viết`;
  return posts.length;
}

async function refreshLatest(forceRefresh = false) {
  const button = document.querySelector('#refresh-news');
  const status = document.querySelector('#live-status');
  if (!button || !status) return;
  button.disabled = true;
  status.textContent = 'Đang lấy tin mới từ Dân trí…';
  try {
    const response = await fetch(`/api/latest${forceRefresh ? '?refresh=1' : ''}`);
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Không thể cập nhật tin mới.');
    importPosts(result.posts || []);
    const count = renderCurrentListing();
    const updated = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(result.updatedAt));
    status.textContent = `${result.posts.length} tin mới từ Dân trí · ${updated}${result.cached ? ' · bộ nhớ đệm' : ''}`;
    const note = document.querySelector('#data-note');
    if (note && count >= 3) note.hidden = true;
  } catch (error) {
    status.textContent = `Giữ tin đã lưu · ${error.message}`;
  } finally { button.disabled = false; }
}

async function start() {
  try {
    await initializeStorage();
    const categories = getCategories();
    document.querySelector('#site-header').append(makeHeader(categories));
    document.querySelector('#site-footer').append(makeFooter(categories));
    if (page === 'article') { renderArticle(); return; }
    const params = new URLSearchParams(location.search);
    const category = page === 'category' ? findCategory(categories, params.get('id')) : null;
    const posts = page === 'category' ? (category ? getPostsByCategory(category.id) : []) : getPosts();
    renderListing(posts, category || (page === 'category' ? { title: 'Không tìm thấy chuyên mục' } : null));
    const loading = document.querySelector('#loading-state');
    if (loading) loading.hidden = true;
    const note = document.querySelector('#data-note');
    if (posts.length < 3) { note.hidden = false; note.textContent = `Hiện có ${posts.length} bài đã xác minh trong dữ liệu. Crawler có thể bổ sung bài từ nguồn công khai.`; }
    document.querySelector('#refresh-news')?.addEventListener('click', () => refreshLatest(true));
    void refreshLatest(false);
  } catch (error) {
    const region = document.querySelector('main');
    region?.prepend(element('p', 'error-banner', `Không thể tải dữ liệu: ${error.message}`));
  }
}

start();