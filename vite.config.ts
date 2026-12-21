import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      // lottie-react가 쓰는 전체 빌드는 expression용 eval을 포함해 CSP(script-src 'self')와 충돌하고 번들도 크다.
      // 스플래시는 SVG 렌더러만 쓰고 expression이 없으므로 eval이 없는 light 빌드로 대체한다.
      { find: /^lottie-web$/, replacement: 'lottie-web/build/player/lottie_light.js' },
    ],
  },
  build: {
    // 4KB 미만 이미지만 base64로 번들에 인라인되면 한 화면의 이미지가 두 번에 나눠 그려진다.
    // 모든 이미지를 같은 경로(별도 파일)로 로드해 표시 시점을 맞춘다. (docs/ISSUE-IMAGE-LOADING.md)
    assetsInlineLimit: 0,
  },
})
