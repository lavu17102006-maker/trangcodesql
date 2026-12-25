const KEYS = { vocabulary: 'jpVocabulary', history: 'jpQuizHistory', statistics: 'jpStatistics', settings: 'jpSettings' };
const DEFAULT_STATISTICS = { quizzes: 0, questions: 0, correct: 0, wrong: 0 };
function read(key, fallback) { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } }
function write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
export const storage = {
  getVocabulary: fallback => read(KEYS.vocabulary, fallback), saveVocabulary: value => write(KEYS.vocabulary, value),
  getHistory: () => read(KEYS.history, []), saveHistory: value => write(KEYS.history, value),
  getStatistics: () => ({ ...DEFAULT_STATISTICS, ...read(KEYS.statistics, {}) }), saveStatistics: value => write(KEYS.statistics, value),
  getSettings: () => read(KEYS.settings, { theme: 'light', prioritizeWrong: false }), saveSettings: value => write(KEYS.settings, value),
  recordQuiz: (result) => { const stats = storage.getStatistics(); storage.saveStatistics({ quizzes: stats.quizzes + 1, questions: stats.questions + result.total, correct: stats.correct + result.correct, wrong: stats.wrong + result.wrong }); storage.saveHistory([{ ...result, date: new Date().toISOString() }, ...storage.getHistory()].slice(0, 10)); },
  clear: () => Object.values(KEYS).forEach(key => localStorage.removeItem(key))
};
