import { importPosts, initializeStorage, savePost } from './storage.js';

const form = document.querySelector('#crawler-form');
const status = document.querySelector('#crawler-status');
const output = document.querySelector('#crawler-result');
const saveButton = document.querySelector('#save-post');
const viewButton = document.querySelector('#view-post');
const postsFile = document.querySelector('#posts-file');
const importButton = document.querySelector('#import-posts');
const importStatus = document.querySelector('#import-status');
let currentPost = null;
let selectedFile = null;

async function crawlArticle(url) {
  const response = await fetch('/api/crawl', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url })
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'Không thể thu thập bài viết.');
  return result.post;
}

form.addEventListener('submit', async event => {
  event.preventDefault(); currentPost = null; saveButton.disabled = true; viewButton.disabled = true;
  status.textContent = 'Đang tải trang nguồn và phân tích metadata…'; status.className = 'status-line is-loading';
  output.textContent = 'Đang thu thập…';
  try {
    await initializeStorage();
    currentPost = await crawlArticle(document.querySelector('#article-url').value.trim());
    output.textContent = JSON.stringify(currentPost, null, 2);
    saveButton.disabled = false; status.textContent = 'Đã trích xuất metadata từ trang nguồn.'; status.className = 'status-line is-success';
  } catch (error) {
    output.textContent = 'Không có dữ liệu được tạo.'; status.textContent = error.message; status.className = 'status-line is-error';
  }
});

saveButton.addEventListener('click', () => {
  if (!currentPost) return;
  try {
    const saved = savePost(currentPost); currentPost = saved;
    status.textContent = 'Đã lưu bài viết vào LocalStorage.'; status.className = 'status-line is-success'; viewButton.disabled = false;
  } catch (error) { status.textContent = error.message; status.className = 'status-line is-error'; }
});

viewButton.addEventListener('click', () => {
  if (currentPost) location.href = `article.html?id=${encodeURIComponent(currentPost.id)}`;
});

postsFile.addEventListener('change', () => {
  selectedFile = postsFile.files?.[0] || null;
  importButton.disabled = !selectedFile;
  importStatus.textContent = selectedFile ? `Đã chọn ${selectedFile.name}.` : 'Chưa chọn tệp.';
  importStatus.className = 'status-line';
});

importButton.addEventListener('click', async () => {
  if (!selectedFile) return;
  importButton.disabled = true;
  try {
    const data = JSON.parse(await selectedFile.text());
    await initializeStorage();
    const total = importPosts(data, { restoreDeleted: true });
    importStatus.textContent = `Đã nhập dữ liệu. Tổng cộng ${total} bài trong LocalStorage.`;
    importStatus.className = 'status-line is-success';
  } catch (error) {
    importStatus.textContent = error.message || 'Tệp JSON không hợp lệ.';
    importStatus.className = 'status-line is-error';
  } finally { importButton.disabled = !selectedFile; }
});

document.querySelector('#site-header').innerHTML = '<header class="site-header"><div class="masthead page-shell"><a class="brand" href="index.html">Tin Mạch</a><p class="brand-tagline">Tin tức, rõ mạch.</p><div class="header-tools"><a class="crawler-link" href="index.html">Về trang chủ</a></div></div></header>';
document.querySelector('#site-footer').innerHTML = `<footer class="site-footer"><div class="footer-bottom page-shell">© ${new Date().getFullYear()} Tin Mạch · Dự án học tập</div></footer>`;