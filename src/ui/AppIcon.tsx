import type { AppDefinition } from '@/core/apps/types'
import { useT } from '@/core/i18n'
import { useClock } from '@/core/useClock'
import { useEffect, useState, type Ref } from 'react'
import { Glyph } from './Glyph'

interface AppIconProps {
  app: AppDefinition
  size?: number
  className?: string
  ref?: Ref<HTMLSpanElement>
  fill?: number
}

const images = import.meta.glob<string>('../assets/app-icons/*.{png,svg,webp,jpg}', {
  eager: true,
  query: '?url',
  import: 'default',
})
const imageById: Record<string, string> = Object.fromEntries(
  Object.entries(images).map(([path, url]) => [
    path
      .split('/')
      .pop()!
      .replace(/\.[^.]+$/, ''),
    url,
  ]),
)

type Box = [number, number, number, number]

const SAMPLE = 128
const SOLID = 48
const boxes = new Map<string, Promise<Box>>()

function measure(url: string): Promise<Box> {
  let box = boxes.get(url)
  if (!box) {
    box = (async () => {
      const img = new Image()
      img.src = url
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = SAMPLE
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return [0, 0, 1, 1] as Box
      const fit = Math.min(SAMPLE / img.naturalWidth, SAMPLE / img.naturalHeight)
      const w = img.naturalWidth * fit
      const h = img.naturalHeight * fit
      ctx.drawImage(img, (SAMPLE - w) / 2, (SAMPLE - h) / 2, w, h)
      const { data } = ctx.getImageData(0, 0, SAMPLE, SAMPLE)
      let [x0, y0, x1, y1] = [SAMPLE, SAMPLE, -1, -1]
      for (let y = 0; y < SAMPLE; y++)
        for (let x = 0; x < SAMPLE; x++)
          if (data[(y * SAMPLE + x) * 4 + 3] >= SOLID) {
            if (x < x0) x0 = x
            if (y < y0) y0 = y
            if (x > x1) x1 = x
            if (y > y1) y1 = y
          }
      return x1 < 0 ? ([0, 0, 1, 1] as Box) : ([x0 / SAMPLE, y0 / SAMPLE, (x1 + 1) / SAMPLE, (y1 + 1) / SAMPLE] as Box)
    })().catch(() => [0, 0, 1, 1] as Box)
    boxes.set(url, box)
  }
  return box
}

Object.values(imageById).forEach(measure)

function ImageIcon({ url, fill }: { url: string; fill: number }) {
  const [box, setBox] = useState<Box | null>(null)
  useEffect(() => {
    let alive = true
    measure(url).then((b) => alive && setBox(b))
    return () => {
      alive = false
    }
  }, [url])

  const transform = box
    ? `scale(${fill / Math.max(box[2] - box[0], box[3] - box[1])}) translate(${(0.5 - (box[0] + box[2]) / 2) * 100}%, ${(0.5 - (box[1] + box[3]) / 2) * 100}%)`
    : undefined
  return (
    <img
      src={url}
      alt=""
      draggable={false}
      className={`block size-full object-contain ${box ? '' : 'invisible'}`}
      style={{ transform }}
    />
  )
}

function CalendarFace() {
  const now = useClock(60_000)
  const { locale } = useT()
  const weekday = now.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '').toUpperCase()
  return (
    <svg viewBox="0 0 100 100" className="size-full">
      <text x="50" y="31" textAnchor="middle" fontSize="19" fontWeight="600" fill="#ff3b30">
        {weekday}
      </text>
      <text x="50" y="80" textAnchor="middle" fontSize="50" fontWeight="300" fill="#1d1d1f">
        {now.getDate()}
      </text>
    </svg>
  )
}

export function AppIcon({ app, size, className = '', ref, fill = 0.8 }: AppIconProps) {
  const image = imageById[app.id]
  if (image) {
    return (
      <span
        ref={ref}
        aria-hidden
        className={`inline-block shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <ImageIcon url={image} fill={fill} />
      </span>
    )
  }

  return (
    <span
      ref={ref}
      aria-hidden
      className={`inline-grid shrink-0 place-items-center ${className}`}
      style={{ width: size, height: size }}
    >
      <span
        className="grid place-items-center rounded-[22.5%] text-white shadow-[0_1px_3px_rgb(0_0_0/0.25)]"
        style={{
          width: `${fill * 100}%`,
          height: `${fill * 100}%`,
          background: app.icon.background,
          color: app.icon.color,
        }}
      >
        {app.id === 'calendar' ? <CalendarFace /> : <Glyph name={app.icon.glyph} className="size-[55%]" />}
      </span>
    </span>
  )
}
