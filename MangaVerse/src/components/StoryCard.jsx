import { BookOpen, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function StoryCard({ story, favorite, onToggleFavorite, chapterLabel }) {
  const chapters = story.chapters?.length || 0
  return (
    <article className="story-card">
      <Link to={`/story/${story.id}`} className="cover-link" aria-label={`Xem ${story.title}`}>
        <img className="story-cover" src={story.cover} alt={`Bìa minh họa ${story.title}`} loading="lazy" />
        <span className="cover-badge">{story.status}</span>
      </Link>
      <button
        className={`favorite-button ${favorite ? 'is-favorite' : ''}`}
        onClick={() => onToggleFavorite(story.id)}
        aria-label={favorite ? `Bỏ yêu thích ${story.title}` : `Thêm ${story.title} vào yêu thích`}
        title={favorite ? 'Bỏ yêu thích' : 'Thêm yêu thích'}
      ><Heart size={17} fill={favorite ? 'currentColor' : 'none'} /></button>
      <div className="story-card-body">
        <Link to={`/story/${story.id}`} className="story-title">{story.title}</Link>
        <div className="genre-line">{story.genres.slice(0, 2).join(' · ')}</div>
        <div className="card-meta"><span><BookOpen size={14} /> {chapterLabel || `${chapters} chapter`}</span><Link to={`/story/${story.id}`} className="read-link">Đọc ngay <span aria-hidden="true">→</span></Link></div>
      </div>
    </article>
  )
}
