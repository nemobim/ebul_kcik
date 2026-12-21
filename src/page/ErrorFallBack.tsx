import type { FallbackProps } from 'react-error-boundary'
import ErrorView from '../components/error/Error'

const ErrorFallBack = ({ error, resetErrorBoundary }: FallbackProps) => {
  console.error('에러사유:', error instanceof Error ? error.message : error)

  const goToHome = () => {
    window.location.href = '/'
  }

  return (
    <ErrorView title="오류가 발생했어요!" text="잠시후 다시 시도해주세요.">
      <div className="mt-5 flex justify-center gap-4">
        <button onClick={goToHome} className="btn main2">
          홈으로 이동
        </button>
        <button onClick={() => resetErrorBoundary()} className="btn main3">
          다시 시도
        </button>
      </div>
    </ErrorView>
  )
}

export default ErrorFallBack
