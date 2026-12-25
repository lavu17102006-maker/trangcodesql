import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUp, BookOpen, Check, Heart, History, List, Maximize, Search, Settings2, Sparkles } from 'lucide-react'
import { Link, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import Header from './components/Header.jsx'
import StoryCard from './components/StoryCard.jsx'
import ChapterList from './components/ChapterList.jsx'
import ChapterReader from './components/ChapterReader.jsx'
import { getStories, seedStories } from './data/stories.js'
import { getFavorites, getHistory, getTheme, removeHistoryEntry, saveHistoryEntry, setFavorites, setTheme } from './utils/storage.js'

const genres = ['Action', 'Adventure', 'Fantasy', 'Romance', 'Comedy', 'School Life', 'Mystery', 'Horror', 'Slice of Life', 'Sci-Fi']

function SectionTitle({ eyebrow, title, link, linkLabel = 'Xem tất cả' }) {
  return <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>{link && <Link className="text-link" to={link}>{linkLabel} <ArrowRight size={15} /></Link>}</div>
}

function StoryGrid({ stories, favorites, toggleFavorite, empty = 'Chưa có truyện nào ở đây.' }) {
  if (!stories.length) return <div className="empty-state"><BookOpen size={32} /><p>{empty}</p><Link className="button primary small" to="/stories">Khám phá truyện</Link></div>
  return <div className="story-grid">{stories.map((story) => <StoryCard key={story.id} story={story} favorite={favorites.includes(story.id)} onToggleFavorite={toggleFavorite} />)}</div>
}

function HomePage({ stories, favorites, toggleFavorite, query, selectedGenre, setSelectedGenre }) {
  const visible = stories.filter((story) => !query || story.title.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi')))
  const featured = visible.find((story) => story.featured) || visible[0]
  const popular = [...visible].sort((a, b) => b.popularity - a.popularity).slice(0, 5)
  const filtered = selectedGenre ? visible.filter((story) => story.genres.includes(selectedGenre)) : visible
  if (query) return <main className="page-shell"><SectionTitle eyebrow="KẾT QUẢ TÌM KIẾM" title={`Truyện có tên “${query}”`} /><StoryGrid stories={visible} favorites={favorites} toggleFavorite={toggleFavorite} empty="Không tìm thấy truyện phù hợp. Hãy thử từ khóa khác." /></main>
  return (
    <main>
      {featured && <section className="hero">
        <div className="hero-copy"><span className="featured-label"><Sparkles size={14} /> TRUYỆN NỔI BẬT</span><p className="eyebrow">MANGAVERSE ORIGINAL</p><h1>{featured.title}</h1><p className="hero-description">{featured.description}</p><div className="hero-tags">{featured.genres.map((genre) => <span key={genre}>{genre}</span>)}<span>{featured.status}</span></div><div className="hero-actions"><Link className="button primary" to={`/story/${featured.id}`}><BookOpen size={17} /> Khám phá ngay</Link><Link className="button secondary" to={`/story/${featured.id}/chapter/1`}>Đọc chapter 1 <ArrowRight size={16} /></Link></div><div className="hero-pagination"><i className="active" /><i /><i /></div></div>
        <div className="hero-art"><img src={featured.cover} alt={`Bìa minh họa ${featured.title}`} /><div className="art-glow" /></div>
      </section>}
      <main className="page-shell">
        <section className="section-block"><SectionTitle eyebrow="ĐƯỢC ĐỌC NHIỀU" title="Truyện phổ biến" link="/stories" /><StoryGrid stories={popular} favorites={favorites} toggleFavorite={toggleFavorite} /></section>
        <section className="section-block"><SectionTitle eyebrow="MỚI NHẤT" title="Truyện cập nhật gần đây" link="/stories" /><StoryGrid stories={[...visible].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5)} favorites={favorites} toggleFavorite={toggleFavorite} /></section>
        <section className="section-block" id="genres"><SectionTitle eyebrow="KHÁM PHÁ THEO GU" title="Chọn thể loại" /><div className="genre-filters"><button className={!selectedGenre ? 'selected' : ''} onClick={() => setSelectedGenre('')}>Tất cả</button>{genres.map((genre) => <button key={genre} className={selectedGenre === genre ? 'selected' : ''} onClick={() => setSelectedGenre(selectedGenre === genre ? '' : genre)}>{genre}</button>)}</div></section>
        <section className="section-block"><SectionTitle eyebrow="THƯ VIỆN MANGAVERSE" title={selectedGenre ? `Truyện ${selectedGenre}` : 'Tất cả truyện'} /><StoryGrid stories={filtered} favorites={favorites} toggleFavorite={toggleFavorite} /></section>
        <p className="demo-note"><Sparkles size={14} /> Truyện và nội dung đều là dữ liệu hư cấu mẫu. Hình ảnh hiện tại là minh họa SVG placeholder, không phải tranh AI hay trang truyện hoàn chỉnh.</p>
      </main>
    </main>
  )
}

function CatalogPage({ stories, favorites, toggleFavorite, query, selectedGenre, setSelectedGenre }) {
  const visible = stories.filter((story) => (!query || story.title.toLocaleLowerCase('vi').includes(query.toLocaleLowerCase('vi'))) && (!selectedGenre || story.genres.includes(selectedGenre)))
  return <main className="page-shell page-top"><SectionTitle eyebrow="THƯ VIỆN MANGAVERSE" title="Danh sách truyện" /><div id="genres" className="genre-filters catalog-filters"><button className={!selectedGenre ? 'selected' : ''} onClick={() => setSelectedGenre('')}>Tất cả</button>{genres.map((genre) => <button key={genre} className={selectedGenre === genre ? 'selected' : ''} onClick={() => setSelectedGenre(selectedGenre === genre ? '' : genre)}>{genre}</button>)}</div><p className="result-count">{visible.length} bộ truyện</p><StoryGrid stories={visible} favorites={favorites} toggleFavorite={toggleFavorite} empty="Không có truyện phù hợp với bộ lọc." /></main>
}

function SavedPage({ stories, favorites, toggleFavorite, history, isHistory, onRemove }) {
  const savedStories = isHistory
    ? history.map((entry) => ({ story: stories.find((story) => story.id === entry.storyId), entry })).filter((item) => item.story)
    : stories.filter((story) => favorites.includes(story.id))
  const title = isHistory ? 'Lịch sử đọc' : 'Truyện yêu thích'
  return <main className="page-shell page-top"><SectionTitle eyebrow="CÁ NHÂN" title={title} /><p className="page-intro">{isHistory ? 'Tiếp tục đọc từ chapter và vị trí bạn đã lưu.' : 'Những câu chuyện bạn đã đánh dấu để đọc sau.'}</p>{!savedStories.length ? <div className="empty-state"><Heart size={32} /><p>{isHistory ? 'Bạn chưa đọc truyện nào.' : 'Bạn chưa thêm truyện yêu thích.'}</p><Link className="button primary small" to="/stories">Khám phá truyện</Link></div> : <div className="story-grid">{savedStories.map((item) => {
    const story = isHistory ? item.story : item
    const entry = isHistory ? item.entry : null
    const chapter = entry && story.chapters.find((item) => item.number === entry.chapterNumber)
    return <article className="saved-card" key={story.id}><StoryCard story={story} favorite={favorites.includes(story.id)} onToggleFavorite={toggleFavorite} chapterLabel={entry ? `Chapter ${entry.chapterNumber}` : undefined} />{entry && <div className="saved-actions"><Link to={`/story/${story.id}/chapter/${entry.chapterNumber}`} className="button primary small">Đọc tiếp <ArrowRight size={14} /></Link><span>{entry.readAt ? new Date(entry.readAt).toLocaleDateString('vi-VN') : ''}</span><button className="remove-link" onClick={() => onRemove(story.id)}>Xóa lịch sử</button>{chapter && <span className="sr-only">Chapter {chapter.title}</span>}</div>}</article>
  })}</div>}</main>
}

function DetailPage({ stories, favorites, toggleFavorite, history }) {
  const { storyId } = useParams()
  const story = stories.find((item) => item.id === storyId)
  if (!story) return <NotFound message="Không tìm thấy truyện này." />
  const last = history.find((entry) => entry.storyId === story.id)
  const chapterNumber = Math.min(Math.max(last?.chapterNumber || 1, 1), story.chapters.length)
  return <main className="page-shell page-top">
    <Link className="back-link" to="/stories"><ArrowLeft size={16} /> Danh sách truyện</Link>
    <section className="detail-panel"><div className="detail-cover-wrap"><img className="detail-cover" src={story.cover} alt={`Bìa minh họa ${story.title}`} /><span className="cover-badge">{story.status}</span></div><div className="detail-info"><p className="eyebrow">MANGAVERSE ORIGINAL</p><h1>{story.title}</h1><div className="detail-author">Tác giả <strong>{story.author}</strong><span>•</span><span>{story.chapters.length} chapter</span></div><div className="hero-tags">{story.genres.map((genre) => <span key={genre}>{genre}</span>)}</div><p className="detail-description">{story.description}</p><div className="detail-actions"><Link className="button primary" to={`/story/${story.id}/chapter/1`}><BookOpen size={17} /> Đọc từ đầu</Link><Link className="button secondary" to={`/story/${story.id}/chapter/${chapterNumber}`}><History size={16} /> {last ? 'Đọc tiếp' : 'Chapter mới nhất'}</Link><button className={`button secondary ${favorites.includes(story.id) ? 'favorite-active' : ''}`} onClick={() => toggleFavorite(story.id)}><Heart size={16} fill={favorites.includes(story.id) ? 'currentColor' : 'none'} />{favorites.includes(story.id) ? 'Đã yêu thích' : 'Yêu thích'}</button></div><div className="detail-stats"><span><strong>{story.chapters.length}</strong> Chapter</span><span><strong>{story.status}</strong> Trạng thái</span><span><strong>{story.genre}</strong> Thể loại chính</span></div></div></section>
    <ChapterList story={story} />
    <p className="demo-note"><Sparkles size={14} /> Ảnh trong chapter là minh họa SVG placeholder, chưa phải tranh truyện hoàn chỉnh được tạo bởi AI.</p>
  </main>
}

function ReaderPage({ stories, onRead }) {
  const { storyId, chapterNumber: rawChapter } = useParams()
  const navigate = useNavigate()
  const story = stories.find((item) => item.id === storyId)
  const number = Number(rawChapter)
  if (!story) return <NotFound message="Không tìm thấy truyện này." />
  const chapterIndex = story.chapters.findIndex((chapter) => chapter.number === number)
  if (!Number.isInteger(number) || chapterIndex < 0) return <NotFound message="Không tìm thấy chapter này." />
  const chapter = story.chapters[chapterIndex]
  const previous = story.chapters[chapterIndex - 1]
  const next = story.chapters[chapterIndex + 1]
  const [width, setWidth] = useState(() => localStorage.getItem('mangaverse:reader-width') || '860px')
  const [progress, setProgress] = useState(0)
  const location = useLocation()
  useEffect(() => {
    onRead(story.id, chapter.number)
    const savedScroll = Number(sessionStorage.getItem(`mangaverse:scroll:${story.id}:${chapter.number}`) || 0)
    window.scrollTo(0, savedScroll)
    const handleScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(100, Math.round((window.scrollY / max) * 100)) : 0)
      sessionStorage.setItem(`mangaverse:scroll:${story.id}:${chapter.number}`, String(window.scrollY))
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [story.id, chapter.number, location.key, onRead])
  const goTo = (target) => {
    if (target) navigate(`/story/${story.id}/chapter/${target.number}`)
  }
  const changeWidth = (value) => {
    setWidth(value)
    localStorage.setItem('mangaverse:reader-width', value)
  }
  const fullscreen = async () => {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.()
    else await document.exitFullscreen?.()
  }
  return <main className="reader-page">
    <div className="reading-progress"><span style={{ width: `${progress}%` }} /></div>
    <header className="reader-toolbar">
      <Link className="reader-back" to={`/story/${story.id}`}><ArrowLeft size={18} /><span>Chi tiết truyện</span></Link>
      <div className="reader-title"><strong>{story.title}</strong><span>Chapter {chapter.number}: {chapter.title}</span></div>
      <div className="reader-controls">
        <button className="icon-button" disabled={!previous} onClick={() => goTo(previous)} aria-label="Chapter trước"><ArrowLeft size={18} /></button>
        <select value={chapter.number} aria-label="Chọn chapter" onChange={(event) => navigate(`/story/${story.id}/chapter/${event.target.value}`)}>{story.chapters.map((item) => <option value={item.number} key={item.id}>Chapter {item.number}</option>)}</select>
        <button className="icon-button" disabled={!next} onClick={() => goTo(next)} aria-label="Chapter tiếp theo"><ArrowRight size={18} /></button>
        <button className="icon-button reader-settings" onClick={() => changeWidth(width === '860px' ? '680px' : '860px')} title="Đổi chiều rộng ảnh"><Settings2 size={18} /></button>
        <button className="icon-button reader-fullscreen" onClick={fullscreen} title="Toàn màn hình"><Maximize size={17} /></button>
      </div>
    </header>
    <div className="reader-chapter-label"><span>{story.title}</span><b>/</b><span>Chapter {chapter.number}: {chapter.title}</span></div>
    <ChapterReader chapter={chapter} width={width} />
    <section className="end-chapter"><div className="chapter-end-mark"><BookOpen size={19} /></div><h2>Bạn đã đọc hết chapter {chapter.number}</h2><p>{story.title} · Chapter {chapter.number}: {chapter.title}</p><div className="end-chapter-actions"><button className="button secondary" disabled={!previous} onClick={() => goTo(previous)}><ArrowLeft size={16} /> Chapter trước</button><Link className="button secondary" to={`/story/${story.id}`}><List size={16} /> Danh sách chapter</Link><button className="button primary" disabled={!next} onClick={() => goTo(next)}>Chapter tiếp theo <ArrowRight size={16} /></button></div></section>
    <button className="back-to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Cuộn lên đầu"><ArrowUp size={19} /></button>
  </main>
}

function ManagePage({ stories, updateStories }) {
  const [json, setJson] = useState(() => JSON.stringify(stories, null, 2))
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => setJson(JSON.stringify(stories, null, 2)), [stories])
  const save = () => {
    try {
      const parsed = JSON.parse(json)
      if (!Array.isArray(parsed) || parsed.some((story) => !story.id || !story.title || !Array.isArray(story.chapters))) throw new Error('Dữ liệu cần là danh sách truyện có id, title và chapters.')
      localStorage.setItem('mangaverse:stories', JSON.stringify(parsed))
      updateStories(parsed)
      setMessage(`Đã lưu ${parsed.length} bộ truyện vào trình duyệt.`)
      setError(false)
    } catch (reason) {
      setMessage(reason.message || 'JSON không hợp lệ.')
      setError(true)
    }
  }
  const reset = () => {
    localStorage.removeItem('mangaverse:stories')
    updateStories(seedStories)
    setJson(JSON.stringify(seedStories, null, 2))
    setMessage('Đã khôi phục dữ liệu mẫu.')
    setError(false)
  }
  const download = () => {
    const file = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(file)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'mangaverse-stories.json'
    anchor.click()
    URL.revokeObjectURL(url)
  }
  return <main className="page-shell page-top manage-page"><SectionTitle eyebrow="CÔNG CỤ" title="Quản lý dữ liệu truyện" /><p className="page-intro">Thêm/sửa truyện, chapter, bìa và danh sách ảnh bằng JSON. Dữ liệu được lưu trên trình duyệt này; ảnh thực có thể đặt dưới <code>public/stories/{'{storyId}'}/chapters/{'{chapterId}'}/</code>, rồi thêm đường dẫn vào trường <code>images[].src</code>. Trình duyệt tĩnh không tự liệt kê file trong thư mục.</p><div className="manage-notice"><Sparkles size={17} /><span>Dữ liệu demo có 20 bộ truyện và 100 chapter. Ảnh minh họa được đánh dấu <code>placeholder: true</code>; chưa có ảnh truyện AI.</span></div><textarea className="json-editor" spellCheck="false" value={json} onChange={(event) => setJson(event.target.value)} aria-label="Dữ liệu truyện JSON" /><div className="manage-actions"><button className="button primary" onClick={save}><Check size={16} /> Lưu dữ liệu</button><button className="button secondary" onClick={download}>Tải JSON</button><button className="button secondary" onClick={reset}>Khôi phục mẫu</button></div>{message && <p className={`form-message ${error ? 'error' : ''}`}>{message}</p>}</main>
}

function NotFound({ message }) {
  return <main className="page-shell page-top not-found"><div className="not-found-icon"><Search size={27} /></div><h1>Không tìm thấy</h1><p>{message}</p><Link className="button primary" to="/">Về trang chủ</Link></main>
}

function Footer() {
  return <footer className="site-footer"><Link className="brand" to="/"><span className="brand-icon"><BookOpen size={18} /></span><span>Manga<span>Verse</span></span></Link><p>Nơi những câu chuyện nguyên bản bắt đầu.</p><div><Link to="/manage">Quản lý dữ liệu</Link><span>Ảnh demo là placeholder SVG • 2026 MangaVerse</span></div></footer>
}

export default function App() {
  const [stories, setStories] = useState(getStories)
  const [favorites, setFavoriteState] = useState(getFavorites)
  const [history, setHistory] = useState(getHistory)
  const [query, setQuery] = useState('')
  const [selectedGenre, setSelectedGenre] = useState('')
  const [theme, setThemeState] = useState(getTheme)
  const location = useLocation()
  const navigate = useNavigate()
  const isReader = /^\/story\/[^/]+\/chapter\/[^/]+/.test(location.pathname)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  useEffect(() => {
    if (location.hash === '#genres') document.getElementById('genres')?.scrollIntoView({ behavior: 'smooth' })
  }, [location.hash])
  const toggleFavorite = (storyId) => {
    const updated = favorites.includes(storyId) ? favorites.filter((id) => id !== storyId) : [storyId, ...favorites]
    setFavoriteState(updated)
    setFavorites(updated)
  }
  const onRead = useCallback((storyId, chapterNumber) => {
    saveHistoryEntry({ storyId, chapterNumber })
    setHistory(getHistory())
  }, [])
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setThemeState(next)
    setTheme(next)
  }
  const noHeader = isReader
  return <div className="app-shell">
    {!noHeader && <Header query={query} setQuery={setQuery} theme={theme} toggleTheme={toggleTheme} />}
    {!noHeader && <div className="mobile-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm tên truyện..." /></div>}
    <Routes>
      <Route path="/" element={<HomePage stories={stories} favorites={favorites} toggleFavorite={toggleFavorite} query={query} selectedGenre={selectedGenre} setSelectedGenre={setSelectedGenre} />} />
      <Route path="/stories" element={<CatalogPage stories={stories} favorites={favorites} toggleFavorite={toggleFavorite} query={query} selectedGenre={selectedGenre} setSelectedGenre={setSelectedGenre} />} />
      <Route path="/favorites" element={<SavedPage stories={stories} favorites={favorites} toggleFavorite={toggleFavorite} history={history} />} />
      <Route path="/history" element={<SavedPage stories={stories} favorites={favorites} toggleFavorite={toggleFavorite} history={history} isHistory onRemove={(id) => { removeHistoryEntry(id); setHistory(getHistory()) }} />} />
      <Route path="/manage" element={<ManagePage stories={stories} updateStories={setStories} />} />
      <Route path="/story/:storyId" element={<DetailPage stories={stories} favorites={favorites} toggleFavorite={toggleFavorite} history={history} />} />
      <Route path="/story/:storyId/chapter/:chapterNumber" element={<ReaderPage stories={stories} onRead={onRead} />} />
      <Route path="*" element={<NotFound message="Trang bạn tìm không tồn tại." />} />
    </Routes>
    {!noHeader && <Footer />}
    {!noHeader && <button className="back-to-top site-back-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Cuộn lên đầu trang"><ArrowUp size={19} /></button>}
  </div>
}
