import type { Answers, Decision } from '../domain/rules'

export type Booking = {
  id: string
  store: { id: string; name: string }
  specialist: string
  date: string
  start: string
  end: string
  durationMin: 30 | 60
}
export type DaySlot = { start: string; end: string; label: string }
export type BookingWithDay = Booking & { day: DaySlot[] }
export type DurationResult = { booking: Booking; decision: Decision; freedSlot: { start: string; end: string } | null }

async function json<T>(r: Response): Promise<T> {
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json() as Promise<T>
}

export const getBooking = (id: string) => fetch(`/api/bookings/${id}`).then(json<BookingWithDay>)

export const applyAnswers = (id: string, answers: Answers) =>
  fetch(`/api/bookings/${id}/duration`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ answers }),
  }).then(json<DurationResult>)
