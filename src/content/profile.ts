import type { Localized } from '@/core/i18n'
import type { Language } from '@/core/types'

export const profile = {
  name: 'Mateo Guidi',
  avatarUrl: 'https://avatars.githubusercontent.com/u/125913863?s=256' as string | null,
  role: {
    en: 'Computer Science Student & Junior Developer',
    fr: 'Étudiant en informatique et développeur junior',
  } as Localized,
  location: 'France',
  birthDate: '2005-03-29' as string | null,
  bio: {
    en: "I'm a {age}computer science student at Bordeaux University, passionate about coding video games and websites. Outside of code, I compose music and edit videos.",
    fr: 'Étudiant en informatique{age} à l’Université de Bordeaux, je suis passionné par la création de jeux vidéo et de sites web. En dehors du code, je compose de la musique et je fais du montage vidéo.',
  } as Localized,
  email: 'contact@mateoguidi.fr',
  resumeUrl: {
    en: 'https://mateoguidi.fr/docs/cv-en.pdf',
    fr: 'https://mateoguidi.fr/docs/cv-fr.pdf',
  } as Localized,
  skills: ['TypeScript', 'React', 'Node.js', 'Python', 'C++', 'C#', 'Unity', 'Java'],
  links: {
    portfolio: 'https://mateoguidi.fr/',
    github: 'https://github.com/mateoguidi',
    linkedin: 'https://www.linkedin.com/in/mateoguidi/',
  },
} as const

function ageAt(birthDate: string, now: Date): number {
  const [year, month, day] = birthDate.split('-').map(Number)
  const hadBirthday = now.getMonth() + 1 > month || (now.getMonth() + 1 === month && now.getDate() >= day)
  return now.getFullYear() - year - (hadBirthday ? 0 : 1)
}

const agePhrase: Record<Language, (age: number) => string> = {
  en: (age) => `${age}-year-old `,
  fr: (age) => ` de ${age} ans`,
}

export function bioAt(now: Date, language: Language): string {
  const bio = typeof profile.bio === 'string' ? profile.bio : profile.bio[language]
  const age = profile.birthDate ? agePhrase[language](ageAt(profile.birthDate, now)) : ''
  return bio.replace('{age}', age)
}
