export type QuizCategory = {
  id: string
  kicker: string
  name: string
  description: string
}

export type SiteSettings = {
  brand: {
    name: string
    familyName: string
    occasion: string
    year: string
  }
  welcome: {
    eyebrow: string
    heading: string
    subtitle: string
    namePrompt: string
    namePlaceholder: string
    continueLabel: string
    soundNote: string
    footnote: string
  }
  narrative: {
    title: string
    body: string
    pullQuote: string
    signature: string
  }
  quizCopy: {
    eyebrow: string
    introTitle: string
    introBody: string
    startLabel: string
    categories: QuizCategory[]
    highTitle: string
    highBody: string
    midTitle: string
    midBody: string
    lowTitle: string
    lowBody: string
  }
  filmCopy: {
    eyebrow: string
    title: string
    subtitle: string
    meta: string
    playLabel: string
    sceneDuration: number
    closingEyebrow: string
    closingTitle: string
    closingBody: string
    replayLabel: string
    cardCta: string
  }
  cardCopy: {
    eyebrow: string
    envelopePrompt: string
    envelopeHint: string
    title: string
    message: string
    signature: string
    ps: string
    wishesTitle: string
    wishesSubtitle: string
    wishNameLabel: string
    wishMessageLabel: string
    wishPlaceholder: string
    wishSubmit: string
    wishPending: string
    wallTitle: string
    emptyWishes: string
    shareLabel: string
  }
  audio: {
    welcomeUrl: string
    welcomeTitle: string
    memoryUrl: string
    memoryTitle: string
  }
  seo: {
    title: string
    description: string
  }
}

export type QuizQuestion = {
  id: string
  category: string
  prompt: string
  options: string[]
  correctIndex: number
  note: string
  position: number
  active: boolean
}

export type MemoryScene = {
  id: string
  eyebrow: string
  title: string
  caption: string
  dateLabel: string
  location: string
  imageUrl: string
  position: number
  active: boolean
}

export type Wish = {
  id: string
  name: string
  message: string
  approved: boolean
  createdAt: string
}

export type MediaItem = {
  id: string
  filename: string
  url: string
  originalName: string
  mime: string
  size: number
  kind: 'image' | 'audio'
  createdAt: string
}

export type VisitorRecord = {
  id: string
  name: string
  quizScore: number | null
  quizTotal: number | null
  filmCompleted: boolean
  cardOpened: boolean
  createdAt: string
  lastSeenAt: string
}

export type TemplateVars = {
  name?: string
  family?: string
  year?: string
}

export function personalize(template: string, vars: TemplateVars): string {
  return template
    .replace(/\{name\}/gi, vars.name?.trim() || 'friend')
    .replace(/\{family\}/gi, vars.family?.trim() || 'our family')
    .replace(/\{year\}/gi, vars.year?.trim() || 'the new year')
}

export function initialsFor(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export const DEFAULT_SETTINGS: SiteSettings = {
  brand: {
    name: 'Everlight',
    familyName: 'The Morgan Family',
    occasion: "New Year's Eve",
    year: '2027',
  },
  welcome: {
    eyebrow: 'A family invitation',
    heading: 'Something Special Awaits You...',
    subtitle: 'A celebration of family, memories, love, gratitude and new beginnings.',
    namePrompt: 'What should we call you?',
    namePlaceholder: 'Your first name',
    continueLabel: 'Step inside',
    soundNote: 'Best experienced with sound on',
    footnote: 'Made with love, just for you.',
  },
  narrative: {
    title: 'Welcome, {name}.',
    body: '{name}, tonight is not just about welcoming another year. It is about celebrating the beautiful memories, blessings and people who make life special.',
    pullQuote: "Some people don't just enter our lives. They become the light by which we see everything else.",
    signature: '— {family}',
  },
  quizCopy: {
    eyebrow: 'Part One · The Merry Quiz',
    introTitle: 'A little merry mischief, {name}.',
    introBody:
      'Ten questions. Three chapters. One delightful trip through Christmas wonders, our family lore, and the traditions we carry into the new year.',
    startLabel: 'Begin the quiz',
    categories: [
      {
        id: 'christmas',
        kicker: 'Chapter One',
        name: 'Christmas & General Knowledge',
        description: 'Sleigh bells, star signs and a little festive trivia.',
      },
      {
        id: 'family',
        kicker: 'Chapter Two',
        name: 'Our Family Lore',
        description: 'The stories, quirks and legends that could only belong to us.',
      },
      {
        id: 'newyear',
        kicker: 'Chapter Three',
        name: 'New Year & Traditions',
        description: 'Midnight customs, lucky bites and the promise of a fresh page.',
      },
    ],
    highTitle: 'Keeper of the Flame',
    highBody: '{name}, you know us by heart. Every answer was a little love letter.',
    midTitle: 'Star Collector',
    midBody: 'Lovely work, {name}. You know the stories that matter — and the best ones are the ones we keep retelling.',
    lowTitle: 'Fresh Page',
    lowBody: 'Every family legend starts somewhere, {name}. Now you know a few more of ours.',
  },
  filmCopy: {
    eyebrow: 'Part Two · Our Memory Film',
    title: 'The Year in Us',
    subtitle: 'A short film about the little moments that made this year ours — and the people who made them matter.',
    meta: 'Starring {family} & everyone we love',
    playLabel: 'Roll the film',
    sceneDuration: 7,
    closingEyebrow: 'Until next year',
    closingTitle: "Here's to us, {name}.",
    closingBody: 'May the year ahead be gentler, brighter, and full of moments worth keeping.',
    replayLabel: 'Watch again',
    cardCta: 'Open your card',
  },
  cardCopy: {
    eyebrow: 'Part Three · A Note for You',
    envelopePrompt: 'A card is waiting, {name}.',
    envelopeHint: 'Press the seal to open it.',
    title: 'For you, {name}.',
    message:
      'Dear {name},\n\nAs one year folds into the next, we find ourselves thinking about the things that truly matter — and they all look a little like you.\n\nThank you for the laughter that fills a room, the quiet kindness you offer without being asked, and the way you make ordinary days feel like something worth remembering. Whatever this year held, you carried it with grace. Whatever comes next, you will not carry it alone.\n\nSo here is to you, {name}. To new adventures, second helpings, long embraces and a year that is as beautiful as the heart you bring to it.\n\nHappy New Year.',
    signature: 'With all our love,\nThe Morgan Family',
    ps: "P.S. Save a seat at the table — we're making more memories.",
    wishesTitle: 'Leave a little light',
    wishesSubtitle: 'Add a wish for the year ahead. Once the host approves it, it will appear on our family wish wall.',
    wishNameLabel: 'Your name',
    wishMessageLabel: 'Your wish',
    wishPlaceholder: 'May the new year bring...',
    wishSubmit: 'Send my wish',
    wishPending: 'Thank you. Your wish is waiting for a nod from the host.',
    wallTitle: 'Wishes for the year ahead',
    emptyWishes: 'The wish wall is waiting for its first note.',
    shareLabel: 'Share the celebration',
  },
  audio: {
    welcomeUrl: '/media/music/candlelight-overture.mp3',
    welcomeTitle: 'Candlelight Overture',
    memoryUrl: '/media/music/the-year-in-us.mp3',
    memoryTitle: 'The Year in Us',
  },
  seo: {
    title: 'Everlight — Something Special Awaits You',
    description: 'A celebration of family, memories, love, gratitude and new beginnings.',
  },
}

export const SEED_QUESTIONS: Omit<QuizQuestion, 'position'>[] = [
  {
    id: 'q-christmas-1',
    category: 'christmas',
    prompt: 'In the classic poem, what are the “visions of” that dance in children’s heads on Christmas Eve?',
    options: ['Sugarplums', 'Snowflakes', 'Candy canes', 'Gingerbread'],
    correctIndex: 0,
    note: 'Sugarplums! The phrase comes from Clement Clarke Moore’s 1823 poem, “A Visit from St. Nicholas.”',
    active: true,
  },
  {
    id: 'q-christmas-2',
    category: 'christmas',
    prompt: 'Which plant is traditionally hung above a doorway at Christmas for a kiss?',
    options: ['Holly', 'Mistletoe', 'Rosemary', 'Poinsettia'],
    correctIndex: 1,
    note: 'Mistletoe! The kissing tradition likely grew from older winter customs celebrating friendship and goodwill.',
    active: true,
  },
  {
    id: 'q-christmas-3',
    category: 'christmas',
    prompt: 'Which country gave the world the Christmas tree tradition as we know it today?',
    options: ['Norway', 'Italy', 'Germany', 'Mexico'],
    correctIndex: 2,
    note: 'Germany. Queen Victoria’s German-born husband, Prince Albert, helped popularize the decorated tree in Britain in the 1840s.',
    active: true,
  },
  {
    id: 'q-christmas-4',
    category: 'christmas',
    prompt: 'What is the name of the brightest star in Earth’s night sky?',
    options: ['Polaris', 'Vega', 'Betelgeuse', 'Sirius'],
    correctIndex: 3,
    note: 'Sirius, the Dog Star. It is nearly twice as massive as our Sun and shines brightest in the winter sky.',
    active: true,
  },
  {
    id: 'q-family-1',
    category: 'family',
    prompt: 'Who is always first to reach for the Christmas cookies in our house?',
    options: ['The kids', 'Dad', 'Grandma', 'Nobody — we are all innocent'],
    correctIndex: 0,
    note: 'The kids! Though the crumbs have never once led to a confession.',
    active: true,
  },
  {
    id: 'q-family-2',
    category: 'family',
    prompt: 'Which dish makes a family dinner officially “ours”?',
    options: ['Grandma’s cinnamon rolls', 'Dad’s slow-roasted specialty', 'The famous green bean casserole', 'Ordered-in pizza'],
    correctIndex: 0,
    note: 'Grandma’s cinnamon rolls. No one has ever been trusted with the recipe twice.',
    active: true,
  },
  {
    id: 'q-family-3',
    category: 'family',
    prompt: 'Which phrase is guaranteed to be said before the first gift is opened?',
    options: ['“Breakfast first!”', '“Wait — let me find the camera.”', '“Nobody open anything yet!”', 'All of the above'],
    correctIndex: 3,
    note: 'All of the above — usually within the same thirty seconds.',
    active: true,
  },
  {
    id: 'q-newyear-1',
    category: 'newyear',
    prompt: 'In Spain, how many grapes are traditionally eaten at midnight for good luck?',
    options: ['Seven', 'Twelve', 'Twenty-four', 'One'],
    correctIndex: 1,
    note: 'Twelve grapes — one for each stroke of the clock and each month of the year ahead.',
    active: true,
  },
  {
    id: 'q-newyear-2',
    category: 'newyear',
    prompt: 'What do Danes traditionally do at midnight to “leap” into the new year?',
    options: ['Stand on a chair', 'Jump off a chair', 'Break a plate', 'Wear yellow socks'],
    correctIndex: 1,
    note: 'They jump off a chair at midnight. They also smash old plates on friends’ doorsteps for good luck!',
    active: true,
  },
  {
    id: 'q-newyear-3',
    category: 'newyear',
    prompt: 'Which colour is traditionally worn on New Year’s Eve in Brazil for peace and good fortune?',
    options: ['White', 'Red', 'Green', 'Orange'],
    correctIndex: 0,
    note: 'White. Many people also wear yellow for prosperity and head to the beach to jump seven waves.',
    active: true,
  },
]

export const SEED_SCENES: Omit<MemoryScene, 'position'>[] = [
  {
    id: 'scene-table',
    eyebrow: 'The table',
    title: 'Every seat had a story',
    caption:
      'The clink of glasses, the passing of plates, the familiar voices rising above the music. Home has always been a table with room for one more.',
    dateLabel: 'December',
    location: 'At home',
    imageUrl: '/media/film/01-table.webp',
    active: true,
  },
  {
    id: 'scene-laughter',
    eyebrow: 'The laughter',
    title: 'A game we’ll never play the same way twice',
    caption: 'Somebody changed the rules. Somebody always does. And somehow, that was the best part.',
    dateLabel: 'Christmas Eve',
    location: 'The living room',
    imageUrl: '/media/film/02-laughter.webp',
    active: true,
  },
  {
    id: 'scene-kitchen',
    eyebrow: 'The kitchen',
    title: 'Flour on our sleeves',
    caption: 'Every recipe carried a little of the people who taught it to us. We measured by heart, and it was always enough.',
    dateLabel: 'A Sunday in winter',
    location: 'The kitchen',
    imageUrl: '/media/film/03-kitchen.webp',
    active: true,
  },
  {
    id: 'scene-walk',
    eyebrow: 'The walk',
    title: 'The long way home',
    caption: 'Cold hands, warm lantern light, and a path we have walked a hundred times — never quite like this.',
    dateLabel: 'Between the years',
    location: 'The pines',
    imageUrl: '/media/film/04-winter-walk.webp',
    active: true,
  },
  {
    id: 'scene-toast',
    eyebrow: 'The toast',
    title: 'Raise a glass to all of it',
    caption: 'For the year that shaped us, the ones who held us, and the mornings still waiting to surprise us.',
    dateLabel: "New Year's Eve",
    location: 'Around the table',
    imageUrl: '/media/film/05-toast.webp',
    active: true,
  },
  {
    id: 'scene-midnight',
    eyebrow: 'Midnight',
    title: 'Look up.',
    caption: 'For one bright moment, the whole sky seemed to say: the best is still ahead.',
    dateLabel: '12:00 a.m.',
    location: 'The porch',
    imageUrl: '/media/film/06-fireworks.webp',
    active: true,
  },
  {
    id: 'scene-morning',
    eyebrow: 'Morning',
    title: 'A new page, already warm',
    caption: "Coffee, sunlight on fresh snow, and a whole year stretched out in front of us. Let's make it a good one.",
    dateLabel: 'January 1',
    location: 'Wherever we are',
    imageUrl: '/media/film/07-morning.webp',
    active: true,
  },
]

export const SEED_WISHES: { name: string; message: string }[] = [
  {
    name: 'Eleanor M.',
    message: 'May our table always have one more chair, our kettle always have one more cup, and our family always find its way back to each other.',
  },
  {
    name: 'James M.',
    message: "To more slow Sundays, louder laughter, and adventures we haven't even imagined yet. Happy New Year, everyone.",
  },
  {
    name: 'Priya',
    message: 'Wishing everyone a year of good health, brave beginnings and second helpings.',
  },
  {
    name: 'Sofia',
    message: "Here's to the people who make ordinary days feel like celebrations. Love you all.",
  },
]

export const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const BUILT_IN_IMAGES: { url: string; name: string }[] = [
  { url: '/media/hero.webp', name: 'Invitation by candlelight' },
  { url: '/media/film/01-table.webp', name: 'Film — The table' },
  { url: '/media/film/02-laughter.webp', name: 'Film — The laughter' },
  { url: '/media/film/03-kitchen.webp', name: 'Film — The kitchen' },
  { url: '/media/film/04-winter-walk.webp', name: 'Film — The walk' },
  { url: '/media/film/05-toast.webp', name: 'Film — The toast' },
  { url: '/media/film/06-fireworks.webp', name: 'Film — Midnight' },
  { url: '/media/film/07-morning.webp', name: 'Film — Morning' },
]

export const BUILT_IN_AUDIO: { url: string; name: string; note: string }[] = [
  { url: '/media/music/candlelight-overture.mp3', name: 'Candlelight Overture', note: 'Piano & celesta waltz' },
  { url: '/media/music/the-year-in-us.mp3', name: 'The Year in Us', note: 'Reflective piano & strings' },
]
