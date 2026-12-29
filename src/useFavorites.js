import { useEffect, useState } from 'react'

const STORAGE_KEY = 'mood-music-favorites'

// 즐겨찾기 목록을 LocalStorage 에 저장하고 불러오는 훅(hook)입니다.
export function useFavorites() {
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []
    } catch {
      return []
    }
  })

  // favorites 가 바뀔 때마다 LocalStorage 에 저장합니다.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites))
  }, [favorites])

  // 있으면 빼고, 없으면 추가합니다.
  function toggle(song) {
    setFavorites((prev) =>
      prev.some((s) => s.id === song.id)
        ? prev.filter((s) => s.id !== song.id)
        : [...prev, song]
    )
  }

  function isFavorite(id) {
    return favorites.some((s) => s.id === id)
  }

  // 즐겨찾기를 모두 지웁니다. (설정 화면에서 사용)
  function clearAll() {
    setFavorites([])
  }

  return { favorites, toggle, isFavorite, clearAll }
}
