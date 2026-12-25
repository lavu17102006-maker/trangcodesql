import { useEffect, useState } from 'react'

function ReaderImage({ image, index, width }) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  if (failed) return <div className="image-error" role="img" aria-label={`Không tải được trang ${index + 1}`}><span>Không tải được hình ảnh</span><small>Kiểm tra đường dẫn ảnh trong dữ liệu chapter.</small></div>
  return (
    <div className="reader-image-wrap" style={{ maxWidth: width }}>
      {!loaded && <div className="image-skeleton" aria-label="Đang tải ảnh" />}
      <img
        src={image.src}
        alt={image.alt || `Trang ${index + 1}`}
        className={`reader-image ${loaded ? 'loaded' : ''}`}
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
      />
      {image.placeholder && <span className="placeholder-label">MINH HỌA PLACEHOLDER</span>}
    </div>
  )
}

export default function ChapterReader({ chapter, width }) {
  return <div className="reader-pages">{chapter.images.map((image, index) => <ReaderImage key={`${image.src}-${index}`} image={image} index={index} width={width} />)}</div>
}
