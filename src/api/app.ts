import { Hono } from 'hono'
import { z } from 'zod'
import { AnswersSchema, decide, defaultRules } from '../domain/rules'

/** Demo data. In production this comes from the booking service / MongoDB. */
const DAY = '2026-12-10'
type Slot = { start: string; end: string; label: string }
const otherBookings: Slot[] = [
  { start: '08:30', end: '09:30', label: 'Hörtest' },
  { start: '11:00', end: '12:00', label: 'Anpassung' },
  { start: '13:00', end: '13:30', label: 'Kurzcheck' },
  { start: '14:00', end: '15:00', label: 'Hörtest' },
]
const baseBooking = {
  id: 'b-1042',
  store: { id: 'hoerstudio-mitte', name: 'Hörstudio Mitte' },
  specialist: 'Lisa Brandt',
  date: DAY,
  start: '10:00',
  durationMin: 60 as 30 | 60,
}

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const endOf = (start: string, d: number) => toTime(toMin(start) + d)
const overlaps = (a: { start: string; end: string }, b: { start: string; end: string }) =>
  toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end)

const DurationRequest = z.object({ answers: AnswersSchema })

export const app = new Hono().basePath('/api')

app.get('/health', (c) => c.json({ ok: true }))

app.get('/stores/:storeId/rules', (c) => c.json(defaultRules))

app.get('/bookings/:id', (c) => {
  if (c.req.param('id') !== baseBooking.id) return c.json({ error: 'not_found' }, 404)
  return c.json({ ...baseBooking, end: endOf(baseBooking.start, baseBooking.durationMin), day: otherBookings })
})

/**
 * Apply the customer's answers. The server re-runs the same rules as the UI and
 * never trusts a duration sent by the client.
 */
app.post('/bookings/:id/duration', async (c) => {
  if (c.req.param('id') !== baseBooking.id) return c.json({ error: 'not_found' }, 404)
  const body = DurationRequest.safeParse(await c.req.json().catch(() => null))
  if (!body.success) return c.json({ error: 'invalid_answers', issues: body.error.issues }, 400)

  const decision = decide(body.data.answers)
  const end = endOf(baseBooking.start, decision.durationMin)
  const mine = { start: baseBooking.start, end }
  if (otherBookings.some((b) => overlaps(mine, b))) return c.json({ error: 'slot_conflict' }, 409)

  const fullEnd = endOf(baseBooking.start, 60)
  const freedSlot = decision.durationMin < 60 ? { start: end, end: fullEnd } : null
  return c.json({
    booking: { ...baseBooking, durationMin: decision.durationMin, end },
    decision,
    freedSlot,
  })
})
