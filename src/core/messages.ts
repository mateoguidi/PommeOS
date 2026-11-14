const en = {
  'common.open': 'Open',
  'common.back': 'Back',
  'common.forward': 'Forward',
  'common.on': 'On',
  'common.off': 'Off',
  'common.email': 'Email',

  'menu.bar': 'Menu bar',
  'menu.site': 'Site menu',
  'menu.desktop': 'Desktop',
  'menu.aboutSite': 'About This Site',
  'menu.tileLeft': 'Tile Window to Left of Screen',
  'menu.tileRight': 'Tile Window to Right of Screen',
  'menu.missionControl': 'Mission Control',
  'menu.hideApp': 'Hide {app}',
  'menu.quitApp': 'Quit {app}',
  'menu.file': 'File',
  'menu.closeWindow': 'Close Window',
  'menu.view': 'View',
  'menu.enterFullScreen': 'Enter Full Screen',
  'menu.exitFullScreen': 'Exit Full Screen',
  'menu.window': 'Window',
  'menu.minimize': 'Minimize',
  'menu.zoom': 'Zoom',
  'menu.bringAllToFront': 'Bring All to Front',

  'window.close': 'Close',
  'window.minimize': 'Minimize',
  'window.zoom': 'Zoom',
  'window.restore': 'Restore',

  'about.location': 'Location',
  'about.skills': 'Skills',
  'about.contact': 'Contact Me…',
  'about.rights': '© {year} {name}. All rights reserved.',

  'settings.appearance': 'Appearance',
  'settings.wallpaper': 'Wallpaper',
  'settings.interface': 'Interface',
  'settings.language': 'Language',
  'settings.auto': 'Auto',
  'settings.light': 'Light',
  'settings.dark': 'Dark',

  'settings.sounds': 'Sound effects',
}

export type MessageKey = keyof typeof en

const fr: Record<MessageKey, string> = {
  'common.open': 'Ouvrir',
  'common.back': 'Précédent',
  'common.forward': 'Suivant',
  'common.on': 'Activé',
  'common.off': 'Désactivé',
  'common.email': 'E-mail',

  'menu.bar': 'Barre des menus',
  'menu.site': 'Menu du site',
  'menu.desktop': 'Bureau',
  'menu.aboutSite': 'À propos de ce site',
  'menu.tileLeft': 'Placer la fenêtre à gauche de l’écran',
  'menu.tileRight': 'Placer la fenêtre à droite de l’écran',
  'menu.missionControl': 'Mission Control',
  'menu.hideApp': 'Masquer {app}',
  'menu.quitApp': 'Quitter {app}',
  'menu.file': 'Fichier',
  'menu.closeWindow': 'Fermer la fenêtre',
  'menu.view': 'Présentation',
  'menu.enterFullScreen': 'Passer en plein écran',
  'menu.exitFullScreen': 'Quitter le plein écran',
  'menu.window': 'Fenêtre',
  'menu.minimize': 'Placer dans le Dock',
  'menu.zoom': 'Réduire/agrandir',
  'menu.bringAllToFront': 'Tout ramener au premier plan',

  'window.close': 'Fermer',
  'window.minimize': 'Réduire',
  'window.zoom': 'Agrandir',
  'window.restore': 'Restaurer',

  'about.location': 'Localisation',
  'about.skills': 'Compétences',
  'about.contact': 'Me contacter…',
  'about.rights': '© {year} {name}. Tous droits réservés.',

  'settings.appearance': 'Apparence',
  'settings.wallpaper': 'Fond d’écran',
  'settings.interface': 'Interface',
  'settings.language': 'Langue',
  'settings.auto': 'Auto',
  'settings.light': 'Clair',
  'settings.dark': 'Sombre',

  'settings.sounds': 'Effets sonores',
}

export const messages = { en, fr }
