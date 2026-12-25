const storySeeds = [
  ['story-01', 'Bản Đồ Sao Rơi', 'Linh Vũ', 'Fantasy, Adventure', 'Đang cập nhật', 'Khi một tấm bản đồ rơi xuống từ bầu trời, cô thợ đóng thuyền An bắt đầu hành trình tìm những hòn đảo chỉ xuất hiện trong mưa sao.', 'Kỳ ảo', '#7057ff'],
  ['story-02', 'Thành Phố Sau Màn Sương', 'Minh Kha', 'Mystery, Horror', 'Đang cập nhật', 'Mỗi đêm, một con phố mới xuất hiện trong màn sương. Nhật ký của người gác đèn là manh mối duy nhất để tìm đường trở về.', 'Bí ẩn', '#47698d'],
  ['story-03', 'Tiệm Hoa Của Ngày Mai', 'An Nhiên', 'Romance, Slice of Life', 'Hoàn thành', 'Một tiệm hoa nhỏ nhận những lá thư gửi từ tương lai, giúp hai người xa lạ học cách nói lời mình vẫn giấu kín.', 'Lãng mạn', '#db759a'],
  ['story-04', 'Đội Săn Rồng Tập Sự', 'Bảo Nguyên', 'Action, Comedy', 'Đang cập nhật', 'Bốn học viên vụng về phải hợp sức bảo vệ ngôi làng, dù con rồng duy nhất họ gặp lại rất thích ăn bánh bao.', 'Hành động', '#d77c44'],
  ['story-05', 'Tần Số Của Cậu', 'Hạ Lam', 'School Life, Romance', 'Hoàn thành', 'Hai học sinh ở hai tầng lớp khác nhau của trường kết bạn qua một chiếc radio cũ và những bài hát tự chọn.', 'Học đường', '#597caf'],
  ['story-06', 'Nhà Ga Không Có Trên Bản Đồ', 'Đông Phong', 'Mystery, Fantasy', 'Đang cập nhật', 'Chuyến tàu đêm đưa Mai đến một sân ga kỳ lạ, nơi mỗi hành khách đang tìm kiếm một điều đã đánh mất.', 'Bí ẩn', '#7861a8'],
  ['story-07', 'Thợ Rèn Ánh Trăng', 'Quốc Thái', 'Fantasy, Action', 'Đang cập nhật', 'Một người thợ rèn trẻ chế tác vũ khí từ ánh trăng để ngăn những chiếc bóng đang nuốt dần miền núi phía bắc.', 'Kỳ ảo', '#8a6ab8'],
  ['story-08', 'Nhật Ký Của Mèo Mây', 'Mộc Miên', 'Comedy, Slice of Life', 'Hoàn thành', 'Mây là chú mèo có thể bay nhưng chỉ muốn ngủ trưa, cho đến khi một cô bé nhờ cậu tìm lại chiếc chuông bị mất.', 'Đời thường', '#65a3a5'],
  ['story-09', 'Tín Hiệu Từ Sao Biển', 'Khánh Duy', 'Sci-Fi, Adventure', 'Đang cập nhật', 'Trên trạm nghiên cứu ngoài khơi, nhóm bạn trẻ nhận được tín hiệu lạ phát ra từ một rạn san hô phát sáng.', 'Khoa học viễn tưởng', '#3c91a3'],
  ['story-10', 'Lớp Học Sau Nửa Đêm', 'Diệp Chi', 'Horror, School Life', 'Đang cập nhật', 'Một lớp học bí mật chỉ mở cửa sau nửa đêm dạy những bài học không có trong bất kỳ cuốn sách nào.', 'Kinh dị', '#725a8e'],
  ['story-11', 'Vũ Điệu Của Kiếm Gỗ', 'Thiên Phúc', 'Action, School Life', 'Hoàn thành', 'Một câu lạc bộ kiếm đạo nhỏ tìm cách giữ phòng tập, bằng những trận đấu vui nhộn và tinh thần đồng đội.', 'Hành động', '#b77b42'],
  ['story-12', 'Khu Vườn Trên Mái Nhà', 'Thảo Vy', 'Romance, Slice of Life', 'Đang cập nhật', 'Hai người hàng xóm cùng chăm một khu vườn trên mái nhà, vun trồng tình bạn giữa những ngày thành phố bận rộn.', 'Lãng mạn', '#67a37c'],
  ['story-13', 'Phi Hành Gia Nhí', 'Nam Phong', 'Sci-Fi, Comedy', 'Đang cập nhật', 'Cậu bé Tí tự chế tàu vũ trụ từ máy giặt cũ và vô tình kết bạn với một robot lạc đường.', 'Khoa học viễn tưởng', '#5394c4'],
  ['story-14', 'Bóng Đèn Cuối Hành Lang', 'Hải Yến', 'Mystery, Horror', 'Hoàn thành', 'Người trông thư viện nghe tiếng bước chân mỗi khi bóng đèn cuối hành lang chớp tắt, rồi phát hiện một câu đố bị bỏ quên.', 'Bí ẩn', '#806888'],
  ['story-15', 'Hội Bạn Bàn Cuối', 'Tú Anh', 'Comedy, School Life', 'Đang cập nhật', 'Năm người bạn lập câu lạc bộ giải quyết rắc rối ở trường, nhưng kế hoạch nào cũng đi chệch hướng theo cách đáng yêu.', 'Học đường', '#d28a55'],
  ['story-16', 'Ngọn Hải Đăng Biết Hát', 'Huyền Trang', 'Fantasy, Romance', 'Hoàn thành', 'Ngọn hải đăng trên đảo cất tiếng hát mỗi khi biển nổi gió, dẫn một nhạc công trẻ đến cuộc gặp định mệnh.', 'Kỳ ảo', '#6682ba'],
  ['story-17', 'Thành Phố Bằng Giấy', 'Gia Hân', 'Adventure, Mystery', 'Đang cập nhật', 'Một bản vẽ cũ biến khu phố bình thường thành mê cung giấy, nơi hai anh em phải lần theo những nét mực bí ẩn.', 'Phiêu lưu', '#bb775f'],
  ['story-18', 'Quán Ăn Của Phù Thủy', 'Lâm Phong', 'Fantasy, Comedy', 'Đang cập nhật', 'Phù thủy vụng về mở quán ăn đêm; mỗi món ăn giúp khách hàng giải quyết một rắc rối nhỏ trong ngày.', 'Kỳ ảo', '#9c6eb0'],
  ['story-19', 'Ngày Mưa Đi Bộ', 'Phương Thảo', 'Romance, Slice of Life', 'Hoàn thành', 'Một chiếc ô vàng được chuyền tay qua những người xa lạ, kết nối các câu chuyện nhỏ trên con phố quen.', 'Đời thường', '#588da1'],
  ['story-20', 'Đấu Trường Gió Xanh', 'Đức Anh', 'Action, Adventure', 'Đang cập nhật', 'Các đội đua trên những cỗ máy lượn tự chế tranh tài qua thung lũng gió để tìm ra người dẫn đường giỏi nhất.', 'Hành động', '#4b9986'],
]

const palettes = [
  ['#7c5cff', '#1b1935'], ['#5b86b5', '#17232d'], ['#df779a', '#362039'], ['#e69559', '#34251f'],
  ['#5797bd', '#192b43'], ['#9473ba', '#252039'], ['#b282c4', '#292238'], ['#62aaa3', '#193235'],
]

function svgData(svg) {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

function coverImage(id, title, genre, accent, index) {
  const [ink] = palettes[index % palettes.length]
  const safeTitle = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  return svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 640"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${accent}"/><stop offset="1" stop-color="${ink}"/></linearGradient><radialGradient id="r"><stop stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="480" height="640" fill="url(#g)"/><circle cx="345" cy="170" r="180" fill="url(#r)"/><path d="M-20 470 Q100 320 210 480 T520 390 V660 H-20Z" fill="#10131d" opacity=".54"/><path d="M-20 525 Q110 405 210 525 T520 450" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="5"/><circle cx="92" cy="125" r="5" fill="#fff"/><circle cx="399" cy="339" r="4" fill="#fff"/><circle cx="265" cy="80" r="3" fill="#fff"/><text x="34" y="70" fill="#fff" opacity=".82" font-family="Arial" font-size="16" letter-spacing="5">${genre.toUpperCase()}</text><text x="32" y="558" fill="#fff" font-family="Arial" font-size="38" font-weight="700">${safeTitle}</text><text x="35" y="598" fill="#fff" opacity=".74" font-family="Arial" font-size="15" letter-spacing="3">MANGAVERSE • ${id.toUpperCase()}</text></svg>`)
}

function placeholderPage(storyId, storyTitle, chapterNumber, pageNumber, genre, accent) {
  const [ink] = palettes[(chapterNumber + pageNumber) % palettes.length]
  const [sceneA, sceneB] = {
    Fantasy: ['Một vệt sáng mở lối giữa trời đêm', 'Những hòn đảo lơ lửng trong mây'],
    Mystery: ['Dấu chân dừng lại trước cánh cửa', 'Một manh mối nằm dưới ánh đèn'],
    Romance: ['Hai chiếc bóng gặp nhau dưới mưa', 'Lời nhắn được gấp trong trang sách'],
    Action: ['Cơn gió cuốn bụi qua quảng trường', 'Đội bạn cùng tiến về phía trước'],
    'Sci-Fi': ['Tín hiệu xanh bật lên trên màn hình', 'Con tàu nhỏ băng qua tầng mây'],
    Horror: ['Hành lang dài chìm trong im lặng', 'Bóng đèn chớp sáng phía cuối phòng'],
  }[genre] || ['Một ngày mới bắt đầu trong thành phố', 'Những người bạn cùng nhìn về phía xa']
  const scene = pageNumber % 2 ? sceneA : sceneB
  const safeTitle = storyTitle.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const shapes = pageNumber % 3 === 0
    ? '<path d="M330 100 Q425 170 345 272 L395 322 Q490 193 390 88Z" fill="#fff" opacity=".28"/><circle cx="362" cy="185" r="58" fill="none" stroke="#fff" stroke-width="4" opacity=".55"/>'
    : '<path d="M260 370 Q275 280 350 280 Q425 280 440 370Z" fill="#171521" opacity=".58"/><circle cx="350" cy="245" r="45" fill="#f3c9b0" opacity=".86"/><path d="M300 245 Q305 165 358 183 Q397 191 398 257 Q355 213 300 245Z" fill="#27243c"/>'
  return svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 1040"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${ink}"/><stop offset="1" stop-color="${accent}"/></linearGradient><radialGradient id="glow"><stop stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="760" height="1040" fill="#ece8e1"/><rect x="30" y="30" width="700" height="980" rx="8" fill="url(#bg)"/><circle cx="560" cy="240" r="245" fill="url(#glow)"/><path d="M30 690 Q180 550 340 695 T730 640 V1010 H30Z" fill="#10131d" opacity=".45"/><path d="M65 790 Q220 630 370 790 T695 735" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="5"/>${shapes}<rect x="64" y="72" width="240" height="32" rx="16" fill="#11131b" opacity=".55"/><text x="80" y="94" fill="#fff" font-family="Arial" font-size="14" letter-spacing="2">${genre.toUpperCase()} • CHAPTER ${chapterNumber}</text><text x="65" y="865" fill="#fff" font-family="Arial" font-size="28" font-weight="700">${scene}</text><text x="65" y="917" fill="#fff" opacity=".8" font-family="Arial" font-size="18">${safeTitle}</text><rect x="65" y="945" width="178" height="29" rx="14" fill="#11131b" opacity=".62"/><text x="78" y="965" fill="#fff" font-family="Arial" font-size="12" letter-spacing="1">MINH HỌA PLACEHOLDER</text><text x="680" y="975" fill="#fff" font-family="Arial" font-size="15">${String(pageNumber).padStart(3, '0')}</text></svg>`)
}

export const seedStories = storySeeds.map((seed, index) => {
  const [id, title, author, genres, status, description, genre, accent] = seed
  const chapters = Array.from({ length: 5 }, (_, chapterIndex) => {
    const number = chapterIndex + 1
    const chapterId = `chapter-${String(number).padStart(2, '0')}`
    return {
      id: chapterId,
      number,
      title: ['Khởi đầu', 'Dấu vết đầu tiên', 'Ngã rẽ bất ngờ', 'Bí mật hé lộ', 'Một lời hứa mới'][chapterIndex],
      publishedAt: `2026-10-${String(25 - chapterIndex).padStart(2, '0')}`,
      images: Array.from({ length: 8 }, (_, pageIndex) => ({
        src: placeholderPage(id, title, number, pageIndex + 1, genre, accent),
        alt: `${title}, chapter ${number}, trang ${pageIndex + 1} — hình minh họa placeholder`,
        placeholder: true,
      })),
    }
  })
  return {
    id, title, author, genres: genres.split(', '), genre, status, description, accent,
    cover: coverImage(id, title, genre, accent, index),
    chapters,
    featured: index === 0,
    popularity: 100 - index * 3,
    updatedAt: `2026-11-${String(6 - (index % 6)).padStart(2, '0')}`,
  }
})

export function getStories() {
  try {
    const saved = JSON.parse(localStorage.getItem('mangaverse:stories') || 'null')
    return Array.isArray(saved) && saved.length ? saved : seedStories
  } catch {
    return seedStories
  }
}
