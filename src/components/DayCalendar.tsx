import type { DaySlot } from '@/api/client'
import type { Dict } from '@/i18n'
import { cn } from '@/lib/utils'

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
const OPEN = toMin('08:00')
const CLOSE = toMin('16:00')
const pct = (t: string) => ((toMin(t) - OPEN) / (CLOSE - OPEN)) * 100

/** The specialist's day: other bookings, this visit, and the slot it frees. */
export function DayCalendar({ day, mine, freed, t }: { day: DaySlot[]; mine: { start: string; end: string }; freed: { start: string; end: string } | null; t: Dict }) {
  const block = (s: { start: string; end: string }, cls: string, label: string, testId?: string) => (
    <div
      key={s.start + label}
      data-testid={testId}
      title={`${s.start}–${s.end} ${label}`}
      className={cn('absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-md px-1 text-[11px] font-semibold whitespace-nowrap transition-all duration-500 motion-reduce:transition-none', cls)}
      style={{ left: `${pct(s.start)}%`, width: `${pct(s.end) - pct(s.start)}%` }}
    >
      <span className="truncate">{label}</span>
    </div>
  )
  return (
    <div>
      <h3 className="mb-2 text-[15px] font-semibold">{t.dayTitle}</h3>
      <div className="relative h-10 rounded-lg bg-card">
        {day.map((s) => block(s, 'bg-ink/15 text-ink', s.label))}
        {block(mine, 'bg-primary text-white', t.you)}
        {freed && block(freed, 'border-2 border-dashed border-success bg-success/15 text-success', t.free, 'freed-slot')}
      </div>
      <div className="mt-1 flex justify-between text-[12px] tabular-nums text-muted">
        {['08:00', '10:00', '12:00', '14:00', '16:00'].map((h) => (
          <span key={h}>{h}</span>
        ))}
      </div>
    </div>
  )
}
