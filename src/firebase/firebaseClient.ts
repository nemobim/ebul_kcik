import { initializeApp } from 'firebase/app'
import { browserLocalPersistence, inMemoryPersistence, indexedDBLocalPersistence, initializeAuth, signInAnonymously } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: import.meta.env.VITE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_APP_ID,
  measurementId: import.meta.env.VITE_MEASUREMENT_ID,
}

const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

// 익명 로그인만 쓰므로 popup/redirect 리졸버를 넣지 않는다(인증 iframe 불필요, 번들 축소).
// 저장소가 막힌 환경(iOS 사파리 개인정보 보호 모드 등)에서는 메모리 저장으로 내려간다.
const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence],
})

let signInPromise: Promise<string> | null = null

/**
 * 익명 로그인 상태를 보장하고 uid를 반환한다.
 * Firestore Rules는 request.auth.uid로 작성자·공감자를 검증하므로 쓰기 전에 반드시 호출한다.
 * 동시에 여러 번 호출돼도 로그인 요청은 한 번만 보낸다.
 */
const ensureSignedIn = (): Promise<string> => {
  signInPromise ??= auth
    .authStateReady()
    .then(async () => auth.currentUser?.uid ?? (await signInAnonymously(auth)).user.uid)
    .catch(error => {
      signInPromise = null // 실패 시 다음 호출에서 재시도
      throw error
    })
  return signInPromise
}

export { app, db, ensureSignedIn }
