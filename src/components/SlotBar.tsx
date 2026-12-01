import { segments } from '@/domain/rules'
import type { Dict } from '@/i18n'
import { cn } from '@/lib/utils'

export function SlotBar({ durationMin, t }: { durationMin: 30 | 60; t: Dict }) {
  const segs = segments(durationMin)
  const short = durationMin === 30
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-[13px] tabular-nums text-muted">
        <span>10:00</span>
        <span>10:30</span>
        <span>11:00</span>
      </div>
      <div className="flex h-16 gap-1 max-sm:h-[72px]" data-testid="slot-bar" data-duration={durationMin}>
        {segs.map((s) => (
          <div
            key={s.key}
            style={{ flexGrow: s.min }}
            className={cn(
              'flex flex-col justify-between overflow-hidden rounded-[10px] px-2.5 py-2 text-[13px] font-semibold transition-[flex-grow,background-color] duration-500 motion-reduce:transition-none max-sm:px-2 max-sm:text-xs',
              s.planned ? (short ? 'bg-success text-white' : 'bg-primary text-white') : 'hatch text-muted',
            )}
          >
            <span>{t.seg[s.key as keyof Dict['seg']]}</span>
            <em className="not-italic font-normal whitespace-nowrap opacity-85">{s.planned ? `${s.min} ${t.min}` : t.skipped}</em>
          </div>
        ))}
      </div>
    </div>
  )
}
