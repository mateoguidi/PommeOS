import { useEffect, useState } from 'react'

interface BatteryManager extends EventTarget {
  level: number
  charging: boolean
  chargingTime: number
  dischargingTime: number
}
export type BatteryInfo = Pick<BatteryManager, 'level' | 'charging' | 'chargingTime' | 'dischargingTime'>
const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManager> }

const batteryEvents = ['levelchange', 'chargingchange', 'chargingtimechange', 'dischargingtimechange']

export function useBattery(): BatteryInfo | 'unsupported' | null {
  const [info, setInfo] = useState<BatteryInfo | 'unsupported' | null>(() => (nav.getBattery ? null : 'unsupported'))
  useEffect(() => {
    if (!nav.getBattery) return
    let battery: BatteryManager | undefined
    let alive = true
    const read = () => {
      if (battery)
        setInfo({
          level: battery.level,
          charging: battery.charging,
          chargingTime: battery.chargingTime,
          dischargingTime: battery.dischargingTime,
        })
    }
    nav
      .getBattery()
      .then((b) => {
        if (!alive) return
        battery = b
        read()
        batteryEvents.forEach((name) => b.addEventListener(name, read))
      })
      .catch(() => alive && setInfo('unsupported'))
    return () => {
      alive = false
      batteryEvents.forEach((name) => battery?.removeEventListener(name, read))
    }
  }, [])
  return info
}
