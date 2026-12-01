import { describe, expect, it } from 'vitest'
import { decide, defaultRules, RuleConfigSchema, type Answers } from './rules'

const A = (purpose: Answers['purpose'], recentTest: boolean | null, wearsAids: boolean | null): Answers => ({ purpose, recentTest, wearsAids })

describe('decide()', () => {
  it.each([
    // purpose,              recentTest, wearsAids, minutes, reason
    [null, null, null, 60, 'none'],
    ['quick_check', null, false, 30, 'quick'],
    ['quick_check', null, null, 60, 'partial'],
    ['quick_check', null, true, 60, 'aids'],
    ['hearing_aid_advice', true, false, 60, 'advice'],
    ['not_sure', true, false, 30, 'recent'],
    ['not_sure', false, false, 60, 'partial'],
    [null, true, false, 30, 'recent'],
    [null, true, true, 60, 'aids'],
    ['not_sure', null, null, 60, 'partial'],
  ] as const)('%s / test %s / aids %s -> %i min (%s)', (p, r, w, min, reason) => {
    const d = decide(A(p, r, w))
    expect(d.durationMin).toBe(min)
    expect(d.reason).toBe(reason)
  })

  it('never shortens a visit when the customer already wears hearing aids', () => {
    for (const p of ['quick_check', 'hearing_aid_advice', 'not_sure', null] as const)
      for (const r of [true, false, null]) expect(decide(A(p, r, true)).durationMin).toBe(60)
  })

  it('rejects malformed answers', () => {
    expect(() => decide({ purpose: 'massage', recentTest: null, wearsAids: null } as never)).toThrow()
  })

  it('lets a store override the rules without code changes', () => {
    const strict = RuleConfigSchema.parse({ defaultDurationMin: 60, rules: [{ id: 'never', when: {}, durationMin: 60, reason: 'none' }] })
    expect(decide(A('quick_check', true, false), strict).durationMin).toBe(60)
    expect(defaultRules.rules.length).toBeGreaterThan(0)
  })
})
