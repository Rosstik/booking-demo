import { z } from 'zod'

/** Answers to the optional questions on the confirmation page. `null` = skipped. */
export const Purpose = z.enum(['quick_check', 'hearing_aid_advice', 'not_sure'])
export const AnswersSchema = z.object({
  purpose: Purpose.nullable(),
  recentTest: z.boolean().nullable(),
  wearsAids: z.boolean().nullable(),
})
export type Answers = z.infer<typeof AnswersSchema>
export const emptyAnswers: Answers = { purpose: null, recentTest: null, wearsAids: null }

/**
 * Rules are data, not code: a store can change them without a deploy.
 * They are evaluated top to bottom; the first rule whose `when` matches wins.
 * A condition key that is missing means "any value".
 */
const Condition = z
  .object({
    purpose: z.array(Purpose.nullable()).optional(),
    recentTest: z.array(z.boolean().nullable()).optional(),
    wearsAids: z.array(z.boolean().nullable()).optional(),
  })
  .strict()

export const RuleSchema = z.object({
  id: z.string(),
  when: Condition,
  durationMin: z.union([z.literal(30), z.literal(60)]),
  reason: z.string(),
})
export const RuleConfigSchema = z.object({
  defaultDurationMin: z.literal(60),
  rules: z.array(RuleSchema).min(1),
})
export type RuleConfig = z.infer<typeof RuleConfigSchema>
export type ReasonKey = string

export const defaultRules: RuleConfig = RuleConfigSchema.parse({
  defaultDurationMin: 60,
  rules: [
    { id: 'aids-keep-full', when: { wearsAids: [true] }, durationMin: 60, reason: 'aids' },
    { id: 'advice-keep-full', when: { purpose: ['hearing_aid_advice'] }, durationMin: 60, reason: 'advice' },
    { id: 'quick-check', when: { purpose: ['quick_check'], wearsAids: [false] }, durationMin: 30, reason: 'quick' },
    { id: 'recent-result', when: { purpose: ['quick_check', 'not_sure', null], recentTest: [true], wearsAids: [false] }, durationMin: 30, reason: 'recent' },
  ],
})

export type Decision = { durationMin: 30 | 60; reason: ReasonKey; ruleId: string | null }

const matches = (allowed: readonly unknown[] | undefined, value: unknown) =>
  allowed === undefined || allowed.includes(value)

export function decide(answers: Answers, config: RuleConfig = defaultRules): Decision {
  const a = AnswersSchema.parse(answers)
  for (const r of config.rules) {
    const w = r.when as Record<string, readonly unknown[] | undefined>
    if (matches(w.purpose, a.purpose) && matches(w.recentTest, a.recentTest) && matches(w.wearsAids, a.wearsAids)) {
      return { durationMin: r.durationMin, reason: r.reason, ruleId: r.id }
    }
  }
  const nothing = a.purpose === null && a.recentTest === null && a.wearsAids === null
  return { durationMin: config.defaultDurationMin, reason: nothing ? 'none' : 'partial', ruleId: null }
}

/** Parts of the visit, in minutes, for the slot picture. */
export function segments(durationMin: 30 | 60) {
  return durationMin === 30
    ? [
        { key: 'intro', min: 10, planned: true },
        { key: 'test', min: 20, planned: true },
        { key: 'advice', min: 30, planned: false },
      ]
    : [
        { key: 'intro', min: 15, planned: true },
        { key: 'test', min: 25, planned: true },
        { key: 'advice', min: 20, planned: true },
      ]
}
