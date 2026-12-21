import { afterEach, describe, expect, it, vi } from 'vitest'
import { preloadImages } from './preloadImages'

/** src에 'fail'이 들어 있으면 decode가 실패하는 Image 대역 */
class FakeImage {
  static requested: string[] = []
  decoding = ''
  private _src = ''
  set src(value: string) {
    this._src = value
    FakeImage.requested.push(value)
  }
  get src() {
    return this._src
  }
  decode() {
    return this._src.includes('fail') ? Promise.reject(new Error('decode failed')) : Promise.resolve()
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  FakeImage.requested = []
})

describe('preloadImages', () => {
  it('전달한 모든 이미지를 요청하고 완료되면 resolve 한다', async () => {
    vi.stubGlobal('Image', FakeImage)
    await expect(preloadImages(['/a.png', '/b.png'])).resolves.toBeUndefined()
    expect(FakeImage.requested).toEqual(['/a.png', '/b.png'])
  })

  it('일부 이미지가 실패해도 reject 하지 않는다', async () => {
    vi.stubGlobal('Image', FakeImage)
    await expect(preloadImages(['/ok.png', '/fail.png'])).resolves.toBeUndefined()
  })

  it('Image가 없는 환경에서도 즉시 resolve 한다', async () => {
    vi.stubGlobal('Image', undefined)
    await expect(preloadImages(['/a.png'])).resolves.toBeUndefined()
  })
})
