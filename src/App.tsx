import { useEffect, useMemo, useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { applyAnswers, getBooking, type BookingWithDay, type DurationResult } from '@/api/client'
import { decide, Purpose, type Answers } from '@/domain/rules'
import { dict } from '@/i18n'
import { useUi } from '@/store'
import { Button } from '@/components/ui/button'
import { Choice } from '@/components/ui/choice'
import { SlotBar } from '@/components/SlotBar'
import { DayCalendar } from '@/components/DayCalendar'
import { cn } from '@/lib/utils'

const BOOKING_ID = 'b-1042'
const YesNo = z.enum(['yes', 'no']).nullable()
const FormSchema = z.object({ purpose: Purpose.nullable(), recentTest: YesNo, wearsAids: YesNo })
type FormValues = z.infer<typeof FormSchema>
const empty: FormValues = { purpose: null, recentTest: null, wearsAids: null }
const yn = (v: 'yes' | 'no' | null) => (v === null ? null : v === 'yes')
const toAnswers = (f: FormValues): Answers => ({ purpose: f.purpose ?? null, recentTest: yn(f.recentTest ?? null), wearsAids: yn(f.wearsAids ?? null) })

export default function App() {
  const { lang, setLang, events, track } = useUi()
  const t = dict[lang]
  const qc = useQueryClient()

  const booking = useQuery({ queryKey: ['booking', BOOKING_ID], queryFn: () => getBooking(BOOKING_ID) })
  const form = useForm<FormValues>({ resolver: zodResolver(FormSchema), defaultValues: empty })
  const values = useWatch({ control: form.control })
  const answers = toAnswers({ ...empty, ...values } as FormValues)
  const decision = useMemo(() => decide(answers), [answers.purpose, answers.recentTest, answers.wearsAids]) // eslint-disable-line react-hooks/exhaustive-deps

  const mutation = useMutation({
    mutationFn: (a: Answers) => applyAnswers(BOOKING_ID, a),
    onMutate: async () => {
      // optimistic: show the shorter slot at once, roll back on error
      await qc.cancelQueries({ queryKey: ['booking', BOOKING_ID] })
      const prev = qc.getQueryData<BookingWithDay>(['booking', BOOKING_ID])
      if (prev) qc.setQueryData(['booking', BOOKING_ID], { ...prev, durationMin: 30, end: '10:30' })
      return { prev }
    },
    onError: (_e, _a, ctx) => {
      if (ctx?.prev) qc.setQueryData(['booking', BOOKING_ID], ctx.prev)
      track('booking_duration_switch_failed')
    },
    onSuccess: (r: DurationResult) => {
      qc.setQueryData<BookingWithDay>(['booking', BOOKING_ID], (prev) => (prev ? { ...prev, ...r.booking } : prev))
      track('booking_duration_switched', { from: 60, to: r.booking.durationMin, rule: r.decision.ruleId })
    },
  })

  const viewed = useRef(false)
  useEffect(() => {
    if (viewed.current) return
    viewed.current = true
    track('booking_confirmation_viewed', { booking: BOOKING_ID, duration: 60 })
  }, [track])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const onAnswer = (question: string, answer: string) => {
    if (mutation.isSuccess) {
      mutation.reset()
      qc.invalidateQueries({ queryKey: ['booking', BOOKING_ID] })
    }
    const next = toAnswers({ ...empty, ...form.getValues(), [question]: answer } as FormValues)
    track('booking_question_answered', { question, answer, proposed_duration: decide(next).durationMin })
  }

  const reset = () => {
    form.reset(empty)
    mutation.reset()
    qc.invalidateQueries({ queryKey: ['booking', BOOKING_ID] })
    track('booking_questions_reset')
  }

  const b = booking.data
  const applied = mutation.isSuccess
  const shown = applied ? 30 : decision.durationMin
  const short = shown === 30

  const reg = (name: keyof FormValues) => {
    const r = form.register(name)
    return { ...r, onChange: async (e: React.ChangeEvent<HTMLInputElement>) => { await r.onChange(e); onAnswer(name, e.target.value) } }
  }

  return (
    <div className="mx-auto max-w-[1180px] px-[max(5vw,16px)] py-6 sm:py-9">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
        <div className="text-lg font-extrabold">
          {b?.store.name ?? 'Hörstudio Mitte'}
          <small className="ml-2 text-[13px] font-normal text-muted">{t.demo}</small>
        </div>
        <div role="group" aria-label="Language" className="flex">
          {(['de', 'en'] as const).map((l, i) => (
            <button
              key={l}
              aria-pressed={lang === l}
              onClick={() => setLang(l)}
              className={cn('min-h-9 border border-line px-3 text-sm', i === 0 ? 'rounded-l-lg' : 'rounded-r-lg', lang === l && 'border-ink bg-ink text-bg')}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <main className="mt-6 grid gap-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-labelledby="h1">
          <p className="flex items-center gap-3 font-semibold text-success">
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="13" fill="currentColor" /><path d="M8 14.5l4 4 8-9" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {t.confirmed}
          </p>
          <h1 id="h1" className="mt-2 mb-3 text-[clamp(30px,4vw,44px)] leading-[1.05] font-extrabold tracking-[-0.02em]">{t.title}</h1>
          <dl className="my-4 grid grid-cols-[repeat(auto-fit,minmax(9em,1fr))] gap-3">
            {[
              [t.dayShort, t.date],
              [b ? `${b.start}–${b.end}` : '…', t.time],
              [b?.specialist ?? '…', t.specialist],
            ].map(([v, k]) => (
              <div key={k} className="rounded-xl bg-card px-3.5 py-3">
                <dd className="text-xl font-bold whitespace-nowrap tabular-nums" data-testid={k === t.time ? 'time' : undefined}>{v}</dd>
                <dt className="text-sm text-muted">{k}</dt>
              </div>
            ))}
          </dl>
          <div className="space-y-5 rounded-2xl bg-card p-[18px]">
            <div>
              <h2 className="text-lg font-semibold">{t.slotTitle}</h2>
              <p className="mb-3.5 text-sm text-muted">{t.slotText}</p>
              <SlotBar durationMin={shown} t={t} />
              <p className="mt-3 text-sm text-muted">{t.legend}</p>
            </div>
            {b && <DayCalendar day={b.day} mine={{ start: b.start, end: applied ? b.end : shown === 30 ? '10:30' : '11:00' }} freed={applied ? (mutation.data?.freedSlot ?? null) : null} t={t} />}
          </div>
        </section>

        <section className="rounded-2xl border border-line p-5" aria-labelledby="q">
          <h2 id="q" className="text-[22px] font-bold tracking-[-0.01em]">{t.qTitle}</h2>
          <p className="mb-4 text-[15px] text-muted">{t.qText}</p>
          {booking.isLoading && <p className="text-muted">{t.loading}</p>}
          <form noValidate onSubmit={form.handleSubmit((f) => mutation.mutate(toAnswers(f)))}>
            <fieldset className="mb-[18px]">
              <legend className="mb-2 font-semibold">{t.q1}</legend>
              <div className="flex flex-wrap gap-2">
                {Purpose.options.map((p) => <Choice key={p} value={p} label={t.purpose[p]} {...reg('purpose')} />)}
              </div>
            </fieldset>
            <fieldset className="mb-[18px]">
              <legend className="mb-2 font-semibold">{t.q2}</legend>
              <div className="flex flex-wrap gap-2">
                <Choice value="yes" label={t.yes} {...reg('recentTest')} />
                <Choice value="no" label={t.no} {...reg('recentTest')} />
              </div>
            </fieldset>
            <fieldset className="mb-[18px]">
              <legend className="mb-2 font-semibold">{t.q3}</legend>
              <div className="flex flex-wrap gap-2">
                <Choice value="yes" label={t.yes} {...reg('wearsAids')} />
                <Choice value="no" label={t.no} {...reg('wearsAids')} />
              </div>
            </fieldset>

            <div
              aria-live="polite"
              className={cn('flex flex-wrap items-center justify-between gap-3.5 rounded-xl px-4 py-3.5 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:shadow-[0_-1px_0_var(--color-line)]', short ? 'bg-success/14' : 'bg-card')}
            >
              <b data-testid="duration" className={cn('text-[28px] tabular-nums', short && 'text-success')}>{t.d(shown)}</b>
              <span className="flex-[1_1_220px] text-sm text-muted">{t.reason[decision.reason]}</span>
            </div>

            <div className="mt-3.5 flex flex-wrap gap-2.5">
              <Button type="submit" variant={decision.durationMin === 30 ? 'success' : 'default'} disabled={decision.durationMin !== 30 || applied || mutation.isPending}>
                {mutation.isPending ? t.saving : decision.durationMin === 30 ? t.apply30 : t.keep60}
              </Button>
              <Button type="button" variant="outline" onClick={reset}>{t.reset}</Button>
            </div>
            {applied && b && (
              <p className="mt-3 font-semibold text-success" role="status">
                {t.done(b.start, b.end)} {mutation.data?.freedSlot && t.freed(mutation.data.freedSlot.start, mutation.data.freedSlot.end)}
              </p>
            )}
            {mutation.isError && <p className="mt-3 font-semibold text-red-600" role="alert">{t.error}</p>}
          </form>
        </section>
      </main>

      <section className="mt-7 grid gap-5 border-t border-line pt-5 lg:grid-cols-2">
        <div>
          <h3 className="mb-1.5 font-semibold">{t.kpiTitle}</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted">{t.kpis.map((k) => <li key={k}>{k}</li>)}</ul>
        </div>
        <div>
          <h3 className="mb-1.5 font-semibold">{t.events}</h3>
          <pre data-testid="events" className="max-h-44 overflow-auto rounded-lg bg-card p-3 text-[12px] whitespace-pre-wrap break-all">{events.map((e) => JSON.stringify(e)).join('\n')}</pre>
        </div>
      </section>
      <p className="mt-5 text-[13px] text-muted">{t.note}</p>
    </div>
  )
}
