import { Dispatch, SetStateAction, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { twMerge } from 'tailwind-merge'
import close from '../../../assets/game/write/close.png'
import { TGameState, TWorryContent, TworryLabel } from '../../../types/game'
import { preloadImages } from '../../../utils/preloadImages'
import { WORRY_LIST } from '../../../utils/worry'

const WorryContentModal = ({
  hideModal,
  setWorryContent,
  worryContent,
  setGameState,
}: {
  hideModal: () => void
  setWorryContent: Dispatch<SetStateAction<TWorryContent | undefined>>
  worryContent?: TWorryContent
  setGameState: Dispatch<SetStateAction<TGameState>>
}) => {
  const [selectedWorry, setSelectedWorry] = useState<{
    label: string
    text: string
    bgImg: string
    id?: TworryLabel
  }>({
    label: worryContent?.label || '',
    text: worryContent?.text || '',
    bgImg: worryContent?.bgImg || '',
    id: worryContent?.id,
  })

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<{ content: string }>({
    defaultValues: {
      content: worryContent?.content,
    },
  })

  // 카테고리 선택 시 배경 패턴이 늦게 깔리지 않도록 9종을 미리 받아 둔다
  useEffect(() => {
    preloadImages(WORRY_LIST.map(({ bgImg }) => bgImg))
  }, [])

  /** 입력 글자 수 (카운터 표시용) */
  const contentLength = watch('content')?.length ?? 0

  /**고민 조각 선택 */
  const handleWorrySelect = (worry: { label: string; text: string; bgImg: string; id: TworryLabel }) => {
    setSelectedWorry(worry)
  }

  /**고민 적기 제출 */
  const onSubmit = ({ content }: { content: string }) => {
    if (!selectedWorry.id) return

    setWorryContent({
      content,
      label: selectedWorry.label,
      text: selectedWorry.text,
      bgImg: selectedWorry.bgImg,
      id: selectedWorry.id,
    })
    setGameState(prev => ({ ...prev, worryLabel: selectedWorry.id, content }))
    hideModal()
  }

  return (
    <div className="bg-worry h-full max-h-[50rem] overflow-y-scroll rounded-xl border-[3px] border-black p-5">
      <div className="flex justify-end">
        {worryContent?.content && (
          <button className="w-[2rem]" onClick={hideModal}>
            <img src={close} alt="닫기" />
          </button>
        )}
      </div>
      <form className="flex flex-col items-center" onSubmit={handleSubmit(onSubmit)}>
        <h4>고민 조각</h4>
        <div className="my-4 grid grid-cols-3 gap-6 xs:gap-8">
          {WORRY_LIST.map(worry => (
            <button key={worry.id} type="button" onClick={() => handleWorrySelect(worry)} className={twMerge(selectedWorry?.label === worry.label && 'font-semibold text-main3')}>
              <img src={worry.img} width={77} height={77} alt={worry.label} className="h-auto w-full" />
              <p className="text-sm">{worry.label}</p>
            </button>
          ))}
        </div>
        <h4>고민 적기</h4>
        <div
          style={{ backgroundImage: selectedWorry.bgImg ? `url(${selectedWorry.bgImg})` : undefined }}
          className={twMerge('mt-4 h-full w-full rounded-xl border-[3px] border-black bg-cover p-4', !selectedWorry.bgImg && 'bg-white')}
        >
          {selectedWorry.label ? <p className="text-main3">{selectedWorry.text}</p> : <p>고민 조각을 선택해주세요.</p>}
          <textarea
            {...register('content', {
              required: '고민을 적어주세요.',
              maxLength: {
                value: 500,
                message: '500자 이하로 적어주세요.',
              },
            })}
            disabled={!selectedWorry.label}
            aria-label="고민 내용"
            className="mt-2 w-full resize-none bg-transparent"
            rows={10}
            maxLength={500}
            placeholder="자기 전 갑자기 떠오른 흑역사나 고민을 적어주세요."
          />
          <p className="text-right text-xs text-gray1">{contentLength}/500</p>
        </div>
        {errors.content && <p className="mt-1 w-full text-sm text-red-500">{errors?.content.message}</p>}
        <p className="mt-3 w-full text-xs leading-relaxed text-gray1">
          작성한 내용과 닉네임은 다른 사용자에게 공개됩니다. 실명·연락처·회사/학교명 등 개인정보는 적지 말아주세요.
        </p>
        <button disabled={!selectedWorry.label} type="submit" className="btn main3 mt-4 w-full text-xl">
          작성 완료
        </button>
      </form>
    </div>
  )
}

export default WorryContentModal
