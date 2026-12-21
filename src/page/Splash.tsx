import Lottie, { LottieRefCurrentProps } from 'lottie-react'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import splash from '../assets/lottie/splash.json'
import { preloadImages } from '../utils/preloadImages'
import { TUTORIAL_IMAGE_SRCS } from '../utils/tutorialImages'

/** 배경 이미지(public/splash/bg.jpg)가 늦어도 스플래시가 멈추지 않도록 강제 재생하는 시점 */
const PLAY_FALLBACK_MS = 2500

const Splash = () => {
  const navigate = useNavigate()
  const lottieRef = useRef<LottieRefCurrentProps>(null)

  useEffect(() => {
    // 스플래시 재생 동안 다음 화면(튜토리얼) 이미지를 미리 받아 둔다
    preloadImages(TUTORIAL_IMAGE_SRCS)

    const fallback = setTimeout(() => lottieRef.current?.play(), PLAY_FALLBACK_MS)
    return () => clearTimeout(fallback)
  }, [])

  return (
    <div className="flex h-full items-center justify-center">
      <Lottie
        lottieRef={lottieRef}
        animationData={splash}
        loop={false}
        autoplay={false}
        // 배경 이미지가 준비된 뒤 재생해 빈 배경으로 시작하지 않게 한다
        onLoadedImages={() => lottieRef.current?.play()}
        onComplete={() => navigate('/tutorials')}
      />
    </div>
  )
}

export default Splash
