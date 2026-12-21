import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * session 유틸의 방어 동작을 검증한다.
 *
 * 각 테스트는 vi.resetModules로 세션 모듈을 다시 import 해서
 * 모듈 스코프의 메모리 폴백 Map이 이전 테스트 상태에 영향받지 않도록 격리한다.
 */

type Store = Record<string, string>

function makeLocalStorage(store: Store): Storage {
  return {
    get length() {
      return Object.keys(store).length
    },
    clear: () => {
      for (const k of Object.keys(store)) delete store[k]
    },
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => {
      store[k] = v
    },
    removeItem: (k: string) => {
      delete store[k]
    },
    key: (i: number) => Object.keys(store)[i] ?? null,
  }
}

function makeThrowingLocalStorage(): Storage {
  return {
    length: 0,
    clear: () => {
      throw new Error('blocked')
    },
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('blocked')
    },
    removeItem: () => {
      throw new Error('blocked')
    },
    key: () => null,
  }
}

async function loadSession() {
  vi.resetModules()
  const mod = await import('./session')
  return mod.session
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('session — 정상 localStorage 환경', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', makeLocalStorage({}))
  })

  it('setNickname/getNickname 왕복 저장·조회가 동작한다', async () => {
    const session = await loadSession()
    expect(session.getNickname()).toBeNull()
    session.setNickname('테스터')
    expect(session.getNickname()).toBe('테스터')
  })

  it('setLastPlayId/getLastPlayId 왕복 저장·조회가 동작한다', async () => {
    const session = await loadSession()
    expect(session.getLastPlayId()).toBeNull()
    session.setLastPlayId('uid_1')
    expect(session.getLastPlayId()).toBe('uid_1')
  })
})

describe('session — localStorage 접근이 예외를 던지는 환경', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', makeThrowingLocalStorage())
  })

  it('getNickname/getLastPlayId는 예외 대신 null을 돌려준다', async () => {
    const session = await loadSession()
    expect(session.getNickname()).toBeNull()
    expect(session.getLastPlayId()).toBeNull()
  })

  it('setNickname/setLastPlayId는 예외를 던지지 않고, 세션 안에서는 메모리 폴백으로 다시 읽힌다', async () => {
    const session = await loadSession()
    expect(() => session.setNickname('메모리')).not.toThrow()
    expect(() => session.setLastPlayId('doc-1')).not.toThrow()
    expect(session.getNickname()).toBe('메모리')
    expect(session.getLastPlayId()).toBe('doc-1')
  })
})
