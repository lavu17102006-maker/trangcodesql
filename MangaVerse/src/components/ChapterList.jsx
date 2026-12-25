import { ArrowDownWideNarrow, BookOpen } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function ChapterList({ story }) {
  return (
    <section className="chapter-section">
      <div className="section-heading chapter-heading"><div><p className="eyebrow">BẮT ĐẦU ĐỌC</p><h2>Danh sách chapter <span className="count-pill">{story.chapters.length}</span></h2></div><span className="chapter-sort"><ArrowDownWideNarrow size={15} /> Mới nhất</span></div>
      <div className="chapter-list">
        {[...story.chapters].reverse().map((chapter) => (
          <Link className="chapter-row" key={chapter.id} to={`/story/${story.id}/chapter/${chapter.number}`}>
            <span className="chapter-icon"><BookOpen size={17} /></span>
            <span className="chapter-name">Chapter {chapter.number}: {chapter.title}</span>
            <span className="chapter-pages">{chapter.images.length} trang</span>
            <time>{chapter.publishedAt}</time>
          </Link>
        ))}
      </div>
    </section>
  )
}
