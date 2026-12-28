import { z } from 'zod'

const required = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `${label} can’t be empty.`)
    .max(max, `${label} is too long (maximum ${max} characters).`)

const optional = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long (maximum ${max} characters).`)

export const safeMediaUrlSchema = z
  .string()
  .trim()
  .min(1, 'Choose an image or audio file.')
  .max(300)
  .regex(/^\/(?:media|api\/media)\/[A-Za-z0-9._/-]+$/, 'Choose a file from your media library.')
  .refine((value) => !value.includes('..'), 'That media path is not valid.')

const namePattern = /^[\p{L}\p{M}][\p{L}\p{M}\s'’.-]*$/u

export const visitorNameSchema = z
  .string()
  .trim()
  .min(1, 'Please tell us your first name.')
  .max(40, 'That name is a little long — 40 characters or fewer, please.')
  .refine((value) => namePattern.test(value), 'Please use letters, spaces, hyphens or apostrophes.')

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .max(254, 'That email address is too long.')
  .refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Enter a valid email address.')

export const setupAdminSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'Choose a password.').max(200, 'That password is too long.'),
    confirm: z.string().min(1, 'Confirm your password.'),
  })
  .refine((value) => value.password === value.confirm, {
    message: 'Those passwords don’t match yet.',
    path: ['confirm'],
  })

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(200, 'That password is too long.'),
})

/* -------------------------------------------------------------------------- */
/* Settings forms                                                              */
/* -------------------------------------------------------------------------- */

export const experienceSchema = z.object({
  brand: z.object({
    name: required('Brand name', 40),
    familyName: required('Family name', 80),
    occasion: required('Occasion', 60),
    year: required('Year', 12),
  }),
  welcome: z.object({
    eyebrow: required('Welcome eyebrow', 80),
    heading: required('Welcome heading', 90),
    subtitle: required('Welcome subtitle', 240),
    namePrompt: required('Name prompt', 90),
    namePlaceholder: required('Name placeholder', 60),
    continueLabel: required('Continue button label', 40),
    soundNote: optional('Sound note', 90),
    footnote: optional('Footnote', 120),
  }),
  narrative: z.object({
    title: required('Narrative title', 90),
    body: required('Narrative paragraph', 600),
    pullQuote: optional('Pull quote', 260),
    signature: optional('Narrative signature', 90),
  }),
  quizCopy: z.object({
    eyebrow: required('Quiz eyebrow', 80),
    introTitle: required('Quiz intro title', 90),
    introBody: required('Quiz intro text', 500),
    startLabel: required('Quiz start button', 40),
    highTitle: required('High-score title', 60),
    highBody: required('High-score message', 300),
    midTitle: required('Mid-score title', 60),
    midBody: required('Mid-score message', 300),
    lowTitle: required('Low-score title', 60),
    lowBody: required('Low-score message', 300),
  }),
  seo: z.object({
    title: required('Browser title', 70),
    description: required('Browser description', 200),
  }),
})

export const quizCategoriesSchema = z
  .array(
    z.object({
      id: z.enum(['christmas', 'family', 'newyear']),
      kicker: required('Chapter label', 40),
      name: required('Category name', 80),
      description: required('Category description', 200),
    }),
  )
  .length(3, 'Three quiz categories are required.')
  .refine((categories) => new Set(categories.map((category) => category.id)).size === 3, {
    message: 'Each quiz category must appear exactly once.',
  })

export const filmCopySchema = z.object({
  eyebrow: required('Film eyebrow', 80),
  title: required('Film title', 90),
  subtitle: required('Film subtitle', 300),
  meta: optional('Film credit line', 140),
  playLabel: required('Play button label', 40),
  sceneDuration: z
    .number('Scene length must be a number.')
    .int('Use whole seconds for scene length.')
    .min(3, 'Keep each scene on screen for at least 3 seconds.')
    .max(20, 'Keep each scene to 20 seconds or fewer.'),
  closingEyebrow: required('Closing eyebrow', 80),
  closingTitle: required('Closing title', 90),
  closingBody: required('Closing message', 400),
  replayLabel: required('Replay label', 40),
  cardCta: required('Card button label', 40),
})

export const cardCopySchema = z.object({
  eyebrow: required('Card eyebrow', 80),
  envelopePrompt: required('Envelope prompt', 120),
  envelopeHint: required('Envelope hint', 120),
  title: required('Card title', 90),
  message: required('Card message', 3500),
  signature: required('Card signature', 200),
  ps: optional('Postscript', 240),
  wishesTitle: required('Wish form title', 90),
  wishesSubtitle: required('Wish form subtitle', 300),
  wishNameLabel: required('Wish name label', 50),
  wishMessageLabel: required('Wish message label', 50),
  wishPlaceholder: required('Wish placeholder', 120),
  wishSubmit: required('Wish button label', 40),
  wishPending: required('Pending wish message', 220),
  wallTitle: required('Wish wall title', 90),
  emptyWishes: required('Empty wish wall message', 160),
  shareLabel: required('Share button label', 40),
})

export const musicSchema = z.object({
  welcomeUrl: safeMediaUrlSchema,
  welcomeTitle: required('Welcome track title', 80),
  memoryUrl: safeMediaUrlSchema,
  memoryTitle: required('Memory track title', 80),
})

export const questionSchema = z.object({
  category: z.enum(['christmas', 'family', 'newyear']),
  prompt: required('Question', 300),
  options: z
    .array(required('Answer', 120))
    .length(4, 'Each question needs exactly four answers.'),
  correctIndex: z.number().int().min(0).max(3),
  note: optional('Fun fact', 500),
  active: z.boolean(),
})

export const sceneSchema = z.object({
  eyebrow: required('Scene label', 60),
  title: required('Scene title', 120),
  caption: required('Scene caption', 700),
  dateLabel: optional('Date', 40),
  location: optional('Place', 60),
  imageUrl: safeMediaUrlSchema,
  active: z.boolean(),
})

export const wishSchema = z.object({
  visitorId: z.string().uuid('Missing visitor session.'),
  name: visitorNameSchema,
  message: z
    .string()
    .trim()
    .min(5, 'A wish needs at least a few words.')
    .max(320, 'Please keep wishes to 320 characters or fewer.')
    .transform((value) => value.replace(/\n{3,}/g, '\n\n')),
})

export const wishModerationSchema = z.object({
  id: z.string().uuid(),
  approved: z.boolean(),
})

export const moveSchema = z.object({
  id: z.string().min(1).max(80),
  direction: z.enum(['up', 'down']),
})

export type ExperienceInput = z.infer<typeof experienceSchema>
export type QuizCategoriesInput = z.infer<typeof quizCategoriesSchema>
export type FilmCopyInput = z.infer<typeof filmCopySchema>
export type CardCopyInput = z.infer<typeof cardCopySchema>
export type MusicInput = z.infer<typeof musicSchema>
export type QuestionInput = z.infer<typeof questionSchema>
export type SceneInput = z.infer<typeof sceneSchema>
