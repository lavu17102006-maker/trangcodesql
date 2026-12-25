const FAVORITES_KEY = 'mangaverse:favorites'
const HISTORY_KEY = 'mangaverse:history'

function read(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null')
    return value ?? fallback
  } catch {
    return fallback
  }
}

export const getFavorites = () => read(FAVORITES_KEY, [])
export const setFavorites = (items) => localStorage.setItem(FAVORITES_KEY, JSON.stringify(items))
export const getHistory = () => read(HISTORY_KEY, [])
export const saveHistoryEntry = (entry) => {
  const history = getHistory().filter((item) => item.storyId !== entry.storyId)
  localStorage.setItem(HISTORY_KEY, JSON.stringify([{ ...entry, readAt: new Date().toISOString() }, ...history]))
}
export const removeHistoryEntry = (storyId) => {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(getHistory().filter((item) => item.storyId !== storyId)))
}
export const getTheme = () => read('mangaverse:theme', 'dark')
export const setTheme = (theme) => localStorage.setItem('mangaverse:theme', JSON.stringify(theme))
