import type { Localized } from '@/core/i18n'

export interface Project {
  id: string
  title: string
  summary: Localized
  year: number
  tags: Localized[]
  url?: string
  repo?: string
  images?: string[]
}

export const projects: Project[] = [
  {
    id: 'pommeos',
    title: 'PommeOS',
    summary: {
      en: 'This site: macOS on computers and iOS on phones, rebuilt in the browser.',
      fr: 'Ce site : macOS sur ordinateur et iOS sur téléphone, recréés dans le navigateur.',
    },
    year: 2026,
    tags: ['React', 'TypeScript', 'Tailwind'],
    repo: 'https://github.com/mateoguidi/PommeOS',
  },
  {
    id: 'sentiero',
    title: 'Sentiero',
    summary: {
      en: 'An interactive app that demonstrates pathfinding algorithms on a 2D grid.',
      fr: 'Une application interactive qui illustre des algorithmes de recherche de chemin sur une grille 2D.',
    },
    year: 2026,
    tags: ['Python', 'Pygame', { en: 'Algorithms', fr: 'Algorithmes' }],
    repo: 'https://github.com/mateoguidi/Sentiero',
    images: ['https://raw.githubusercontent.com/mateoguidi/Sentiero/HEAD/screenshot.png'],
  },
  {
    id: 'rumore',
    title: 'Rumore',
    summary: {
      en: 'A graphical representation of meshes generated with Perlin noise.',
      fr: 'Une représentation graphique de maillages générés avec du bruit de Perlin.',
    },
    year: 2026,
    tags: ['C++', 'OpenGL', { en: 'Procedural generation', fr: 'Génération procédurale' }],
    repo: 'https://github.com/mateoguidi/Rumore',
    images: ['https://raw.githubusercontent.com/mateoguidi/Rumore/HEAD/screenshot.png'],
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    summary: {
      en: 'A sudoku website with multiple options.',
      fr: 'Un site de sudoku avec plusieurs options.',
    },
    year: 2026,
    tags: ['TypeScript', 'React', 'Tailwind', 'Vite'],
    url: 'https://sudoku.mateoguidi.fr/',
    repo: 'https://github.com/mateoguidi/Sudoku',
    images: ['https://raw.githubusercontent.com/mateoguidi/Sudoku/HEAD/screenshot.png'],
  },
  {
    id: 'gdmc',
    title: 'GDMC',
    summary: {
      en: 'An AI-driven challenge centered on Minecraft settlements.',
      fr: 'Un défi autour des colonies Minecraft piloté par l’IA.',
    },
    year: 2025,
    tags: ['Python', 'Docker', { en: 'Procedural generation', fr: 'Génération procédurale' }],
    repo: 'https://github.com/Xabi08YT/GDMC2025-MX',
  },
  {
    id: 'serpentini',
    title: 'Serpentini',
    summary: {
      en: 'A snake game made in Unity and C#.',
      fr: 'Un jeu du serpent réalisé avec Unity et C#.',
    },
    year: 2025,
    tags: ['Unity', 'C#', { en: 'Game', fr: 'Jeu' }],
    url: 'https://serpentini.mateoguidi.fr/',
    repo: 'https://github.com/mateoguidi/Serpentini',
    images: ['https://raw.githubusercontent.com/mateoguidi/Serpentini/HEAD/screenshot.png'],
  },
  {
    id: 'portfolio',
    title: 'Portfolio',
    summary: {
      en: 'My personal portfolio website.',
      fr: 'Mon site portfolio personnel.',
    },
    year: 2023,
    tags: ['Next.js', 'React', 'TypeScript'],
    url: 'https://mateoguidi.fr/',
    repo: 'https://github.com/mateoguidi/Portfolio',
  },
  {
    id: 'charisme',
    title: 'Charisme',
    summary: {
      en: 'A Discord bot that adds fun and useful commands to your server.',
      fr: 'Un bot Discord qui ajoute des commandes amusantes et utiles à votre serveur.',
    },
    year: 2024,
    tags: ['JavaScript', 'Node.js', 'discord.js'],
    repo: 'https://github.com/mateoguidi/Charisme',
  },
  {
    id: 'simplermc',
    title: 'SimplerMC',
    summary: {
      en: 'A Minecraft plugin to make your server better.',
      fr: 'Un plugin Minecraft pour améliorer votre serveur.',
    },
    year: 2024,
    tags: ['Java', 'Spigot', 'Minecraft'],
    repo: 'https://github.com/mateoguidi/SimplerMC',
  },
]
