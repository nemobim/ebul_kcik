import nextBtn from '../assets/tutorial/bed/down_arrow.png'
import bottomBlock from '../assets/tutorial/door/bottom.webp'
import doorClose from '../assets/tutorial/door/doorclose.webp'
import doorOpen from '../assets/tutorial/door/dooropen.webp'
import pointer from '../assets/tutorial/door/pointer.png'
import questionMark from '../assets/tutorial/door/question.png'
import marker from '../assets/tutorial/room/mark.png'
import roomImg from '../assets/tutorial/room/my_room.webp'
import { bedScripts } from './scripts'

/**
 * 튜토리얼(문 → 방 → 침대)에서 쓰는 이미지 목록. 스플래시 재생 중 미리 받아 둔다.
 * Door/Room/Bed 컴포넌트에서 이미지를 추가·교체하면 이 목록도 함께 갱신할 것.
 */
export const TUTORIAL_IMAGE_SRCS = [doorClose, doorOpen, bottomBlock, pointer, questionMark, roomImg, marker, nextBtn, ...new Set(bedScripts.map(({ img }) => img))]
