import { useEffect, useRef, useState } from 'react'
import Icon from '../icons.jsx'

// 노래 한 곡을 카드 모양으로 보여주는 컴포넌트입니다.
// volume: 설정 화면에서 고른 미리 듣기 볼륨(0~1)
// onPreview 를 주면 카드 안에서 재생하지 않고, 그 함수를 불러서 플레이 리스트를 엽니다.
export default function SongCard({ song, isFavorite, onToggleFavorite, onPreview, volume = 0.8 }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)

  // 볼륨이 바뀌면 이 카드의 오디오에도 바로 반영합니다.
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [volume])

  function togglePlay() {
    const audio = audioRef.current
    if (playing) {
      audio.pause()
    } else {
      audio.play()
    }
  }

  // 한 곡을 재생하면 다른 카드의 미리 듣기는 멈춥니다.
  function handlePlay() {
    setPlaying(true)
    document.querySelectorAll('audio').forEach((el) => {
      if (el !== audioRef.current) el.pause()
    })
  }

  return (
    <article className="card">
      <img src={song.image} alt={`${song.album} 앨범 커버`} />

      <div className="info">
        <h3>{song.title}</h3>
        <p>{song.artist}</p>
        <p className="album">{song.album}</p>
      </div>

      <div className="actions">
        <button className="play-btn" onClick={onPreview ?? togglePlay}>
          <Icon name={playing ? 'pause' : 'play'} size={16} />
          {playing ? '일시정지' : '미리 듣기'}
        </button>
        <button
          className={isFavorite ? 'fav active' : 'fav'}
          onClick={() => onToggleFavorite(song)}
          aria-label="즐겨찾기"
        >
          <Icon name="heart" size={18} />
        </button>
      </div>

      <audio
        ref={audioRef}
        src={song.preview}
        preload="none"
        onPlay={handlePlay}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
    </article>
  )
}
