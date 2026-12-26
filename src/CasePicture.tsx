import { pictureOf } from './picture'
import type { State } from './cube'

type Props = { state: State; colourOf: (sticker: number) => string; label: string }

export function CasePicture({ state, colourOf, label }: Props) {
  return (
    <svg className="picture" viewBox="-0.6 -0.6 4.2 4.2" role="img" aria-label={label}>
      <rect x="-0.06" y="-0.06" width="3.12" height="3.12" rx="0.12" fill="#17191c" />
      {pictureOf(state).map((s) => (
        <rect
          key={`${s.face}${s.pos.join()}`}
          x={s.x + 0.04}
          y={s.y + (s.h === 1 ? 0.04 : 0)}
          width={s.w === 1 ? 0.92 : s.w}
          height={s.h === 1 ? 0.92 : s.h}
          transform={s.w === 1 ? undefined : 'translate(-0.04 0)'}
          rx="0.08"
          fill={colourOf(s.sticker)}
          stroke="#17191c"
          strokeWidth="0.03"
        />
      ))}
    </svg>
  )
}
