import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' 로 두면 저장소 이름이 달라도 GitHub Pages 에서 파일을 올바르게 불러옵니다.
export default defineConfig({
  plugins: [react()],
  base: './',
})
