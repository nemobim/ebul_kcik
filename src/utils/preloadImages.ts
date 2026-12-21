/**
 * 이미지를 미리 내려받고 디코딩한다.
 *
 * 화면 전환 직후 이미지가 비어 보이거나 따로따로 떠오르는 것을 막기 위해 사용한다.
 * 개별 이미지가 실패해도 화면 진행을 막지 않도록 항상 resolve 한다.
 */
export const preloadImages = (srcs: readonly string[]): Promise<void> => {
  if (typeof Image === 'undefined') return Promise.resolve()

  return Promise.all(
    srcs.map(src => {
      const img = new Image()
      img.decoding = 'async'
      img.src = src
      return img.decode().catch(() => {})
    }),
  ).then(() => {})
}
