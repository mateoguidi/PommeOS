const en = {
  'common.open': 'Open',
  'common.back': 'Back',
  'common.forward': 'Forward',
  'common.on': 'On',
  'common.off': 'Off',
  'common.email': 'Email',

  'about.location': 'Location',
  'about.skills': 'Skills',
  'about.contact': 'Contact Me…',
  'about.rights': '© {year} {name}. All rights reserved.',
}

export type MessageKey = keyof typeof en

const fr: Record<MessageKey, string> = {
  'common.open': 'Ouvrir',
  'common.back': 'Précédent',
  'common.forward': 'Suivant',
  'common.on': 'Activé',
  'common.off': 'Désactivé',
  'common.email': 'E-mail',

  'about.location': 'Localisation',
  'about.skills': 'Compétences',
  'about.contact': 'Me contacter…',
  'about.rights': '© {year} {name}. Tous droits réservés.',
}

export const messages = { en, fr }
