// iTunes 는 짧은 시간에 요청이 많으면 403 으로 막습니다. 그래서 세 가지를 합니다.
//  1) 요청을 한 줄로 세워서, 요청 사이에 최소 1.5초 간격을 둡니다.
//  2) 성공한 결과는 LocalStorage 에 1시간 동안 저장해서 다시 요청하지 않습니다.
//  3) 403/429 를 받으면 10초, 20초 뒤에 다시 시도합니다.

const STORAGE_PREFIX = 'itunes-cache:'
const CACHE_TTL = 60 * 60 * 1000 // 1시간(밀리초)
const REQUEST_GAP = 1500 // 요청 사이 최소 간격(밀리초)
const RETRY_DELAYS = [10000, 20000] // 재시도 대기 시간

// 같은 주소의 요청이 진행 중이면 그 결과를 함께 씁니다.
const pending = new Map()

// 잠깐 기다리는 함수입니다.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 요청을 한 줄로 세우는 대기열입니다.
let queue = Promise.resolve()
let lastRequestAt = 0

function enqueue(task) {
  const run = queue.then(async () => {
    const gap = Date.now() - lastRequestAt
    if (gap < REQUEST_GAP) await wait(REQUEST_GAP - gap)
    lastRequestAt = Date.now()
    return task()
  })
  queue = run.catch(() => {}) // 앞 요청이 실패해도 대기열은 계속 이어집니다.
  return run
}

// 저장된 결과를 꺼냅니다. 1시간이 지났거나 없으면 null 을 돌려줍니다.
function readStored(url) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_PREFIX + url))
    if (saved && Date.now() - saved.savedAt < CACHE_TTL) return saved.data
  } catch {
    // 저장 내용이 깨졌으면 무시하고 새로 요청합니다.
  }
  return null
}

function writeStored(url, data) {
  try {
    localStorage.setItem(STORAGE_PREFIX + url, JSON.stringify({ savedAt: Date.now(), data }))
  } catch {
    // 저장 공간이 가득 찼어도 검색 자체는 계속됩니다.
  }
}

// iTunes Search API 로 노래를 검색하고 결과 목록(원본)을 돌려줍니다.
function fetchItunes(term, limit, country) {
  const url =
    'https://itunes.apple.com/search' +
    `?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}` +
    (country ? `&country=${country}` : '')

  if (pending.has(url)) return pending.get(url)

  const stored = readStored(url)
  if (stored) return Promise.resolve(stored)

  const request = enqueue(() => requestWithRetry(url))
    .then((data) => {
      writeStored(url, data)
      return data
    })
    .catch((err) => {
      pending.delete(url) // 실패한 요청은 기억하지 않아서 다음에 다시 시도할 수 있어요.
      throw err
    })
  pending.set(url, request)
  return request
}

// 요청을 보내고, 403/429 이면 정해진 시간 뒤에 다시 시도합니다.
async function requestWithRetry(url) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url)
    if ((res.status === 403 || res.status === 429) && attempt < RETRY_DELAYS.length) {
      await wait(RETRY_DELAYS[attempt])
      continue
    }
    if (!res.ok) {
      // 상태 코드를 메시지에 담아 두면 화면과 콘솔에서 원인을 알 수 있어요.
      throw new Error(`iTunes 응답 오류 (${res.status})`)
    }
    const data = await res.json()
    return data.results ?? []
  }
}

// iTunes 결과를 앱에서 쓰기 편한 모양으로 바꿉니다.
function toSong(item) {
  return {
    id: item.trackId,
    title: item.trackName,
    artist: item.artistName,
    album: item.collectionName,
    // 기본 100x100 이미지를 300x300 으로 바꿔서 더 선명하게 보여줍니다.
    // 이미지 주소가 없는 곡도 있으니 안전하게 처리합니다.
    image: (item.artworkUrl100 ?? '').replace('100x100bb', '300x300bb'),
    preview: item.previewUrl,
    isKpop: item.primaryGenreName === 'K-Pop',
    // 제목이나 가수 이름에 한글(가-힣)이 들어 있으면 한국 노래로 봅니다.
    isKorean: /[가-힣]/.test(`${item.trackName} ${item.artistName}`),
  }
}

// 한국 노래 우선순위 점수: K-Pop 장르 2점, 한글 이름 1점, 그 밖에는 0점
function koreanScore(song) {
  return (song.isKpop ? 2 : 0) + (song.isKorean ? 1 : 0)
}

// 노래를 검색합니다. (API 키가 필요 없어요)
// koreanFirst 가 true 이면 한국 노래를 우선순위로 올립니다.
//  - "<검색어> kpop" 을 한국 스토어(country=KR)에서 한 번 더 검색해 합칩니다.
//  - K-Pop 장르 > 한글 이름 > 그 밖의 곡 순서로 정렬합니다.
// onlyKorean 이 true 이면 한국 노래(K-Pop 장르 또는 한글 이름)만 남깁니다.
export async function searchSongs(
  term,
  { limit = 24, koreanFirst = false, onlyKorean = false } = {}
) {
  let items
  if (koreanFirst || onlyKorean) {
    // allSettled: 한쪽 검색이 실패해도 다른 쪽 결과는 그대로 보여줍니다.
    // 한국 검색어는 'kpop' 만 씁니다. "신나는 키워드 + kpop" 으로 합치면 두 단어가 모두 맞는 곡만 나와서 거의 안 나옵니다.
    const [baseRes, koreanRes] = await Promise.allSettled([
      fetchItunes(term, limit),
      fetchItunes('kpop', limit, 'KR'),
    ])
    if (baseRes.status === 'rejected' && koreanRes.status === 'rejected') {
      throw baseRes.reason
    }
    const base = baseRes.status === 'fulfilled' ? baseRes.value : []
    const korean = koreanRes.status === 'fulfilled' ? koreanRes.value : []

    // 먼저 나온 곡을 남기도록 trackId 기준으로 중복을 제거합니다.
    const seen = new Set()
    items = [...korean, ...base].filter((item) => {
      if (seen.has(item.trackId)) return false
      seen.add(item.trackId)
      return true
    })
  } else {
    items = await fetchItunes(term, limit)
  }

  // 미리 듣기 주소(previewUrl)가 있는 곡만 고릅니다.
  let songs = items.filter((item) => item.previewUrl).map(toSong)

  // 한국 노래만 보기: 점수가 0 인 곡(한국 노래가 아닌 곡)은 뺍니다.
  if (onlyKorean) {
    songs = songs.filter((song) => koreanScore(song) > 0)
  }

  // 점수가 높은 곡부터 정렬합니다. (sort 는 같은 점수끼리 원래 순서를 유지합니다)
  if (koreanFirst || onlyKorean) {
    songs.sort((a, b) => koreanScore(b) - koreanScore(a))
  }
  return songs
}
