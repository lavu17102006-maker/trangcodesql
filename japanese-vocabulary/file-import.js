const aliases = {
  kanji: ['kanji', '漢字', 'japanese', 'jp'], hiragana: ['hiragana', 'kana', 'reading', '読み', 'cach doc'], meaning: ['meaning', 'vietnamese', 'nghia', 'nghĩa', 'translation', 'definition'], category: ['category', 'level', 'jlpt', 'cap do', 'cấp độ']
};
const cleanKey = value => String(value || '').toLocaleLowerCase('vi').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ _-]/g, '');
export function detectColumns(headers) {
  const result = {};
  Object.entries(aliases).forEach(([field, names]) => { const match = headers.find(header => names.some(name => cleanKey(header) === cleanKey(name))); if (match) result[field] = match; });
  return result;
}
function rowsToItems(rows, mapping = {}) {
  return rows.map(row => ({ kanji: row[mapping.kanji] ?? row.kanji ?? '', hiragana: row[mapping.hiragana] ?? row.hiragana ?? '', meaning: row[mapping.meaning] ?? row.meaning ?? '', category: row[mapping.category] ?? row.category ?? '' }));
}
function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim());
  const parseLine = line => { const cells = []; let cell = '', quoted = false; for (let i = 0; i < line.length; i += 1) { const char = line[i]; if (char === '"' && line[i + 1] === '"') { cell += '"'; i += 1; } else if (char === '"') quoted = !quoted; else if (char === ',' && !quoted) { cells.push(cell.trim()); cell = ''; } else cell += char; } cells.push(cell.trim()); return cells; };
  const headers = parseLine(lines.shift()); return { rows: lines.map(line => Object.fromEntries(parseLine(line).map((value, index) => [headers[index], value]))), headers };
}
function parseTxt(text) { return { rows: text.split(/\r?\n/).filter(line => line.trim()).map(line => { const [kanji, hiragana, meaning, category] = line.split('|'); return { kanji, hiragana, meaning, category }; }), headers: ['kanji', 'hiragana', 'meaning', 'category'] }; }
export async function parseFile(file) {
  const extension = file.name.split('.').pop().toLowerCase();
  if (extension === 'xlsx' || extension === 'xls') { if (!window.XLSX) throw new Error('Thư viện Excel chưa tải xong.'); const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' }); const sheet = workbook.Sheets[workbook.SheetNames[0]]; const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' }); return { rows, headers: rows.length ? Object.keys(rows[0]) : [] }; }
  const text = await file.text();
  if (extension === 'json') { const data = JSON.parse(text); const rows = Array.isArray(data) ? data : (data.words || data.vocabulary || []); return { rows, headers: rows.length ? Object.keys(rows[0]) : [] }; }
  return extension === 'txt' ? parseTxt(text) : parseCsv(text);
}
export async function importFile(file) { const parsed = await parseFile(file); const mapping = detectColumns(parsed.headers); return { ...parsed, items: rowsToItems(parsed.rows, mapping), mapping }; }
export function downloadFile(filename, content, type = 'text/plain;charset=utf-8') { const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); URL.revokeObjectURL(url); }
export function exportCsv(items) { const escape = value => `"${String(value ?? '').replace(/"/g, '""')}"`; return ['kanji,hiragana,meaning,category', ...items.map(item => [item.kanji, item.hiragana, item.meaning, item.category].map(escape).join(','))].join('\n'); }
