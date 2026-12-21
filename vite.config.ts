import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // 4KB 미만 이미지만 base64로 번들에 인라인되면 한 화면의 이미지가 두 번에 나눠 그려진다.
    // 모든 이미지를 같은 경로(별도 파일)로 로드해 표시 시점을 맞춘다. (docs/ISSUE-IMAGE-LOADING.md)
    assetsInlineLimit: 0,
  },
})
