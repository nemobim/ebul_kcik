/**
 * Firestore Security Rules 단위 테스트
 *
 * 실행: firebase emulators:exec --only firestore --project demo-ebul "node test/firestore.rules.test.mjs"
 * (firebase.json의 firestore.rules를 에뮬레이터에 로드한 뒤 본 스크립트가 검증)
 *
 * 운영 DB를 사용하지 않고 contents/userReactions 규칙의 핵심 보안 속성을 확인한다.
 */
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, increment, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { readFileSync } from 'node:fs'

const testEnv = await initializeTestEnvironment({
  projectId: 'demo-ebul',
  firestore: { rules: readFileSync('firestore.rules', 'utf8') },
})

// 익명 로그인 사용자 두 명(작성자 alice, 다른 사용자 bob)과 미인증 사용자
const alice = testEnv.authenticatedContext('alice').firestore()
const bob = testEnv.authenticatedContext('bob').firestore()
const guest = testEnv.unauthenticatedContext().firestore()

/** alice가 작성하는 유효한 contents 문서 (createdAt은 withTs에서 serverTimestamp로 채움) */
const validContent = (id = 'alice_1', overrides = {}) => ({
  id,
  user: '니니',
  userId: 'alice',
  score: 100,
  worryLabel: 'talk',
  content: '오늘의 흑역사',
  reactions: { shock: 0, laugh: 0, sad: 0 },
  reactionTotal: 0,
  ...overrides,
})

// createdAt == request.time 규칙 검증을 위해 serverTimestamp 사용
const withTs = obj => ({ ...obj, createdAt: serverTimestamp() })

/** alice 컨텍스트로 contents 문서 생성 시도 */
const create = (id, overrides, db = alice) => setDoc(doc(db, 'contents', id), withTs(validContent(id, overrides)))

/** 앱(useReactToContent)과 같은 방식: 공감 수 증가 + 내 공감 기록을 한 번에 쓴다 */
const react = (db, uid, contentId, reaction) => {
  const batch = writeBatch(db)
  batch.update(doc(db, 'contents', contentId), { [`reactions.${reaction}`]: increment(1), reactionTotal: increment(1) })
  batch.set(doc(db, 'userReactions', `${uid}_${contentId}`), { [reaction]: true }, { merge: true })
  return batch.commit()
}

let passed = 0
let failed = 0
const run = async (name, promise) => {
  try {
    await promise
    passed++
    console.log(`  ✓ ${name}`)
  } catch (e) {
    failed++
    console.log(`  ✗ ${name}\n      ${e.message}`)
  }
}

console.log('\n[contents] create')
await run('유효한 점수 저장 허용', assertSucceeds(create('alice_1')))
await run('미인증 사용자 저장 거부', assertFails(create('alice_2', {}, guest)))
await run('다른 uid로 사칭한 userId 거부', assertFails(create('alice_3', { userId: 'bob' })))
await run('타인 uid 접두의 문서 ID 거부', assertFails(create('bob_4', { userId: 'alice' })))
await run('{uid}_{timestamp} 형식이 아닌 문서 ID 거부', assertFails(create('alice_abc')))
await run('음수 score 거부', assertFails(create('alice_5', { score: -5 })))
await run('허용되지 않은 worryLabel 거부', assertFails(create('alice_6', { worryLabel: 'hacking' })))
await run('content 500자 초과 거부', assertFails(create('alice_7', { content: 'a'.repeat(501) })))
await run('user 5자 초과 거부', assertFails(create('alice_8', { user: '여섯글자닉네임' })))
await run('한글 외 닉네임 거부', assertFails(create('alice_9', { user: 'abc' })))
await run('빈 닉네임 거부', assertFails(create('alice_10', { user: '' })))
await run('한글+영문 혼용 닉네임 거부(정규식 앵커 확인)', assertFails(create('alice_11', { user: '니니a' })))
await run('script 태그 닉네임 거부', assertFails(create('alice_12', { user: '<script>' })))
await run('상한(3000m) 경계값 허용', assertSucceeds(create('alice_13', { score: 3000 })))
await run('상한 초과 점수 거부', assertFails(create('alice_14', { score: 3001 })))
await run('비현실적 점수(999999) 거부', assertFails(create('alice_15', { score: 999999 })))
await run('소수점 score 거부', assertFails(create('alice_16', { score: 12.5 })))
await run('reactionTotal 0이 아니면 거부', assertFails(create('alice_17', { reactionTotal: 10 })))
await run('id != docId 거부', assertFails(setDoc(doc(alice, 'contents', 'alice_18'), withTs(validContent('alice_99')))))
await run('정의되지 않은 추가 필드 거부', assertFails(setDoc(doc(alice, 'contents', 'alice_19'), withTs({ ...validContent('alice_19'), hacked: true }))))

console.log('\n[contents] read')
await run('미인증 사용자도 조회 허용', assertSucceeds(getDoc(doc(guest, 'contents', 'alice_1'))))

// update/delete 테스트용 시드 (규칙 우회 컨텍스트로 생성)
await testEnv.withSecurityRulesDisabled(async ctx => {
  await setDoc(doc(ctx.firestore(), 'contents', 'alice_100'), withTs(validContent('alice_100')))
})

console.log('\n[contents] update — 공감')
await run('다른 사용자의 공감(기록과 함께) 허용', assertSucceeds(react(bob, 'bob', 'alice_100', 'shock')))
await run('같은 반응 중복 공감 거부', assertFails(react(bob, 'bob', 'alice_100', 'shock')))
await run('다른 반응은 추가 허용', assertSucceeds(react(bob, 'bob', 'alice_100', 'laugh')))
await run('본인 글 공감 거부', assertFails(react(alice, 'alice', 'alice_100', 'sad')))
await run('미인증 공감 거부', assertFails(react(guest, 'guest', 'alice_100', 'sad')))
await run(
  '공감 기록 없이 수만 증가 거부',
  assertFails(updateDoc(doc(bob, 'contents', 'alice_100'), { 'reactions.sad': increment(1), reactionTotal: increment(1) })),
)
await run('타인 uid의 공감 기록으로 증가 거부', assertFails(react(bob, 'carol', 'alice_100', 'sad')))
await run('reactionTotal 누락 시 거부', assertFails(updateDoc(doc(bob, 'contents', 'alice_100'), { 'reactions.sad': increment(1) })))
await run('score 변경 거부', assertFails(updateDoc(doc(bob, 'contents', 'alice_100'), { score: 99999 })))
await run('userId 변경 거부', assertFails(updateDoc(doc(bob, 'contents', 'alice_100'), { userId: 'bob' })))
await run('클라이언트 삭제 거부', assertFails(deleteDoc(doc(alice, 'contents', 'alice_100'))))

console.log('\n[userReactions]')
await run('본인 공감 기록 조회 허용', assertSucceeds(getDoc(doc(bob, 'userReactions', 'bob_alice_100'))))
await run('타인 공감 기록 조회 거부', assertFails(getDoc(doc(alice, 'userReactions', 'bob_alice_100'))))
await run('공감 기록 목록 조회 거부', assertFails(getDocs(collection(bob, 'userReactions'))))
await run('본인 기록 shock=true 작성 허용', assertSucceeds(setDoc(doc(alice, 'userReactions', 'alice_x'), { shock: true })))
await run('타인 uid 접두 기록 작성 거부', assertFails(setDoc(doc(alice, 'userReactions', 'bob_x'), { shock: true })))
await run('미인증 기록 작성 거부', assertFails(setDoc(doc(guest, 'userReactions', 'guest_x'), { shock: true })))
await run('shock=false 거부', assertFails(setDoc(doc(alice, 'userReactions', 'alice_y'), { shock: false })))
await run('허용되지 않은 키 거부', assertFails(setDoc(doc(alice, 'userReactions', 'alice_z'), { angry: true })))
await run('이미 누른 반응 제거 거부', assertFails(setDoc(doc(alice, 'userReactions', 'alice_x'), { laugh: true })))
await run('기록 삭제 거부', assertFails(deleteDoc(doc(alice, 'userReactions', 'alice_x'))))

await testEnv.cleanup()

console.log(`\n결과: ${passed} passed, ${failed} failed\n`)
process.exit(failed > 0 ? 1 : 0)
