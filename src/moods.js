// 기분(감정) 목록입니다.
// term: iTunes 에서 검색할 키워드
// color: 이 기분의 주색(상단 띠, 강조색, 배경 시작색)
// icon: src/icons.jsx 에 있는 아이콘 이름
// preferKorean: true 이면 이 기분을 골랐을 때 한국 노래를 우선순위로 올립니다.
export const MOODS = [
  { id: 'happy', label: '행복', icon: 'happy', term: 'happy pop', color: '#FF9800' },
  { id: 'sad', label: '슬픔', icon: 'sad', term: 'sad ballad', color: '#5C6BC0' },
  { id: 'excited', label: '신남', icon: 'excited', term: 'upbeat dance pop', color: '#FF5722', preferKorean: true },
  { id: 'calm', label: '평온', icon: 'calm', term: 'calm acoustic chill', color: '#26A69A' },
  { id: 'romantic', label: '설렘', icon: 'romantic', term: 'romantic love song', color: '#EC407A' },
  { id: 'angry', label: '화남', icon: 'angry', term: 'rock energetic', color: '#E53935' },
]
