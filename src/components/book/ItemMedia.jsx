import KoiFish from '../KoiFish'
import TextScrub from '../TextScrub'
import Video from '../Video'
import IframePreview from '../IframePreview'

function ItemMedia({ item, live, sound }) {
  if (item.modalVideo) {
    return live
      ? <Video media={item.modalVideo} preload="auto" muted={!sound} className="book-media-video" />
      : item.modalVideo.poster
        ? <img src={item.modalVideo.poster} alt="" className="book-media-video" draggable="false" />
        : null
  }
  if (!live) return <span className="book-media-standin">{item.title}</span>
  switch (item.type) {
    case 'koi':
      return <div className="book-media-koi"><KoiFish /></div>
    case 'text-scrub':
      return <div className="book-media-scrub"><TextScrub /></div>
    case 'iframe':
      return <div className="book-media-frame"><IframePreview src={item.href} title={item.title} /></div>
    default:
      return null
  }
}

export default ItemMedia
