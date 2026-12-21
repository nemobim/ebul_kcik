import { useEffect, useRef, useState } from 'react'
import { twMerge } from 'tailwind-merge'
import blanket from '../../assets/game/result/blanket.png'
import { ensureSignedIn } from '../../firebase/firebaseClient'
import { useModal } from '../../hook/useModal'
import { TGameState } from '../../types/game'
import { preloadImages } from '../../utils/preloadImages'
import { getResultStage, resultStage } from '../../utils/rank'
import ResultModal from './Modal/ResultModal'

const GameResult = ({ gameState, initGame, nickname }: { gameState: TGameState; initGame: () => void; nickname: string }) => {
  const { showModal, Modal } = useModal()
  const [stage, setStage] = useState(0)
  const [isFirstFrameReady, setIsFirstFrameReady] = useState(false)
  const [viewportHeight, setViewportHeight] = useState(() => window.innerHeight) // 회전·리사이즈 대응
  const targetStage = getResultStage(gameState.score) // 점수에 따른 목표 stage

  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  // 기기 회전·리사이즈 시 stage-height 갱신 (이불 비행 높이 calibration)
  useEffect(() => {
    const handleResize = () => setViewportHeight(window.innerHeight)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // 첫 프레임(stage1 + blanket)이 준비된 뒤 비행 연출을 시작하고,
  // 나머지 stage는 전환 깜빡임 방지를 위해 이어서 미리 디코딩한다
  useEffect(() => {
    let cancelled = false
    preloadImages([resultStage[0], blanket]).then(() => {
      if (!cancelled) setIsFirstFrameReady(true)
    })
    preloadImages(resultStage.slice(1))
    return () => {
      cancelled = true
    }
  }, [])

  // 결과 연출이 도는 동안 익명 로그인을 미리 끝내 저장 버튼 반응을 빠르게 한다.
  // 여기서 실패해도 저장 시 다시 시도하고, 그때의 오류를 사용자에게 안내한다.
  useEffect(() => {
    ensureSignedIn().catch(() => {})
  }, [])

  // unmount 시 진행 중인 타이머 정리 (언마운트 후 setStage/showModal 방지)
  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  /** 애니메이션 종료 후 다음 단계로 이동 */
  const handleAnimationEnd = () => {
    if (stage < targetStage) {
      timers.current.push(
        setTimeout(() => {
          setStage(prev => prev + 1) // 다음 스테이지로 변경
        }, 200), // 0.2초 후 애니메이션 재시작
      )
    } else {
      showResultModal() // 모달 표시
    }
  }

  /** 결과 모달 표시 */
  const showResultModal = () => {
    timers.current.push(
      setTimeout(() => {
        showModal(<ResultModal gameState={gameState} initGame={initGame} nickname={nickname} />)
      }, 1000),
    )
  }

  return (
    <div
      className="relative h-full w-full"
      style={
        {
          '--stage-height': viewportHeight > 900 ? '900px' : `${viewportHeight}px`,
        } as React.CSSProperties
      }
    >
      <img
        key={`stage-${stage}`}
        src={resultStage[stage]}
        alt="background"
        className="animate-stage-fade absolute left-0 top-0 h-full w-full object-cover"
        style={{ objectFit: 'contain' }}
      />
      {isFirstFrameReady && (
        <img
          key={`blanket-${stage}`}
          src={blanket}
          width={137}
          height={84}
          alt="blanket"
          onAnimationEnd={handleAnimationEnd}
          className={twMerge('absolute bottom-0 left-1/2', stage === targetStage ? 'animate-blanket-stop' : 'animate-blanket')}
        />
      )}
      {Modal}
    </div>
  )
}

export default GameResult
