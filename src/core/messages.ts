const en = {
  'common.open': 'Open',
  'common.back': 'Back',
  'common.forward': 'Forward',
  'common.on': 'On',
  'common.off': 'Off',
  'common.email': 'Email',
}

export type MessageKey = keyof typeof en

const fr: Record<MessageKey, string> = {
  'common.open': 'Ouvrir',
  'common.back': 'Précédent',
  'common.forward': 'Suivant',
  'common.on': 'Activé',
  'common.off': 'Désactivé',
  'common.email': 'E-mail',
}

export const messages = { en, fr }
