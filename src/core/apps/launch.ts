import type { AppId } from './registry'

type Launcher = (id: AppId) => void
let launcher: Launcher = () => {}

export function setAppLauncher(next: Launcher) {
  launcher = next
  return () => {
    if (launcher === next) launcher = () => {}
  }
}

export function launchApp(id: AppId) {
  launcher(id)
}
