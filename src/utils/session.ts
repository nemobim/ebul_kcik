/**
 * localStorage 기반 세션 helper
 *
 * nickname/isPlay 키와 접근 로직을 한곳에 모아 흩어진 문자열 사용을 제거한다.
 * 사용자 식별은 Firebase 익명 로그인 uid(firebaseClient.ensureSignedIn)가 담당한다.
 *
 * localStorage 차단·용량 초과 환경(iOS Safari private mode, 사이트 데이터 차단 등)에서도
 * 앱이 오류 화면으로 빠지지 않도록 모든 접근을 try/catch로 감싸고 메모리 폴백을 둔다.
 * 폴백은 같은 세션(탭 수명) 동안만 유효하며 새로고침 시 사라진다.
 */
const KEYS = {
  nickname: 'nickname',
  lastPlayId: 'isPlay', // 가장 최근 플레이 docId (내 순위 조회용)
} as const

const memoryStore = new Map<string, string>()

function safeGet(key: string): string | null {
  try {
    const v = globalThis.localStorage?.getItem(key)
    if (v != null) return v
  } catch {
    // storage 차단·예외 → 메모리 폴백으로 fall through
  }
  return memoryStore.has(key) ? memoryStore.get(key)! : null
}

function safeSet(key: string, value: string): void {
  memoryStore.set(key, value)
  try {
    globalThis.localStorage?.setItem(key, value)
  } catch {
    // 저장 실패는 무시. 메모리 폴백만 유지되며, 이 사실은 콘솔 경고로 한 번만 알림
    warnStorageUnavailableOnce()
  }
}

let warned = false
function warnStorageUnavailableOnce(): void {
  if (warned) return
  warned = true
  // 사용자 대상 UI 안내(토스트 등)는 후속 이슈로 분리
  console.warn('[session] localStorage에 저장할 수 없어 이번 세션에서만 임시로 유지됩니다.')
}

export const session = {
  getNickname: (): string | null => safeGet(KEYS.nickname),
  setNickname: (name: string): void => safeSet(KEYS.nickname, name),

  getLastPlayId: (): string | null => safeGet(KEYS.lastPlayId),
  setLastPlayId: (docId: string): void => safeSet(KEYS.lastPlayId, docId),
}
