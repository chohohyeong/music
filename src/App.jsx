import { useEffect, useRef, useState } from 'react'
import { MOODS } from './moods.js'
import { searchSongs } from './api.js'
import { useFavorites } from './useFavorites.js'
import SongCard from './components/SongCard.jsx'
import Icon from './icons.jsx'
import './App.css'

// 메뉴: 홈 · 검색 · 내 음악 (설정은 햄버거 메뉴 안에 있습니다)
const TABS = [
  { id: 'home', label: '홈', icon: 'home' },
  { id: 'search', label: '검색', icon: 'search' },
  { id: 'mine', label: '내 음악', icon: 'music' },
]

// 테마 선택지
const THEMES = [
  { id: 'light', label: '밝게', icon: 'sun' },
  { id: 'dark', label: '다크', icon: 'moon' },
  { id: 'auto', label: '자동', icon: 'auto' },
]

export default function App() {
  const [tab, setTab] = useState('home')
  const [moodId, setMoodId] = useState('happy')
  const [songs, setSongs] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [koreanFirst, setKoreanFirst] = useState(false) // 한국 노래 우선 on/off
  const [theme, setTheme] = useState('auto') // 'light' | 'dark' | 'auto'
  const [volume, setVolume] = useState(0.8) // 미리 듣기 볼륨
  const [query, setQuery] = useState('') // 검색 탭 입력값
  const [results, setResults] = useState([]) // 검색 결과
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [musicMood, setMusicMood] = useState('all') // 내 음악: 'all' 또는 기분 id
  const [menuOpen, setMenuOpen] = useState(false) // 햄버거 메뉴(서랍) 열림 여부

  const { favorites, toggle, isFavorite, clearAll } = useFavorites()
  const mood = MOODS.find((m) => m.id === moodId)

  // 테마를 <html> 에 붙여서 바깥 여백(body)까지 다크 색이 적용되게 합니다.
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // 즐겨찾기를 추가할 때 지금 기분(mood)을 함께 저장해서 기분별로 볼 수 있게 합니다.
  function toggleFav(song) {
    toggle({ ...song, mood: mood.id })
  }

  // 기분이나 한국 노래 우선 설정이 바뀔 때마다 iTunes 에서 노래를 새로 검색합니다.
  useEffect(() => {
    let ignore = false // 빠르게 여러 번 바꿨을 때 이전 결과를 무시하기 위한 표시
    setLoading(true)
    setError('')

    // '한국 노래' 추천 목록을 고르면 항상 한국 노래만 검색합니다.
    // 기분 자체가 preferKorean 이면(예: 신나는) 한국 노래를 우선순위로 올립니다.
    searchSongs(mood.term, {
      koreanFirst: koreanFirst || !!mood.preferKorean,
      onlyKorean: !!mood.korean,
    })
      .then((list) => {
        if (!ignore) setSongs(list)
      })
      .catch((err) => {
        // 원인을 개발자 도구 콘솔(F12)에도 남기고, 화면에도 짧게 보여줍니다.
        console.error('음악 검색 실패:', err)
        if (!ignore) setError(`음악을 불러오지 못했어요. (${err.message})`)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [mood.term, mood.korean, mood.preferKorean, koreanFirst])

  function selectMood(id) {
    setMoodId(id)
    setTab('home')
  }

  // 내 음악: 선택한 기분으로 저장한 곡만 보여줍니다. 'all' 이면 전체입니다.
  const myList =
    musicMood === 'all' ? favorites : favorites.filter((s) => s.mood === musicMood)

  // 검색 탭: 입력한 곡명·가수로 검색하고, 한국 노래를 우선 보여줍니다.
  async function handleSearch(e) {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    setSearching(true)
    setSearchError('')
    try {
      setResults(await searchSongs(q, { koreanFirst: true }))
    } catch (err) {
      console.error('검색 실패:', err)
      setSearchError(`검색하지 못했어요. (${err.message})`)
    } finally {
      setSearching(false)
    }
  }

  // 주색(--main)과 배경 시작색(--bg)을 CSS 변수로 넘깁니다. 바뀔 때 CSS transition 이 적용됩니다.
  return (
    <div className="app" style={{ '--main': mood.color, '--bg': mood.color }}>
      <div className="top-band" />

      <header className="topbar">
        <h1 className="logo">
          <Icon name="music" size={22} /> 기분 뮤직
        </h1>
        <nav className="tabs-desktop">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={tab === t.id ? 'tab-btn active' : 'tab-btn'}
              onClick={() => setTab(t.id)}
            >
              <Icon name={t.icon} size={18} />
              {t.label}
            </button>
          ))}
        </nav>
        <button className="icon-only" onClick={() => setMenuOpen(true)} aria-label="메뉴 열기">
          <Icon name="menu" size={24} />
        </button>
      </header>

      <main>
        {tab === 'home' && (
          <>
            <section className="moods">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  className={m.id === moodId ? 'mood active' : 'mood'}
                  onClick={() => selectMood(m.id)}
                >
                  <Icon name={m.icon} size={20} />
                  <span>{m.label}</span>
                </button>
              ))}
            </section>

            <div className="home-bar">
              <h2>{mood.label} 기분의 추천곡</h2>
              <div className="home-actions">
                <button className="refresh-btn" onClick={() => setKoreanFirst((v) => !v)} aria-pressed={koreanFirst}>
                  한국 노래 우선 {koreanFirst ? 'ON' : 'OFF'}
                </button>
                {/* 다른 곡 추천: 받아 둔 목록을 섞습니다. 다시 요청하지 않아서 403 을 줄입니다. */}
                <button className="refresh-btn" onClick={() => setSongs((prev) => shuffle(prev))}>
                  <Icon name="refresh" size={16} />
                  다른 곡 추천
                </button>
              </div>
            </div>

            <ListView
              loading={loading}
              error={error}
              list={songs}
              emptyText="검색 결과가 없어요."
              isFavorite={isFavorite}
              toggle={toggleFav}
              volume={volume}
            />
          </>
        )}

        {tab === 'search' && (
          <>
            <h2>곡 검색</h2>
            <form className="search-form" onSubmit={handleSearch}>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="곡명 또는 가수 이름"
              />
              <button type="submit">검색</button>
            </form>
            <ListView
              loading={searching}
              error={searchError}
              list={results}
              emptyText="검색어를 입력하고 검색을 눌러 보세요."
              isFavorite={isFavorite}
              toggle={toggleFav}
              volume={volume}
            />
          </>
        )}

        {tab === 'mine' && (
          <>
            <h2>내 음악</h2>
            <div className="moods">
              <button
                className={musicMood === 'all' ? 'mood active' : 'mood'}
                onClick={() => setMusicMood('all')}
              >
                전체 ({favorites.length})
              </button>
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  className={musicMood === m.id ? 'mood active' : 'mood'}
                  onClick={() => setMusicMood(m.id)}
                >
                  <Icon name={m.icon} size={18} />
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
            <p className="status">{myList.length}곡</p>
            <ListView
              loading={false}
              error=""
              list={myList}
              emptyText="이 기분으로 저장한 곡이 없어요."
              isFavorite={isFavorite}
              toggle={toggleFav}
              volume={volume}
            />
          </>
        )}

      </main>

      {/* 햄버거 메뉴(서랍): 설정이 여기에 들어 있습니다. */}
      {menuOpen && <div className="drawer-backdrop" onClick={() => setMenuOpen(false)} />}
      <aside className={menuOpen ? 'drawer open' : 'drawer'} aria-hidden={!menuOpen}>
        <div className="drawer-head">
          <strong>메뉴</strong>
          <button className="icon-only" onClick={() => setMenuOpen(false)} aria-label="메뉴 닫기">
            <Icon name="close" size={22} />
          </button>
        </div>

        <section className="drawer-section">
          <h3>테마</h3>
          <div className="theme-group">
            {THEMES.map((t) => (
              <button
                key={t.id}
                className={theme === t.id ? 'theme-btn active' : 'theme-btn'}
                onClick={() => setTheme(t.id)}
              >
                <Icon name={t.icon} size={18} />
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section className="drawer-section">
          <h3>미리 듣기 볼륨 {Math.round(volume * 100)}%</h3>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </section>

        <section className="drawer-section">
          <button
            className="danger-btn"
            onClick={() => {
              if (window.confirm('즐겨찾기를 모두 지울까요?')) clearAll()
            }}
          >
            <Icon name="trash" size={16} />
            즐겨찾기 전체 삭제
          </button>
        </section>
      </aside>

      {/* 모바일에서만 보이는 하단 메뉴 */}
      <nav className="tabs-bottom">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'tab-btn active' : 'tab-btn'}
            onClick={() => setTab(t.id)}
          >
            <Icon name={t.icon} size={22} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

// 목록을 무작위로 섞은 새 배열을 돌려줍니다. (원래 배열은 바꾸지 않아요)
function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// 플레이 리스트: 목록의 곡을 순서대로 미리 듣고, 앞·뒤로 넘길 수 있습니다.
// 한 번에 한 곡만 재생하도록 <audio> 를 하나만 씁니다.
function Playlist({ list, index, onChangeIndex, onClose, volume }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const song = list[index]

  // 곡이 바뀌면 새 곡을 로드하고 바로 재생합니다.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !song) return
    audio.volume = volume
    audio.play().catch(() => setPlaying(false))
  }, [song, volume])

  if (!song) return null

  return (
    <section className="playlist">
      <div className="playlist-info">
        <img src={song.image} alt={`${song.album} 앨범 커버`} />
        <div>
          <strong>{song.title}</strong>
          <p>{song.artist}</p>
          <p className="status">
            {index + 1} / {list.length}
          </p>
        </div>
      </div>

      <div className="playlist-controls">
        <button onClick={() => onChangeIndex(Math.max(0, index - 1))} disabled={index === 0}>
          이전
        </button>
        <button
          className="play-btn"
          onClick={() => (playing ? audioRef.current.pause() : audioRef.current.play())}
        >
          <Icon name={playing ? 'pause' : 'play'} size={16} />
          {playing ? '일시정지' : '재생'}
        </button>
        <button
          onClick={() => onChangeIndex(Math.min(list.length - 1, index + 1))}
          disabled={index >= list.length - 1}
        >
          다음
        </button>
        <button className="playlist-close" onClick={onClose} aria-label="플레이 리스트 닫기">
          <Icon name="close" size={20} />
        </button>
      </div>

      <audio
        ref={audioRef}
        src={song.preview}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          // 마지막 곡이면 처음으로 돌아가지 않고 멈춥니다.
          if (index < list.length - 1) onChangeIndex(index + 1)
        }}
      />
    </section>
  )
}

// 곡 목록(로딩, 오류, 빈 목록, 카드 그리드)을 보여주는 작은 컴포넌트입니다.
// playable 을 주면 '미리 듣기' 를 눌렀을 때 플레이 리스트가 열립니다.
function ListView({ loading, error, list, emptyText, isFavorite, toggle, volume }) {
  const [playIndex, setPlayIndex] = useState(null) // 플레이 리스트에서 재생 중인 곡 번호

  // 목록의 곡 id 들이 바뀌면(기분 변경, 다른 곡 추천 등) 플레이 리스트를 닫습니다.
  // 부모가 다시 그려져도 같은 목록이면 재생이 끊기지 않도록 id 문자열로 비교합니다.
  const listKey = list.map((s) => s.id).join(',')
  useEffect(() => {
    setPlayIndex(null)
  }, [listKey])

  return (
    <>
      {loading && <p className="status">불러오는 중...</p>}
      {error && <p className="status error">{error}</p>}
      {!loading && !error && list.length === 0 && <p className="status">{emptyText}</p>}
      {playIndex !== null && list[playIndex] && (
        <Playlist
          list={list}
          index={playIndex}
          onChangeIndex={setPlayIndex}
          onClose={() => setPlayIndex(null)}
          volume={volume}
        />
      )}
      <div className="grid">
        {list.map((song) => (
          <SongCard
            key={song.id}
            song={song}
            isFavorite={isFavorite(song.id)}
            onToggleFavorite={toggle}
            // 미리 듣기를 누르면 이 곡 위치부터 플레이 리스트가 열립니다.
            onPreview={() => setPlayIndex(list.indexOf(song))}
            volume={volume}
          />
        ))}
      </div>
    </>
  )
}
