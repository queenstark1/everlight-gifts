/**
 * Shared, dependency-free definitions for personalized gift experiences.
 * Imported by both server data code and client components.
 */

export const OCCASIONS = [
  'New Year',
  'Birthday',
  'Christmas',
  'Anniversary',
  'Wedding',
  'Graduation',
  'Appreciation',
  'Friendship',
  'Just Because',
  'Custom occasion',
] as const

export const SECTION_TYPES = [
  'welcome',
  'letter',
  'gallery',
  'videos',
  'quiz',
  'riddles',
  'memories',
  'poem',
  'prayer',
  'verse',
  'music',
  'countdown',
  'wishes',
  'film',
  'closing',
] as const

export type SectionType = (typeof SECTION_TYPES)[number]

export type SectionBackground = 'base' | 'alt' | 'paper' | 'accent'
export type SectionAnimation = 'rise' | 'fade' | 'zoom' | 'slide'
export type FilmLayout = 'full' | 'polaroid' | 'strip' | 'collage' | 'split' | 'video' | 'quote'
export type FilmTransition = 'fade' | 'slide' | 'zoom'
export type MusicType = 'welcome' | 'memory' | 'background'
export type MusicTransition = 'crossfade' | 'cut'
export type ExperienceStatus = 'draft' | 'published' | 'archived'
export type MediaKind = 'image' | 'video' | 'audio'
export type TypographyId = 'classic' | 'editorial' | 'modern'
export type AnimationStyle = 'gentle' | 'lively' | 'cinematic'
export type DecorationId = 'none' | 'stars' | 'petals' | 'confetti' | 'snow' | 'embers' | 'bokeh'
export type PageLayout = 'journey' | 'column'

export type ThemePresetId =
  | 'elegant-gold'
  | 'midnight-celebration'
  | 'romantic-burgundy'
  | 'soft-pastel'
  | 'christmas-wonderland'
  | 'minimalist-luxury'
  | 'cinematic-memories'

export type GiftTheme = {
  preset: ThemePresetId | 'custom'
  primary: string
  secondary: string
  background: string
  ink: string
  paper: string
  paperInk: string
  typography: TypographyId
  animation: AnimationStyle
  transition: FilmTransition
  decoration: DecorationId
  layout: PageLayout
}

export const THEME_PRESETS: { id: ThemePresetId; name: string; description: string; theme: Omit<GiftTheme, 'preset'> }[] = [
  {
    id: 'elegant-gold',
    name: 'Elegant Gold',
    description: 'Deep espresso, candle gold and a classic serif. Timeless and warm.',
    theme: {
      primary: '#d7b36c',
      secondary: '#b9503f',
      background: '#14100b',
      ink: '#f6ecd9',
      paper: '#f8f1e3',
      paperInk: '#1f1810',
      typography: 'classic',
      animation: 'gentle',
      transition: 'fade',
      decoration: 'stars',
      layout: 'journey',
    },
  },
  {
    id: 'midnight-celebration',
    name: 'Midnight Celebration',
    description: 'Starry navy with champagne sparkle for birthdays and midnight toasts.',
    theme: {
      primary: '#f5c451',
      secondary: '#ef7d8c',
      background: '#0a1230',
      ink: '#eef2ff',
      paper: '#f7f2e8',
      paperInk: '#111a33',
      typography: 'classic',
      animation: 'lively',
      transition: 'zoom',
      decoration: 'confetti',
      layout: 'journey',
    },
  },
  {
    id: 'romantic-burgundy',
    name: 'Romantic Burgundy',
    description: 'Velvet wine, rose gold and soft falling petals. Made for love letters.',
    theme: {
      primary: '#e9b8ac',
      secondary: '#c14b5a',
      background: '#2a0d14',
      ink: '#fbeef0',
      paper: '#fbf0ec',
      paperInk: '#3a1218',
      typography: 'editorial',
      animation: 'cinematic',
      transition: 'slide',
      decoration: 'petals',
      layout: 'column',
    },
  },
  {
    id: 'soft-pastel',
    name: 'Soft Pastel',
    description: 'Blush, sage and daylight. Gentle, bright and full of affection.',
    theme: {
      primary: '#c97a86',
      secondary: '#6f9482',
      background: '#f6efe9',
      ink: '#3d3138',
      paper: '#fffaf5',
      paperInk: '#3d3138',
      typography: 'classic',
      animation: 'gentle',
      transition: 'fade',
      decoration: 'bokeh',
      layout: 'journey',
    },
  },
  {
    id: 'christmas-wonderland',
    name: 'Christmas Wonderland',
    description: 'Pine green, berry red and softly falling snow.',
    theme: {
      primary: '#d3a85a',
      secondary: '#b5402f',
      background: '#0b1f19',
      ink: '#f3efe4',
      paper: '#f8f2e6',
      paperInk: '#14251f',
      typography: 'classic',
      animation: 'gentle',
      transition: 'fade',
      decoration: 'snow',
      layout: 'journey',
    },
  },
  {
    id: 'minimalist-luxury',
    name: 'Minimalist Luxury',
    description: 'Bone white, ink black and muted brass. Quiet, confident, editorial.',
    theme: {
      primary: '#9c7c45',
      secondary: '#2f3a33',
      background: '#f4f1ec',
      ink: '#171614',
      paper: '#fffdf8',
      paperInk: '#171614',
      typography: 'classic',
      animation: 'gentle',
      transition: 'fade',
      decoration: 'none',
      layout: 'column',
    },
  },
  {
    id: 'cinematic-memories',
    name: 'Cinematic Memories',
    description: 'Letterbox black, warm film gold and slow, deliberate motion.',
    theme: {
      primary: '#c9a26a',
      secondary: '#6c8ea4',
      background: '#0c0c10',
      ink: '#f2efe8',
      paper: '#f4f0e8',
      paperInk: '#14141a',
      typography: 'classic',
      animation: 'cinematic',
      transition: 'slide',
      decoration: 'embers',
      layout: 'journey',
    },
  },
]

export function presetTheme(id: ThemePresetId): GiftTheme {
  const found = THEME_PRESETS.find((preset) => preset.id === id) ?? THEME_PRESETS[0]
  return { preset: found.id, ...found.theme }
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

export function sanitizeTheme(input: unknown): GiftTheme {
  const base = presetTheme('elegant-gold')
  if (!input || typeof input !== 'object') return base
  const value = input as Partial<GiftTheme>
  const preset = THEME_PRESETS.find((item) => item.id === value.preset)
  const start = preset ? { preset: preset.id, ...preset.theme } : base
  const color = (candidate: unknown, fallback: string) =>
    typeof candidate === 'string' && HEX_COLOR.test(candidate) ? candidate.toLowerCase() : fallback
  const pick = <T extends string>(candidate: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.includes(candidate as T) ? (candidate as T) : fallback

  return {
    preset: preset ? preset.id : 'custom',
    primary: color(value.primary, start.primary),
    secondary: color(value.secondary, start.secondary),
    background: color(value.background, start.background),
    ink: color(value.ink, start.ink),
    paper: color(value.paper, start.paper),
    paperInk: color(value.paperInk, start.paperInk),
    typography: pick(value.typography, ['classic', 'editorial', 'modern'] as const, start.typography),
    animation: pick(value.animation, ['gentle', 'lively', 'cinematic'] as const, start.animation),
    transition: pick(value.transition, ['fade', 'slide', 'zoom'] as const, start.transition),
    decoration: pick(
      value.decoration,
      ['none', 'stars', 'petals', 'confetti', 'snow', 'embers', 'bokeh'] as const,
      start.decoration,
    ),
    layout: pick(value.layout, ['journey', 'column'] as const, start.layout),
  }
}

export const TYPOGRAPHY_OPTIONS: { value: TypographyId; label: string }[] = [
  { value: 'classic', label: 'Classic pairing — elegant serif headlines, clean sans body' },
  { value: 'editorial', label: 'Editorial — serif headlines and serif body' },
  { value: 'modern', label: 'Modern — clean sans headlines and body' },
]

export const ANIMATION_OPTIONS: { value: AnimationStyle; label: string }[] = [
  { value: 'gentle', label: 'Gentle — soft, calm reveals' },
  { value: 'lively', label: 'Lively — quicker, playful motion' },
  { value: 'cinematic', label: 'Cinematic — slow, deliberate pacing' },
]

export const TRANSITION_OPTIONS: { value: FilmTransition; label: string }[] = [
  { value: 'fade', label: 'Soft fade' },
  { value: 'slide', label: 'Slide across' },
  { value: 'zoom', label: 'Slow zoom' },
]

export const DECORATION_OPTIONS: { value: DecorationId; label: string }[] = [
  { value: 'none', label: 'No decoration' },
  { value: 'stars', label: 'Twinkling stars' },
  { value: 'petals', label: 'Falling petals' },
  { value: 'confetti', label: 'Falling confetti' },
  { value: 'snow', label: 'Soft snow' },
  { value: 'embers', label: 'Drifting embers' },
  { value: 'bokeh', label: 'Dreamy light spots' },
]

export const LAYOUT_OPTIONS: { value: PageLayout; label: string }[] = [
  { value: 'journey', label: 'Journey — wide, alternating sections' },
  { value: 'column', label: 'Column — intimate, centred reading width' },
]

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)]
}

export function contrastOn(hex: string): string {
  const [r, g, b] = hexToRgb(hex)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.62 ? '#14110d' : '#fffaf0'
}

export function themeCssVars(theme: GiftTheme): Record<string, string> {
  const display =
    theme.typography === 'modern'
      ? "var(--font-manrope), ui-sans-serif, system-ui, sans-serif"
      : "var(--font-cormorant), Georgia, 'Times New Roman', serif"
  const body =
    theme.typography === 'editorial'
      ? "var(--font-cormorant), Georgia, 'Times New Roman', serif"
      : 'var(--font-manrope), ui-sans-serif, system-ui, sans-serif'

  return {
    '--g-bg': theme.background,
    '--g-ink': theme.ink,
    '--g-accent': theme.primary,
    '--g-accent-2': theme.secondary,
    '--g-on-accent': contrastOn(theme.primary),
    '--g-paper': theme.paper,
    '--g-paper-ink': theme.paperInk,
    '--g-surface': `color-mix(in srgb, ${theme.background} 88%, ${theme.ink})`,
    '--g-surface-2': `color-mix(in srgb, ${theme.background} 80%, ${theme.ink})`,
    '--g-ink-soft': `color-mix(in srgb, ${theme.ink} 68%, ${theme.background})`,
    '--g-line': `color-mix(in srgb, ${theme.ink} 16%, transparent)`,
    '--g-accent-soft': `color-mix(in srgb, ${theme.primary} 16%, transparent)`,
    '--g-font-display': display,
    '--g-font-body': body,
  }
}

/* -------------------------------------------------------------------------- */
/* Personalization variables                                                   */
/* -------------------------------------------------------------------------- */

export type GiftVars = {
  recipient_name: string
  preferred_name: string
  occasion: string
  relationship: string
  gift_title: string
  sender: string
  new_year_goal: string
  visitor_name: string
  year: string
}

export const GIFT_VARIABLE_HELP: { token: string; label: string }[] = [
  { token: '{{recipient_name}}', label: 'Recipient’s full name' },
  { token: '{{preferred_name}}', label: 'Recipient’s preferred name' },
  { token: '{{occasion}}', label: 'Occasion' },
  { token: '{{relationship}}', label: 'Relationship to you' },
  { token: '{{sender}}', label: 'Who the gift is from' },
  { token: '{{visitor_name}}', label: 'Name the visitor enters' },
  { token: '{{new_year_goal}}', label: 'New Year goal you set' },
  { token: '{{year}}', label: 'Current year' },
]

const TEMPLATE_PATTERN = /\{\{\s*([a-z_]+)\s*\}\}|\{([a-z_]+)\}/gi

export function fillGiftTemplate(text: string, vars: Partial<GiftVars>): string {
  if (!text) return ''
  return text.replace(TEMPLATE_PATTERN, (match, doubleKey: string | undefined, singleKey: string | undefined) => {
    const key = (doubleKey ?? singleKey ?? '').toLowerCase() as keyof GiftVars
    if (!(key in vars)) return match
    const value = vars[key]
    return typeof value === 'string' && value.trim() ? value : match
  })
}

export function normalizeRiddleAnswer(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(a|an|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function riddleMatches(answer: string, expected: string): boolean {
  const clean = normalizeRiddleAnswer(expected)
  return Boolean(clean) && normalizeRiddleAnswer(answer) === clean
}

export function fillGiftDeep<T>(value: T, vars: Partial<GiftVars>): T {
  if (typeof value === 'string') return fillGiftTemplate(value, vars) as T
  if (Array.isArray(value)) return value.map((item) => fillGiftDeep(item, vars)) as T
  if (value && typeof value === 'object') {
    const output: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      output[key] = fillGiftDeep(item, vars)
    }
    return output as T
  }
  return value
}

export function giftVarsFor(
  experience: {
    recipientName: string
    preferredName: string
    occasion: string
    relationship: string
    giftTitle: string
    senderName: string
    vars?: { new_year_goal?: string }
  },
  fallbackSender: string,
  visitorName?: string,
): GiftVars {
  return {
    recipient_name: experience.recipientName,
    preferred_name: experience.preferredName || experience.recipientName.split(/\s+/)[0] || experience.recipientName,
    occasion: experience.occasion,
    relationship: experience.relationship || 'someone dear',
    gift_title: experience.giftTitle,
    sender: experience.senderName || fallbackSender,
    new_year_goal: experience.vars?.new_year_goal || 'to make this year gentler and brighter than the last',
    visitor_name: visitorName || '',
    year: String(new Date().getFullYear()),
  }
}

/* -------------------------------------------------------------------------- */
/* Section definitions                                                         */
/* -------------------------------------------------------------------------- */

export type SectionContent = Record<string, unknown>
export type SectionConfig = {
  background?: SectionBackground
  animation?: SectionAnimation
  layout?: string
  mediaIds?: string[] | null
  sceneDuration?: number
  transition?: FilmTransition
}

export type MemoryItem = { id: string; title: string; dateLabel: string; text: string; imageUrl: string }

export type FilmScene = {
  id: string
  mediaUrl: string
  mediaKind: 'image' | 'video' | 'quote'
  layout: FilmLayout
  eyebrow: string
  title: string
  caption: string
  verse: string
  reference: string
  duration: number | null
}

export type FieldKind = 'text' | 'textarea' | 'number' | 'select' | 'datetime'

export type FieldDef = {
  key: string
  label: string
  kind: FieldKind
  hint?: string
  placeholder?: string
  options?: { value: string; label: string }[]
  max?: number
}

export const FILM_LAYOUT_OPTIONS: { value: FilmLayout; label: string }[] = [
  { value: 'full', label: 'Full-screen photograph' },
  { value: 'polaroid', label: 'Polaroid print' },
  { value: 'strip', label: 'Film strip' },
  { value: 'collage', label: 'Photo collage' },
  { value: 'split', label: 'Split screen — photo & words' },
  { value: 'video', label: 'Video scene' },
  { value: 'quote', label: 'Full-screen quotation' },
]

export const BACKGROUND_OPTIONS: { value: SectionBackground; label: string }[] = [
  { value: 'base', label: 'Theme background' },
  { value: 'alt', label: 'Raised panel' },
  { value: 'paper', label: 'Stationery paper' },
  { value: 'accent', label: 'Accent colour' },
]

export const SECTION_ANIMATION_OPTIONS: { value: SectionAnimation; label: string }[] = [
  { value: 'rise', label: 'Rise up' },
  { value: 'fade', label: 'Fade in' },
  { value: 'zoom', label: 'Soft zoom' },
  { value: 'slide', label: 'Slide in' },
]

const VARIABLE_HINT = 'You can use {{preferred_name}}, {{recipient_name}}, {{occasion}}, {{sender}} and {{new_year_goal}}.'

export const SECTION_DEFS: Record<
  SectionType,
  {
    label: string
    description: string
    defaultTitle: string
    fields: FieldDef[]
    defaultConfig: SectionConfig
    defaultContent: (vars?: Partial<GiftVars>) => SectionContent
  }
> = {
  welcome: {
    label: 'Welcome screen',
    description: 'The first greeting inside the gift, personalized with the visitor’s name.',
    defaultTitle: 'Welcome',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'heading', label: 'Heading', kind: 'text', max: 120, hint: VARIABLE_HINT },
      { key: 'message', label: 'Welcome message', kind: 'textarea', max: 600, hint: VARIABLE_HINT },
      { key: 'namePrompt', label: 'Name prompt', kind: 'text', max: 90 },
      { key: 'namePlaceholder', label: 'Name placeholder', kind: 'text', max: 60 },
      { key: 'continueLabel', label: 'Button label', kind: 'text', max: 40 },
      { key: 'footnote', label: 'Footnote', kind: 'text', max: 140 },
    ],
    defaultConfig: { background: 'base', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'A gift for {{preferred_name}}',
      heading: 'Welcome, {{visitor_name}}.',
      message:
        'I made this little corner of the internet just for you, {{preferred_name}}. Take your time, wander through slowly, and know how much you are loved.',
      namePrompt: 'What should we call you?',
      namePlaceholder: 'Your first name',
      continueLabel: 'Open your gift',
      footnote: 'Made with love, just for you.',
    }),
  },
  letter: {
    label: 'Personal letter',
    description: 'A heartfelt letter presented as a paper card.',
    defaultTitle: 'A letter',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Salutation', kind: 'text', max: 120, hint: VARIABLE_HINT },
      { key: 'body', label: 'Letter', kind: 'textarea', max: 5000, hint: 'Blank lines create paragraphs.' },
      { key: 'signature', label: 'Signature', kind: 'textarea', max: 200 },
      { key: 'ps', label: 'Postscript (optional)', kind: 'textarea', max: 300 },
    ],
    defaultConfig: { background: 'base', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'A letter for you',
      title: 'Dear {{preferred_name}},',
      body:
        'I sat down to write this and realised how many small things I never say out loud.\n\nThank you for the way you listen, the way you make ordinary days feel lighter, and the way you show up for the people you love. You have a quiet kind of courage that makes everything around you steadier.\n\nWhatever this year brings, I hope you feel how deeply you are appreciated — today and always.',
      signature: 'With all my love,\n{{sender}}',
      ps: '',
    }),
  },
  gallery: {
    label: 'Photo gallery',
    description: 'Photographs from this experience’s private media library.',
    defaultTitle: 'Photographs',
    fields: [
      { key: 'title', label: 'Heading', kind: 'text', max: 120 },
      { key: 'subtitle', label: 'Subtitle', kind: 'textarea', max: 300 },
    ],
    defaultConfig: { background: 'base', animation: 'rise', layout: 'grid', mediaIds: null },
    defaultContent: () => ({
      title: 'Photographs worth keeping',
      subtitle: 'A few of my favourite moments, collected just for you.',
    }),
  },
  videos: {
    label: 'Video gallery',
    description: 'Videos from this experience’s private media library.',
    defaultTitle: 'Videos',
    fields: [
      { key: 'title', label: 'Heading', kind: 'text', max: 120 },
      { key: 'subtitle', label: 'Subtitle', kind: 'textarea', max: 300 },
    ],
    defaultConfig: { background: 'alt', animation: 'rise', layout: 'feature', mediaIds: null },
    defaultContent: () => ({
      title: 'Moments in motion',
      subtitle: 'Press play and step back into the moment.',
    }),
  },
  quiz: {
    label: 'Interactive quiz',
    description: 'A playful multiple-choice quiz with instant feedback and scores.',
    defaultTitle: 'Quiz',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'introTitle', label: 'Intro title', kind: 'text', max: 120, hint: VARIABLE_HINT },
      { key: 'introBody', label: 'Intro text', kind: 'textarea', max: 500 },
      { key: 'startLabel', label: 'Start button label', kind: 'text', max: 40 },
      { key: 'highTitle', label: 'Top score title', kind: 'text', max: 70 },
      { key: 'highBody', label: 'Top score message', kind: 'textarea', max: 300 },
      { key: 'midTitle', label: 'Middle score title', kind: 'text', max: 70 },
      { key: 'midBody', label: 'Middle score message', kind: 'textarea', max: 300 },
      { key: 'lowTitle', label: 'Thinking of you title', kind: 'text', max: 70 },
      { key: 'lowBody', label: 'Thinking of you message', kind: 'textarea', max: 300 },
    ],
    defaultConfig: { background: 'alt', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'A little quiz',
      introTitle: 'How well do you know your story, {{preferred_name}}?',
      introBody: 'A few light-hearted questions about the moments, people and little traditions that make you, you. No pressure — only smiles.',
      startLabel: 'Begin the quiz',
      highTitle: 'You know it by heart.',
      highBody: 'Every answer was right on the nose. Of course it was — {{preferred_name}}, you have always paid attention to the things that matter.',
      midTitle: 'Beautifully close.',
      midBody: 'You remembered the important parts, {{preferred_name}}. The rest is just another story to share.',
      lowTitle: 'Now you know a little more.',
      lowBody: 'Every answer you missed is a story someone would love to tell you again, {{preferred_name}}.',
    }),
  },
  riddles: {
    label: 'Riddles',
    description: 'Short riddles the visitor answers in their own words.',
    defaultTitle: 'Riddles',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'introTitle', label: 'Intro title', kind: 'text', max: 120, hint: VARIABLE_HINT },
      { key: 'introBody', label: 'Intro text', kind: 'textarea', max: 500 },
      { key: 'startLabel', label: 'Start button label', kind: 'text', max: 40 },
      { key: 'doneTitle', label: 'Finish title', kind: 'text', max: 80 },
      { key: 'doneBody', label: 'Finish message', kind: 'textarea', max: 400 },
    ],
    defaultConfig: { background: 'alt', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'Riddle me this',
      introTitle: 'A few riddles for you, {{preferred_name}}.',
      introBody: 'Read each riddle, type your answer and see how clever you are. Spelling does not count against you.',
      startLabel: 'Try the riddles',
      doneTitle: 'A fine riddle-solver.',
      doneBody: 'Clever and thoughtful — just like you, {{preferred_name}}.',
    }),
  },
  memories: {
    label: 'Personal memories',
    description: 'A timeline of shared moments, each with its own title and story.',
    defaultTitle: 'Memories',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Heading', kind: 'text', max: 120 },
      { key: 'subtitle', label: 'Subtitle', kind: 'textarea', max: 300 },
    ],
    defaultConfig: { background: 'base', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'Remember when',
      title: 'Moments I keep coming back to',
      subtitle: 'A handful of memories that still make me smile.',
      items: [],
    }),
  },
  poem: {
    label: 'Blessing poem',
    description: 'A poem or blessing set in display typography.',
    defaultTitle: 'Blessing',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Title', kind: 'text', max: 120 },
      { key: 'body', label: 'Poem', kind: 'textarea', max: 3000, hint: 'Blank lines create stanza breaks.' },
      { key: 'signature', label: 'Attribution', kind: 'text', max: 140 },
    ],
    defaultConfig: { background: 'base', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'A blessing',
      title: 'For {{preferred_name}}',
      body:
        'May your mornings arrive gently,\nand your evenings hold you softly.\n\nMay the work of your hands flourish,\nand the people you love stay close.\n\nMay you always find a reason to laugh,\na hand to hold in the dark,\nand a light that leads you home.',
      signature: '— {{sender}}',
    }),
  },
  prayer: {
    label: 'Prayer',
    description: 'A prayer or meditation with a quiet, centred layout.',
    defaultTitle: 'Prayer',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Title', kind: 'text', max: 120 },
      { key: 'body', label: 'Prayer', kind: 'textarea', max: 3000 },
      { key: 'closing', label: 'Closing word', kind: 'text', max: 60 },
    ],
    defaultConfig: { background: 'paper', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'A prayer',
      title: 'A prayer for {{preferred_name}}',
      body:
        'I pray that this year holds you gently.\n\nFor every worry you carry, may there be someone to help you set it down. For every hope you nurture, may it find good soil and room to grow.\n\nMay you be kept in health and peace, surrounded by people who see you and love what they see.',
      closing: 'Amen.',
    }),
  },
  verse: {
    label: 'Verse or quotation',
    description: 'A Bible verse or inspirational quotation with its reference.',
    defaultTitle: 'Verse',
    fields: [
      { key: 'reference', label: 'Reference or attribution', kind: 'text', max: 90 },
      { key: 'text', label: 'Verse or quotation', kind: 'textarea', max: 700 },
      { key: 'note', label: 'Personal note (optional)', kind: 'textarea', max: 400 },
    ],
    defaultConfig: { background: 'alt', animation: 'zoom' },
    defaultContent: () => ({
      reference: '1 Corinthians 13:13',
      text: 'And now these three remain: faith, hope and love. But the greatest of these is love.',
      note: 'Whatever changes, this does not change. Not ever.',
    }),
  },
  music: {
    label: 'Music player',
    description: 'A small player for the experience’s own music tracks.',
    defaultTitle: 'Music',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Heading', kind: 'text', max: 120 },
      { key: 'subtitle', label: 'Subtitle', kind: 'textarea', max: 300 },
    ],
    defaultConfig: { background: 'alt', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'The soundtrack',
      title: 'Songs I hear and think of you',
      subtitle: 'Press play and let the music carry the moment.',
    }),
  },
  countdown: {
    label: 'Countdown',
    description: 'A live countdown to a special date and time.',
    defaultTitle: 'Countdown',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Heading', kind: 'text', max: 120 },
      { key: 'subtitle', label: 'Subtitle', kind: 'textarea', max: 300 },
      { key: 'target', label: 'Target date & time', kind: 'datetime' },
      { key: 'finishedMessage', label: 'Message once the moment arrives', kind: 'textarea', max: 400 },
    ],
    defaultConfig: { background: 'accent', animation: 'zoom' },
    defaultContent: () => ({
      eyebrow: 'Counting down',
      title: 'Something wonderful is on its way',
      subtitle: 'This little gift was made for the moment it arrives.',
      target: '',
      finishedMessage: 'The day is finally here. Happy {{occasion}}!',
    }),
  },
  wishes: {
    label: 'Message wall',
    description: 'Visitors can leave a message that the host approves before it appears.',
    defaultTitle: 'Messages',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Form heading', kind: 'text', max: 120 },
      { key: 'subtitle', label: 'Form subtitle', kind: 'textarea', max: 300 },
      { key: 'nameLabel', label: 'Name label', kind: 'text', max: 50 },
      { key: 'messageLabel', label: 'Message label', kind: 'text', max: 50 },
      { key: 'placeholder', label: 'Message placeholder', kind: 'text', max: 140 },
      { key: 'submitLabel', label: 'Submit button label', kind: 'text', max: 40 },
      { key: 'pendingMessage', label: 'Thank-you message', kind: 'textarea', max: 240 },
      { key: 'wallTitle', label: 'Wall heading', kind: 'text', max: 100 },
      { key: 'emptyMessage', label: 'Empty wall message', kind: 'text', max: 180 },
    ],
    defaultConfig: { background: 'alt', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'Leave a little light',
      title: 'Leave a message for {{preferred_name}}',
      subtitle: 'Write a note of encouragement or a favourite memory. Once the host approves it, it will appear on the wall.',
      nameLabel: 'Your name',
      messageLabel: 'Your message',
      placeholder: 'Write something warm…',
      submitLabel: 'Send my message',
      pendingMessage: 'Thank you — your message is waiting for a nod from the host.',
      wallTitle: 'Messages on the wall',
      emptyMessage: 'The wall is waiting for its first note.',
    }),
  },
  film: {
    label: 'Cinematic film',
    description: 'A full-screen memory film with layouts, transitions and its own soundtrack.',
    defaultTitle: 'Memory film',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Film title', kind: 'text', max: 120 },
      { key: 'subtitle', label: 'Film subtitle', kind: 'textarea', max: 300 },
      { key: 'playLabel', label: 'Play button label', kind: 'text', max: 40 },
      { key: 'closingTitle', label: 'Closing title', kind: 'text', max: 120, hint: VARIABLE_HINT },
      { key: 'closingBody', label: 'Closing message', kind: 'textarea', max: 500 },
      { key: 'replayLabel', label: 'Replay label', kind: 'text', max: 40 },
    ],
    defaultConfig: { background: 'base', animation: 'rise', sceneDuration: 6, transition: 'fade', layout: 'full' },
    defaultContent: () => ({
      eyebrow: 'A memory film',
      title: 'Our story in motion',
      subtitle: 'A short film made from the moments we keep.',
      playLabel: 'Roll the film',
      closingTitle: 'Thank you, {{preferred_name}}.',
      closingBody: 'For every scene you have lived with us — and all the ones still to come.',
      replayLabel: 'Watch again',
      scenes: [],
    }),
  },
  closing: {
    label: 'Closing message',
    description: 'The final note and signature that closes the gift.',
    defaultTitle: 'Closing',
    fields: [
      { key: 'eyebrow', label: 'Eyebrow', kind: 'text', max: 80 },
      { key: 'title', label: 'Heading', kind: 'text', max: 120, hint: VARIABLE_HINT },
      { key: 'body', label: 'Closing message', kind: 'textarea', max: 900 },
      { key: 'signature', label: 'Signature', kind: 'textarea', max: 200 },
      { key: 'ps', label: 'Postscript (optional)', kind: 'textarea', max: 300 },
    ],
    defaultConfig: { background: 'base', animation: 'rise' },
    defaultContent: () => ({
      eyebrow: 'With all my heart',
      title: 'With love, always.',
      body: 'Thank you for being you, {{preferred_name}}. I hope this little gift made you smile and reminded you how much you matter.',
      signature: '{{sender}}',
      ps: '',
    }),
  },
}

export function defaultSectionContent(type: SectionType, vars?: Partial<GiftVars>): SectionContent {
  const raw = SECTION_DEFS[type].defaultContent(vars)
  return raw
}

export function defaultSectionConfig(type: SectionType): SectionConfig {
  return { ...SECTION_DEFS[type].defaultConfig }
}

export function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

export function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback
}

export function memoryItemsOf(content: SectionContent): MemoryItem[] {
  const raw = content.items
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item, index) => ({
      id: asString(item.id) || `memory-${index}`,
      title: asString(item.title),
      dateLabel: asString(item.dateLabel),
      text: asString(item.text),
      imageUrl: asString(item.imageUrl),
    }))
}

export function filmScenesOf(content: SectionContent): FilmScene[] {
  const raw = content.scenes
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item, index) => {
      const mediaUrl = asString(item.mediaUrl)
      const mediaKindRaw = asString(item.mediaKind, 'image')
      const mediaKind = mediaKindRaw === 'video' || mediaKindRaw === 'quote' ? mediaKindRaw : 'image'
      const layoutRaw = asString(item.layout, 'full')
      const layout = (FILM_LAYOUT_OPTIONS.some((option) => option.value === layoutRaw) ? layoutRaw : 'full') as FilmLayout
      const duration = typeof item.duration === 'number' && Number.isFinite(item.duration) ? item.duration : null
      return {
        id: asString(item.id) || `scene-${index}`,
        mediaUrl,
        mediaKind,
        layout,
        eyebrow: asString(item.eyebrow),
        title: asString(item.title),
        caption: asString(item.caption),
        verse: asString(item.verse),
        reference: asString(item.reference),
        duration,
      }
    })
}

/* -------------------------------------------------------------------------- */
/* Experience templates                                                        */
/* -------------------------------------------------------------------------- */

export type GiftTemplateId =
  | 'family-celebration'
  | 'friendship-memories'
  | 'birthday-surprise'
  | 'romantic-love-letter'
  | 'wedding-anniversary'
  | 'graduation-celebration'
  | 'christmas-blessing'
  | 'appreciation'
  | 'custom'

export type GiftQuestionSeed = {
  kind: 'quiz' | 'riddle'
  prompt: string
  options?: string[]
  correctIndex?: number
  correctAnswer?: string
  note?: string
}

export type GiftSectionSeed = {
  type: SectionType
  title: string
  content?: SectionContent
  config?: SectionConfig
}

export type GiftTemplate = {
  id: GiftTemplateId
  name: string
  tagline: string
  description: string
  occasion: string
  theme: ThemePresetId
  sections: GiftSectionSeed[]
  questions: GiftQuestionSeed[]
}

const QUESTION_BANK = {
  family: [
    {
      kind: 'quiz' as const,
      prompt: 'In the classic poem, what are the “visions of” that dance in children’s heads on Christmas Eve?',
      options: ['Sugarplums', 'Snowflakes', 'Candy canes', 'Gingerbread'],
      correctIndex: 0,
      note: 'Sugarplums — from Clement Clarke Moore’s 1823 poem, “A Visit from St. Nicholas.”',
    },
    {
      kind: 'quiz' as const,
      prompt: 'In Spain, how many grapes are traditionally eaten at midnight for good luck?',
      options: ['Seven', 'Twelve', 'Twenty-four', 'One'],
      correctIndex: 1,
      note: 'Twelve grapes — one for each stroke of the clock and each month of the year ahead.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'Which dish makes a family dinner officially “ours”?',
      options: ['Grandma’s cinnamon rolls', 'Dad’s slow-roasted specialty', 'The famous green bean casserole', 'All of the above — with seconds'],
      correctIndex: 3,
      note: 'All of the above. No one has ever been trusted with the recipe twice.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'Which phrase is guaranteed to be said before the first gift is opened?',
      options: ['“Breakfast first!”', '“Wait — let me find the camera.”', '“Nobody open anything yet!”', 'All of the above'],
      correctIndex: 3,
      note: 'All of the above — usually within the same thirty seconds.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'What do Danes traditionally jump off at midnight to “leap” into the new year?',
      options: ['A sofa', 'A chair', 'A doorstep', 'A boat'],
      correctIndex: 1,
      note: 'A chair! They also smash old plates on friends’ doorsteps for good luck.',
    },
  ],
  friendship: [
    {
      kind: 'quiz' as const,
      prompt: 'Which of these is our official snack?',
      options: ['The one we always share', 'The one we argue over', 'The one we eat in silence', 'All of the above — it depends on the day'],
      correctIndex: 3,
      note: 'All of the above. Somehow it always tastes better when split in two.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'What is the fastest way to cheer me up?',
      options: ['Food', 'A terrible joke', 'A voice note', 'Showing up'],
      correctIndex: 3,
      note: 'Showing up. It always is.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'Where would we go for a perfect, nowhere-to-be day?',
      options: ['A long walk', 'A long drive', 'A long lunch', 'Anywhere — together'],
      correctIndex: 3,
      note: 'Anywhere, as long as it is together.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'How long have we known each other?',
      options: ['Feels like yesterday', 'Feels like forever', 'Both at once', 'Longer than my memory'],
      correctIndex: 2,
      note: 'Both at once — the best friendships bend time.',
    },
    {
      kind: 'riddle' as const,
      prompt: 'The more you take, the more you leave behind. What are they?',
      correctAnswer: 'footsteps',
      note: 'Footsteps — every one of ours tells a story.',
    },
  ],
  birthday: [
    {
      kind: 'quiz' as const,
      prompt: 'What is the best thing about birthdays?',
      options: ['Cake', 'Presents', 'Being celebrated by the people you love', 'All of the above'],
      correctIndex: 3,
      note: 'All of the above — but mostly being celebrated.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'What would make your birthday perfect this year?',
      options: ['A quiet day', 'A loud party', 'An adventure', 'Exactly what you wished for'],
      correctIndex: 3,
      note: 'Whatever you chose is the right answer.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'What is one thing you should never forget on your birthday?',
      options: ['To make a wish', 'To wear something you love', 'To eat dessert first', 'All of the above'],
      correctIndex: 3,
      note: 'All of the above. Especially the wish.',
    },
    {
      kind: 'riddle' as const,
      prompt: 'I have hands but cannot wave, a face but cannot smile. I tell you when your day has come. What am I?',
      correctAnswer: 'clock',
      note: 'A clock — and today it is pointing straight at you.',
    },
    {
      kind: 'riddle' as const,
      prompt: 'What comes down but never goes up?',
      correctAnswer: 'rain',
      note: 'Rain — which also means: bring a coat and a good mood.',
    },
  ],
  christmas: [
    {
      kind: 'quiz' as const,
      prompt: 'Which plant is traditionally hung above a doorway at Christmas for a kiss?',
      options: ['Holly', 'Mistletoe', 'Rosemary', 'Poinsettia'],
      correctIndex: 1,
      note: 'Mistletoe — an old custom celebrating friendship and goodwill.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'Which country gave the world the Christmas tree tradition as we know it today?',
      options: ['Norway', 'Italy', 'Germany', 'Mexico'],
      correctIndex: 2,
      note: 'Germany — Prince Albert helped popularise the decorated tree in Britain.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'What is the name of the brightest star in Earth’s night sky?',
      options: ['Polaris', 'Vega', 'Betelgeuse', 'Sirius'],
      correctIndex: 3,
      note: 'Sirius, the Dog Star — brightest in the winter sky.',
    },
    {
      kind: 'quiz' as const,
      prompt: 'What should you leave out for a weary traveller on Christmas Eve?',
      options: ['Cookies and milk', 'Nothing — he is full', 'A carrot for the reindeer', 'Cookies, milk and a carrot'],
      correctIndex: 3,
      note: 'Cookies, milk and a carrot. The reindeer work hard too.',
    },
  ],
} satisfies Record<string, GiftQuestionSeed[]>

export const GIFT_TEMPLATES: GiftTemplate[] = [
  {
    id: 'family-celebration',
    name: 'Family Celebration',
    tagline: 'New Year · warmth · togetherness',
    description: 'A family-style journey: welcome, a merry family quiz, new year goals, a prayer, a memory film and a closing blessing.',
    occasion: 'New Year',
    theme: 'christmas-wonderland',
    sections: [
      { type: 'welcome', title: 'Welcome' },
      { type: 'quiz', title: 'Family quiz' },
      {
        type: 'memories',
        title: 'New Year goals',
        content: {
          eyebrow: 'Looking ahead',
          title: 'Our hopes for the year ahead',
          subtitle: 'Three little intentions we carry into the new year together.',
          items: [
            { id: 'goal-1', title: 'A shared goal', dateLabel: 'This year', text: '{{new_year_goal}}', imageUrl: '' },
            { id: 'goal-2', title: 'More slow Sundays', dateLabel: 'Every month', text: 'Longer breakfasts, fewer plans and nowhere urgent to be.', imageUrl: '' },
            { id: 'goal-3', title: 'More room at the table', dateLabel: 'Always', text: 'One more chair, one more cup, one more story to tell.', imageUrl: '' },
          ],
        },
      },
      {
        type: 'prayer',
        title: 'Family prayer',
        content: {
          eyebrow: 'A family prayer',
          title: 'A prayer for our home',
          body: 'For the year ahead, we ask for gentle days and grateful hearts.\n\nBless our table with laughter, our doorstep with welcome, and our family with patience for one another.\n\nKeep those far from us close in spirit, and help us notice the small, bright moments we would otherwise rush past.',
          closing: 'Amen.',
        },
      },
      { type: 'film', title: 'Memory film' },
      {
        type: 'poem',
        title: 'New Year blessing',
        content: {
          eyebrow: 'A blessing for the new year',
          title: 'For {{preferred_name}}, at the turning of the year',
          body: 'May this new year open for you like a door left warm and lit.\n\nMay you have laughter that surprises you,\nstrength that carries you,\nand people who remind you of who you truly are.\n\nWhatever the year holds, may it find you loved,\nand may you always know your way back to this table.',
          signature: '— {{sender}}',
        },
      },
      { type: 'closing', title: 'Closing message' },
    ],
    questions: QUESTION_BANK.family,
  },
  {
    id: 'friendship-memories',
    name: 'Friendship Memories',
    tagline: 'Your story · shared laughs · photographs',
    description: 'A cinematic look back: your story, a playful quiz, the photographs you share, a letter and a closing note.',
    occasion: 'Friendship',
    theme: 'cinematic-memories',
    sections: [
      { type: 'welcome', title: 'Welcome' },
      {
        type: 'memories',
        title: 'Our story',
        content: {
          eyebrow: 'Chapter one',
          title: 'How it all began',
          subtitle: 'A few of the moments that made us us.',
          items: [
            { id: 'story-1', title: 'The day we met', dateLabel: 'The beginning', text: 'We had no idea we were meeting a friend for life. Somehow it felt like we had always known each other.', imageUrl: '' },
            { id: 'story-2', title: 'The inside joke', dateLabel: 'Still funny', text: 'It makes no sense to anyone else, which is exactly why it still makes us laugh every single time.', imageUrl: '' },
            { id: 'story-3', title: 'The day you showed up', dateLabel: 'When it mattered', text: 'You didn’t have the right words, so you simply arrived. I have never forgotten that.', imageUrl: '' },
          ],
        },
      },
      { type: 'quiz', title: 'Funny questions', config: { background: 'alt', animation: 'rise' } },
      { type: 'gallery', title: 'Shared photographs' },
      {
        type: 'letter',
        title: 'A letter to you',
        content: {
          eyebrow: 'From me to you',
          title: 'Dear {{preferred_name}},',
          body: 'Friends like you do not come along often, and I do not tell you that nearly enough.\n\nThank you for the laughter that catches me off guard, for the honesty I can always count on, and for the way you make ordinary days feel like something worth remembering.\n\nHere is to all the stories we have already collected — and all the ones still waiting for us.',
          signature: 'Always,\n{{sender}}',
          ps: 'Save me a seat. I will always show up.',
        },
      },
      { type: 'riddles', title: 'A little puzzle' },
      { type: 'closing', title: 'Closing message' },
    ],
    questions: QUESTION_BANK.friendship,
  },
  {
    id: 'birthday-surprise',
    name: 'Birthday Surprise',
    tagline: 'Party energy · cake · celebration',
    description: 'A bright birthday journey: a welcome, a personal letter, a fun quiz, riddles, photos, a birthday video and a closing message.',
    occasion: 'Birthday',
    theme: 'midnight-celebration',
    sections: [
      { type: 'welcome', title: 'Happy birthday' },
      { type: 'letter', title: 'Birthday letter' },
      { type: 'quiz', title: 'Birthday quiz' },
      { type: 'riddles', title: 'Birthday riddles' },
      { type: 'gallery', title: 'Through the years' },
      { type: 'videos', title: 'Birthday video' },
      {
        type: 'closing',
        title: 'Make a wish',
        content: {
          eyebrow: 'Happiest of birthdays',
          title: 'Make a wish, {{preferred_name}}.',
          body: 'Today the whole world gets to celebrate the day you arrived — and I hope this year brings you every bit of joy you so freely give to the rest of us.\n\nEat the cake. Wear the crown. Make the wish.',
          signature: 'With so much love,\n{{sender}}',
          ps: 'Yes, I am singing too. No, you cannot stop me.',
        },
      },
    ],
    questions: QUESTION_BANK.birthday,
  },
  {
    id: 'romantic-love-letter',
    name: 'Romantic Love Letter',
    tagline: 'Poetry · petals · tender words',
    description: 'An intimate column: a welcome, a love letter, a poem, photographs of the two of you, your film and a closing note.',
    occasion: 'Anniversary',
    theme: 'romantic-burgundy',
    sections: [
      { type: 'welcome', title: 'Hello, my love' },
      {
        type: 'letter',
        title: 'Love letter',
        content: {
          eyebrow: 'A letter from my heart',
          title: 'My dearest {{preferred_name}},',
          body: 'There are a thousand ordinary things I love about you: the way you hum when you are happy, the way you listen with your whole face, the way your hand finds mine without either of us thinking about it.\n\nLoving you did not feel like a thunderbolt. It felt like coming home to a room I had somehow always known.\n\nThank you for choosing me, on the bright days and the heavy ones. I would choose you again, every time.',
          signature: 'Yours, completely,\n{{sender}}',
          ps: '',
        },
      },
      {
        type: 'poem',
        title: 'To you',
        content: {
          eyebrow: 'For you',
          title: 'You are the story I never tire of retelling',
          body: 'Your name is the best part of my vocabulary.\n\nYou are the breath before a good thing,\nthe warmth left on my shoulder after you leave,\nthe reason ordinary light looks golden.\n\nIf I had to do it all again,\nI would find you faster,\nhold you longer,\nand say I love you more often.',
          signature: '— {{sender}}',
        },
      },
      { type: 'gallery', title: 'Us, in pictures' },
      { type: 'film', title: 'Our film' },
      {
        type: 'closing',
        title: 'Always you',
        content: {
          eyebrow: 'Today and every day',
          title: 'I love you, {{preferred_name}}.',
          body: 'Whatever the years bring, I want to meet them with you — your hand in mine, your laugh in the room, our story still being written.',
          signature: '{{sender}}',
          ps: 'Read this one again whenever you need a reminder.',
        },
      },
    ],
    questions: [],
  },
  {
    id: 'wedding-anniversary',
    name: 'Wedding Anniversary',
    tagline: 'Elegant gold · milestones · memories',
    description: 'A golden anniversary celebration: welcome, the story of your beginning, a letter, photographs, a memory film and a final blessing.',
    occasion: 'Anniversary',
    theme: 'elegant-gold',
    sections: [
      { type: 'welcome', title: 'Happy anniversary' },
      {
        type: 'memories',
        title: 'The day it began',
        content: {
          eyebrow: 'How it started',
          title: 'A love story in chapters',
          subtitle: 'From “I do” to every day after.',
          items: [
            { id: 'anniv-1', title: 'The first hello', dateLabel: 'Where it began', text: 'A conversation that was supposed to last five minutes, and instead lasted until closing time.', imageUrl: '' },
            { id: 'anniv-2', title: 'The day you said yes', dateLabel: 'The promise', text: 'The whole world went quiet, and all I could hear was my own heart.', imageUrl: '' },
            { id: 'anniv-3', title: 'The wedding day', dateLabel: 'I do', text: 'Family, music, happy tears — and the two of us, beginning everything.', imageUrl: '' },
            { id: 'anniv-4', title: 'Every year since', dateLabel: 'Still choosing each other', text: 'In every season, in every ordinary Tuesday, the promise still holds.', imageUrl: '' },
          ],
        },
      },
      { type: 'letter', title: 'A letter' },
      { type: 'gallery', title: 'Our photographs' },
      { type: 'film', title: 'Our memory film' },
      {
        type: 'poem',
        title: 'An anniversary blessing',
        content: {
          eyebrow: 'For the years ahead',
          title: 'Still, and always',
          body: 'May you grow older together like old trees —\nroots deep, branches wide,\nstill holding on to the same ground.\n\nMay kindness stay the language of your home,\nand laughter the music of your table.\n\nMay you keep surprising each other with how much there is yet to discover.',
          signature: '— {{sender}}',
        },
      },
      { type: 'closing', title: 'Closing' },
    ],
    questions: [],
  },
  {
    id: 'graduation-celebration',
    name: 'Graduation Celebration',
    tagline: 'Congratulations · next chapter · quotes',
    description: 'A polished graduation tribute: welcome, letter, the road so far, photos, an encouraging verse and a closing toast.',
    occasion: 'Graduation',
    theme: 'minimalist-luxury',
    sections: [
      { type: 'welcome', title: 'Congratulations' },
      {
        type: 'letter',
        title: 'Congratulations letter',
        content: {
          eyebrow: 'A letter for your graduation',
          title: 'Dearest {{preferred_name}},',
          body: 'You did it. Not by luck, not by accident — but by showing up, again and again, on the days it was hard.\n\nWe saw the late nights, the quiet doubts and the courage it took to keep going. You should be so proud of the person this journey has shaped you into.\n\nThis degree is a milestone, not a finish line. The world has plenty left to learn from you.',
          signature: 'With pride and love,\n{{sender}}',
          ps: 'Now go celebrate. You have genuinely earned it.',
        },
      },
      {
        type: 'memories',
        title: 'The road so far',
        content: {
          eyebrow: 'Looking back',
          title: 'How you got here',
          subtitle: 'Every step says something about who you are.',
          items: [
            { id: 'grad-1', title: 'The first day', dateLabel: 'Chapter one', text: 'New campus, new faces, knots in your stomach — and you walked in anyway.', imageUrl: '' },
            { id: 'grad-2', title: 'The hard weeks', dateLabel: 'The middle', text: 'The deadlines and detours that nearly broke you, and the stubbornness that carried you through.', imageUrl: '' },
            { id: 'grad-3', title: 'The final submission', dateLabel: 'The last push', text: 'One click. One deep breath. And then the strange, wonderful quiet of being finished.', imageUrl: '' },
            { id: 'grad-4', title: 'Today', dateLabel: 'Graduation day', text: 'Cap, gown, photographs, and a future that just opened its doors a little wider.', imageUrl: '' },
          ],
        },
      },
      { type: 'gallery', title: 'Photographs' },
      {
        type: 'verse',
        title: 'For your next chapter',
        content: {
          reference: 'Jeremiah 29:11',
          text: 'For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, plans to give you hope and a future.',
          note: 'Whatever your next chapter holds, you walk into it prepared, capable and loved.',
        },
      },
      {
        type: 'closing',
        title: 'A toast to you',
        content: {
          eyebrow: 'To new beginnings',
          title: 'The best is yet to come.',
          body: 'Today is the beginning of everything else, {{preferred_name}}. Go gently, go boldly, and know that we are already so proud of you.',
          signature: 'Congratulations, always —\n{{sender}}',
          ps: 'Keep this one. And keep in touch.',
        },
      },
    ],
    questions: [],
  },
  {
    id: 'christmas-blessing',
    name: 'Christmas Blessing',
    tagline: 'Snow · carols · nativity verse',
    description: 'A warm Christmas greeting: welcome, a Christmas verse, festive trivia, photos, a blessing poem and a closing message.',
    occasion: 'Christmas',
    theme: 'christmas-wonderland',
    sections: [
      { type: 'welcome', title: 'Merry Christmas' },
      {
        type: 'verse',
        title: 'The Christmas promise',
        content: {
          reference: 'Luke 2:10–11',
          text: 'Do not be afraid. I bring you good news that will cause great joy for all the people. Today in the town of David a Saviour has been born to you; he is the Messiah, the Lord.',
          note: 'Glad tidings that still make the whole world shine.',
        },
      },
      { type: 'quiz', title: 'Christmas trivia' },
      { type: 'gallery', title: 'Christmas through the years' },
      {
        type: 'poem',
        title: 'A Christmas blessing',
        content: {
          eyebrow: 'A blessing for the season',
          title: 'For {{preferred_name}}, at Christmas',
          body: 'May your home be warm with light,\nyour table full of laughter,\nyour candles burn bright against the dark.\n\nMay the hope of Christmas find you,\nwherever you are,\nand make all things new.',
          signature: 'Merry Christmas,\n{{sender}}',
        },
      },
      { type: 'prayer', title: 'A Christmas prayer' },
      { type: 'closing', title: 'Closing' },
    ],
    questions: QUESTION_BANK.christmas,
  },
  {
    id: 'appreciation',
    name: 'Personalized Appreciation',
    tagline: 'Gratitude · soft pastels · thank you',
    description: 'A gentle thank-you: welcome, a letter of gratitude, treasured moments, photographs, a poem and a closing note.',
    occasion: 'Appreciation',
    theme: 'soft-pastel',
    sections: [
      { type: 'welcome', title: 'Thank you' },
      {
        type: 'letter',
        title: 'Thank-you letter',
        content: {
          eyebrow: 'A note of thanks',
          title: 'Dear {{preferred_name}},',
          body: 'I do not know if you realise how much of a difference you have made.\n\nThank you for your patience when I needed it, your generosity when I never asked for it, and your encouragement that always arrived exactly on time.\n\nThis is my small way of saying: I see you, I appreciate you, and I am grateful beyond words.',
          signature: 'With deep gratitude,\n{{sender}}',
          ps: 'You make the world feel kinder simply by being in it.',
        },
      },
      {
        type: 'memories',
        title: 'Moments I treasure',
        content: {
          eyebrow: 'Thank you for',
          title: 'Things I carry with me',
          subtitle: 'A few of the many gifts you have given me.',
          items: [
            { id: 'thanks-1', title: 'The encouragement', dateLabel: 'When I needed it', text: 'You believed in me before I did, and you kept saying so until I started to see it too.', imageUrl: '' },
            { id: 'thanks-2', title: 'The kindness', dateLabel: 'Quiet and constant', text: 'So many small acts that you probably forgot — and I still remember.', imageUrl: '' },
            { id: 'thanks-3', title: 'The laughter', dateLabel: 'Always', text: 'Thank you for making even the heaviest days lift a little.', imageUrl: '' },
          ],
        },
      },
      { type: 'gallery', title: 'Photographs of us' },
      {
        type: 'poem',
        title: 'A thank-you poem',
        content: {
          eyebrow: 'For you',
          title: 'Thank you, {{preferred_name}}',
          body: 'Some gifts are wrapped,\nand some arrive as people.\n\nYou are the kind that changes a life\nin quiet, unmistakable ways.\n\nThank you for being one of the good ones,\nand for making the world feel a little lighter.',
          signature: '— {{sender}}',
        },
      },
      { type: 'closing', title: 'With gratitude' },
    ],
    questions: [],
  },
  {
    id: 'custom',
    name: 'Custom Experience',
    tagline: 'Your own story · every section editable',
    description: 'A simple starting point: welcome, a personal letter and a closing message. Add, remove and rearrange any section you like.',
    occasion: 'Just Because',
    theme: 'elegant-gold',
    sections: [
      { type: 'welcome', title: 'Welcome' },
      { type: 'letter', title: 'A letter' },
      { type: 'closing', title: 'Closing message' },
    ],
    questions: [],
  },
]

export function templateById(id: string): GiftTemplate {
  return GIFT_TEMPLATES.find((template) => template.id === id) ?? GIFT_TEMPLATES[GIFT_TEMPLATES.length - 1]
}

/** Shared stock tracks that any gift can use as its welcome, film or background music. */
export const BUILT_IN_AUDIO: { url: string; name: string; note: string }[] = [
  { url: '/media/music/candlelight-overture.mp3', name: 'Candlelight Overture', note: 'Piano & celesta waltz' },
  { url: '/media/music/the-year-in-us.mp3', name: 'The Year in Us', note: 'Reflective piano & strings' },
]

export const STATUS_LABELS: Record<ExperienceStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
}

export const MUSIC_TYPE_LABELS: Record<MusicType, { label: string; description: string }> = {
  welcome: { label: 'Welcome music', description: 'Plays when the gift is opened and through the welcome.' },
  memory: { label: 'Memory film music', description: 'Plays while the cinematic film is running.' },
  background: { label: 'Background music', description: 'Carries the journey between the other moments.' },
}

export const SECTION_TYPE_ICON_HINT: Record<SectionType, string> = {
  welcome: 'sparkles',
  letter: 'mail',
  gallery: 'images',
  videos: 'clapperboard',
  quiz: 'list-checks',
  riddles: 'lightbulb',
  memories: 'book-open',
  poem: 'feather',
  prayer: 'sunrise',
  verse: 'book-marked',
  music: 'music',
  countdown: 'clock',
  wishes: 'message-circle',
  film: 'film',
  closing: 'heart',
}

export function occasionSlug(occasion: string): string {
  return occasion === 'Custom occasion' ? 'Custom' : occasion
}

export function mediaKindLabel(kind: MediaKind): string {
  return kind === 'image' ? 'Photo' : kind === 'video' ? 'Video' : 'Music'
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
