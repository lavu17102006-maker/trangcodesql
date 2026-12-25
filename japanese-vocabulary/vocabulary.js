export const SAMPLE_VOCABULARY = [
  ['学校','がっこう','trường học','N5'], ['先生','せんせい','giáo viên','N5'], ['学生','がくせい','học sinh','N5'], ['大学','だいがく','đại học','N5'], ['日本','にほん','Nhật Bản','N5'], ['今日','きょう','hôm nay','N5'], ['明日','あした','ngày mai','N5'], ['昨日','きのう','hôm qua','N5'], ['時間','じかん','thời gian','N5'], ['友達','ともだち','bạn bè','N5'], ['猫','ねこ','mèo','N5'], ['犬','いぬ','chó','N5'], ['水','みず','nước','N5'], ['山','やま','núi','N5'], ['川','かわ','sông','N5'], ['人','ひと','người','N5'], ['車','くるま','xe ô tô','N5'], ['電車','でんしゃ','tàu điện','N5'], ['駅','えき','nhà ga','N5'], ['本','ほん','sách','N5']
];

export function createVocabulary(rows = SAMPLE_VOCABULARY) {
  const seen = new Set();
  return rows.map((row, index) => {
    const item = Array.isArray(row) ? { kanji: row[0], hiragana: row[1], meaning: row[2], category: row[3] } : row;
    const vocabulary = { id: item.id || `${Date.now()}-${index}`, kanji: String(item.kanji || '').trim(), hiragana: String(item.hiragana || '').trim(), meaning: String(item.meaning || '').trim(), category: String(item.category || item.level || '').trim() || 'Chưa phân loại', note: String(item.note || '').trim(), correct: Number(item.correct) || 0, wrong: Number(item.wrong) || 0 };
    const key = `${vocabulary.kanji}|${vocabulary.hiragana}|${vocabulary.meaning}`.toLowerCase();
    if (!vocabulary.hiragana || !vocabulary.meaning || seen.has(key)) return null;
    seen.add(key);
    return vocabulary;
  }).filter(Boolean);
}

export function filterVocabulary(items, query = '', category = '') {
  const normalized = query.toLocaleLowerCase('vi');
  return items.filter(item => (!category || item.category === category) && (!normalized || [item.kanji, item.hiragana, item.meaning].some(value => value.toLocaleLowerCase('vi').includes(normalized))));
}

export function getCategories(items) { return [...new Set(items.map(item => item.category).filter(Boolean))].sort(); }
export function getRandomItem(items) { return items[Math.floor(Math.random() * items.length)]; }
export function shuffle(items) { return [...items].sort(() => Math.random() - 0.5); }
export function mergeVocabulary(current, incoming) { return createVocabulary([...current, ...incoming]); }
export function updateVocabulary(items, id, changes) { return items.map(item => item.id === id ? { ...item, ...changes } : item); }
export function removeVocabulary(items, id) { return items.filter(item => item.id !== id); }
