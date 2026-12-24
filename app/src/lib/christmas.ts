import type { Article } from './api'

// Christmas 2026: an article at the head of the blog, and a greeting that opens
// for each visitor (ChristmasGreeting.vue). Both show the agency's own poster.

/** The greeting stops by itself after 31 December, in the visitor's own time. */
const GREETING_END = new Date(2027, 0, 1)

export function isChristmasGreetingOn(now: Date): boolean {
  return now < GREETING_END
}

const GREETED_KEY = 'nova:christmas-greeted'

/**
 * Whether this visitor is still to be greeted: in season, once per visit. Not in an
 * automated browser: the prerenderer would write the greeting into every page.
 */
export function isChristmasGreetingDue(): boolean {
  return isChristmasGreetingOn(new Date()) && !navigator.webdriver && !hasBeenGreeted()
}

export function rememberChristmasGreeting(): void {
  try {
    sessionStorage.setItem(GREETED_KEY, '1')
  } catch {
    // Storage refused (private mode): the greeting shows again after a reload.
  }
}

function hasBeenGreeted(): boolean {
  try {
    return sessionStorage.getItem(GREETED_KEY) !== null
  } catch {
    return false
  }
}

/** The poster in the greeting: a light file, since every visitor loads it. */
export const CHRISTMAS_POSTER = '/assets/blog/joyeux-noel-2026-900.webp'

export const CHRISTMAS_ARTICLE: Article = {
  id: -200,
  slug: 'joyeux-noel-2026',
  title: "Joyeux Noël : la hotte est pleine d'idées",
  category: "Vie de l'agence",
  date: '24 déc. 2026',
  cover_image: '/assets/blog/joyeux-noel-2026.jpg?ar=1410-2000',
  excerpt:
    "Cette année, notre mascotte a enfilé le costume rouge. Et ce qui dépasse de sa hotte n'a rien d'un jouet : c'est de quoi donner vie à vos idées.",
  body: [
    "Regardez bien : Photoshop, Illustrator, Figma, After Effects, un peu de code… Voilà ce qu'elle transporte. Les outils avec lesquels, toute l'année, nous dessinons vos logos, composons vos affiches, montons vos vidéos et construisons vos sites.",
    "Mais le plus précieux n'est pas dans la hotte. C'est la confiance que vous nous faites quand vous arrivez avec une idée, une envie, parfois juste un croquis au dos d'une enveloppe. Chaque projet commence là, et c'est ce que nous préférons dans ce métier.",
    'Alors, pour Noël, posez vos écrans un moment. Les plus belles images de ces fêtes ne seront ni imprimées ni publiées : ce sont celles que vous allez vivre avec ceux que vous aimez.',
    "Toute l'équipe Nova Graphik Visu vous souhaite un Noël rempli de joie, de lumière et de moments partagés.",
  ].join('\n\n'),
  position: 0,
  visible: 1,
  i18n: {
    en: {
      title: 'Merry Christmas: a sack full of ideas',
      category: 'Agency life',
      date: 'Dec. 24, 2026',
      excerpt:
        "This year, our mascot has put on the red suit. And what's sticking out of the sack isn't toys: it's everything it takes to bring your ideas to life.",
      body: [
        "Take a closer look: Photoshop, Illustrator, Figma, After Effects, a bit of code… That's the load it's carrying. The tools we use all year round to draw your logos, lay out your posters, edit your videos and build your websites.",
        "But the most precious thing isn't in the sack. It's the trust you place in us when you come along with an idea, a wish, sometimes just a sketch on the back of an envelope. Every project starts there, and it's our favorite part of the job.",
        "So, for Christmas, put your screens down for a while. The most beautiful pictures of the season won't be printed or published: they're the moments you're about to share with the people you love.",
        'The whole Nova Graphik Visu team wishes you a Christmas filled with joy, light and shared moments.',
      ].join('\n\n'),
    },
  },
}
