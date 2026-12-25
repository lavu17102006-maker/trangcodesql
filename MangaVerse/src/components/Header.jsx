import { BookOpen, Heart, History, Home, List, Moon, Search, Sun, Tags } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'

const links = [
  [Home, 'Trang chủ', '/'],
  [List, 'Danh sách truyện', '/stories'],
  [Tags, 'Thể loại', '/stories#genres'],
  [Heart, 'Yêu thích', '/favorites'],
  [History, 'Lịch sử', '/history'],
]

export default function Header({ query, setQuery, theme, toggleTheme }) {
  return (
    <header className="site-header">
      <div className="header-main">
        <Link className="brand" to="/"><span className="brand-icon"><BookOpen size={19} /></span><span>Manga<span>Verse</span></span></Link>
        <form className="search-box" onSubmit={(event) => event.preventDefault()}>
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm tên truyện..." aria-label="Tìm truyện" />
          {query && <button type="button" className="clear-search" onClick={() => setQuery('')} aria-label="Xóa tìm kiếm">×</button>}
        </form>
        <button className="icon-button theme-toggle" onClick={toggleTheme} title="Đổi giao diện" aria-label="Đổi giao diện">{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>
      </div>
      <nav className="main-nav" aria-label="Điều hướng chính">
        {links.map(([Icon, label, to]) => <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={16} /><span>{label}</span></NavLink>)}
      </nav>
    </header>
  )
}
