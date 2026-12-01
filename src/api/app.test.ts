import { describe, expect, it } from 'vitest'
import { app } from './app'

const post = (answers: unknown) =>
  app.request('/api/bookings/b-1042/duration', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ answers }) })

describe('API', () => {
  it('returns the booking with the store day', async () => {
    const r = await app.request('/api/bookings/b-1042')
    expect(r.status).toBe(200)
    const b = await r.json()
    expect(b).toMatchObject({ start: '10:00', end: '11:00', durationMin: 60 })
    expect(b.day.length).toBeGreaterThan(0)
  })

  it('shortens to 30 min and frees 10:30–11:00', async () => {
    const r = await post({ purpose: 'quick_check', recentTest: null, wearsAids: false })
    expect(r.status).toBe(200)
    const j = await r.json()
    expect(j.booking).toMatchObject({ durationMin: 30, end: '10:30' })
    expect(j.freedSlot).toEqual({ start: '10:30', end: '11:00' })
  })

  it('recomputes on the server instead of trusting the client', async () => {
    const j = await (await post({ purpose: 'quick_check', recentTest: null, wearsAids: true })).json()
    expect(j.booking.durationMin).toBe(60)
    expect(j.freedSlot).toBeNull()
  })

  it('rejects invalid input with 400', async () => {
    expect((await post({ purpose: 'x' })).status).toBe(400)
    expect((await app.request('/api/bookings/b-1042/duration', { method: 'POST', body: 'not json' })).status).toBe(400)
  })

  it('404s on an unknown booking', async () => {
    expect((await app.request('/api/bookings/nope')).status).toBe(404)
  })
})
