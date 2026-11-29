import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useT } from '@/core/i18n'
import type { MessageKey } from '@/core/messages'
import { Glyph, type GlyphName } from '@/ui/Glyph'

interface Place {
  name: string
  detail?: string
  latitude: number
  longitude: number
  here?: boolean
}

const defaultPlace: Place = { name: 'Bordeaux', detail: 'France', latitude: 44.8378, longitude: -0.5792 }

const usePlace = create<{ place: Place; setPlace: (place: Place) => void }>()(
  persist((set) => ({ place: defaultPlace, setPlace: (place) => set({ place }) }), {
    name: 'pommeos:weather',
    version: 1,
  }),
)

const DAYS = 10

interface Forecast {
  current: {
    time: string
    temperature_2m: number
    apparent_temperature: number
    relative_humidity_2m: number
    dew_point_2m: number
    wind_speed_10m: number
    wind_gusts_10m: number
    wind_direction_10m: number
    pressure_msl: number
    visibility: number
    uv_index: number
    weather_code: number
    is_day: number
  }
  hourly: {
    time: string[]
    temperature_2m: number[]
    weather_code: number[]
    is_day: number[]
    precipitation_probability: number[]
  }
  daily: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    sunrise: string[]
    sunset: string[]
    precipitation_sum: number[]
    precipitation_probability_max: number[]
  }
}

async function fetchForecast(place: Place): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: [
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'dew_point_2m',
      'wind_speed_10m',
      'wind_gusts_10m',
      'wind_direction_10m',
      'pressure_msl',
      'visibility',
      'uv_index',
      'weather_code',
      'is_day',
    ].join(','),
    hourly: 'temperature_2m,weather_code,is_day,precipitation_probability',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: String(DAYS),
  })
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`)
  if (!response.ok) throw new Error(String(response.status))
  return response.json()
}

async function searchPlaces(name: string, language: string): Promise<Place[]> {
  const params = new URLSearchParams({ name, count: '6', language, format: 'json' })
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`)
  if (!response.ok) return []
  const data: {
    results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[]
  } = await response.json()
  return (data.results ?? []).map((r) => ({
    name: r.name,
    detail: [r.admin1, r.country].filter(Boolean).join(', '),
    latitude: r.latitude,
    longitude: r.longitude,
  }))
}

type Sky = 'clear' | 'cloudy' | 'rain' | 'snow' | 'storm' | 'fog'

function condition(code: number, day = true): { label: MessageKey; glyph: GlyphName; sky: Sky } {
  if (code === 0) return { label: 'weather.clear', glyph: day ? 'sun' : 'moon', sky: 'clear' }
  if (code <= 2) return { label: 'weather.partly', glyph: day ? 'cloudSun' : 'cloud', sky: 'clear' }
  if (code === 3) return { label: 'weather.cloudy', glyph: 'cloud', sky: 'cloudy' }
  if (code <= 48) return { label: 'weather.fog', glyph: 'fog', sky: 'fog' }
  if (code <= 57) return { label: 'weather.drizzle', glyph: 'rain', sky: 'rain' }
  if (code <= 67) return { label: 'weather.rain', glyph: 'rain', sky: 'rain' }
  if (code <= 77) return { label: 'weather.snow', glyph: 'snow', sky: 'snow' }
  if (code <= 82) return { label: 'weather.showers', glyph: 'rain', sky: 'rain' }
  if (code <= 86) return { label: 'weather.snow', glyph: 'snow', sky: 'snow' }
  return { label: 'weather.storm', glyph: 'storm', sky: 'storm' }
}

function backdrop(sky: Sky, time: 'day' | 'night' | 'golden'): { base: string; light: string } {
  if (time === 'golden')
    return {
      base: 'linear-gradient(180deg, #5b4b8a 0%, #c7708a 55%, #f3a76b 100%)',
      light: 'radial-gradient(circle at 50% 105%, rgb(255 200 120 / 0.6), transparent 55%)',
    }
  if (time === 'night')
    return {
      base:
        sky === 'clear'
          ? 'linear-gradient(180deg, #0a1430 0%, #1b2b55 60%, #2c3f70 100%)'
          : 'linear-gradient(180deg, #161b26 0%, #2a3140 100%)',
      light:
        sky === 'clear'
          ? 'radial-gradient(1px 1px at 12% 18%, #fff, transparent), radial-gradient(1px 1px at 72% 9%, #fff, transparent), radial-gradient(1.5px 1.5px at 38% 30%, #fff, transparent), radial-gradient(1px 1px at 88% 34%, #fff, transparent), radial-gradient(1px 1px at 55% 14%, #fff, transparent), radial-gradient(1px 1px at 22% 42%, #fff, transparent)'
          : 'none',
    }
  switch (sky) {
    case 'clear':
      return {
        base: 'linear-gradient(180deg, #2f7fe8 0%, #5aa5f5 55%, #9dcbff 100%)',
        light: 'radial-gradient(circle at 85% -5%, rgb(255 236 170 / 0.7), transparent 45%)',
      }
    case 'storm':
      return {
        base: 'linear-gradient(180deg, #2b2f3d 0%, #4a5064 100%)',
        light: 'radial-gradient(ellipse at 30% 0%, rgb(255 255 255 / 0.12), transparent 60%)',
      }
    case 'rain':
      return {
        base: 'linear-gradient(180deg, #4a5a70 0%, #7185a0 100%)',
        light: 'radial-gradient(ellipse at 30% 0%, rgb(255 255 255 / 0.18), transparent 60%)',
      }
    case 'snow':
      return {
        base: 'linear-gradient(180deg, #7b8fa8 0%, #c3d0de 100%)',
        light: 'radial-gradient(ellipse at 50% 0%, rgb(255 255 255 / 0.35), transparent 65%)',
      }
    default:
      return {
        base: 'linear-gradient(180deg, #5d7391 0%, #95a8bf 100%)',
        light: 'radial-gradient(ellipse at 25% 0%, rgb(255 255 255 / 0.25), transparent 60%)',
      }
  }
}

function tempColor(celsius: number): string {
  const stops: [number, [number, number, number]][] = [
    [-10, [94, 156, 255]],
    [0, [100, 210, 255]],
    [10, [140, 225, 140]],
    [18, [255, 214, 10]],
    [26, [255, 159, 10]],
    [35, [255, 69, 58]],
  ]
  const c = Math.min(Math.max(celsius, stops[0][0]), stops[stops.length - 1][0])
  const i = Math.max(
    0,
    stops.findIndex(([t]) => t >= c),
  )
  const [t1, a] = stops[Math.max(0, i - 1)]
  const [t2, b] = stops[i]
  const f = t2 === t1 ? 0 : (c - t1) / (t2 - t1)
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(' ')})`
}

const round = (n: number) => Math.round(n)
const at = (local: string) => new Date(local)

const card = 'rounded-2xl bg-black/15 p-3.5 ring-1 ring-white/10 ring-inset'

function CardTitle({ glyph, children }: { glyph: GlyphName; children: ReactNode }) {
  return (
    <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase opacity-70">
      <Glyph name={glyph} className="size-3.5" />
      {children}
    </h3>
  )
}

function Tile({
  glyph,
  title,
  value,
  caption,
  children,
}: {
  glyph: GlyphName
  title: string
  value: ReactNode
  caption?: string
  children?: ReactNode
}) {
  return (
    <section className={`${card} flex min-h-32 flex-col`}>
      <CardTitle glyph={glyph}>{title}</CardTitle>
      <div className="text-[28px] leading-tight font-medium">{value}</div>
      {children}
      {caption && <p className="mt-auto pt-2 text-[12px] leading-snug opacity-85">{caption}</p>}
    </section>
  )
}

const compassPoints = {
  en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  fr: ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'],
}

function Compass({ from, labels }: { from: number; labels: string[] }) {
  return (
    <svg viewBox="0 0 64 64" className="size-14 shrink-0" aria-hidden>
      <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />
      {[0, 2, 4, 6].map((i) => {
        const angle = (i * 45 * Math.PI) / 180
        return (
          <text
            key={i}
            x={32 + Math.sin(angle) * 20}
            y={32 - Math.cos(angle) * 20 + 3}
            textAnchor="middle"
            fontSize="8"
            fontWeight="600"
            fill="currentColor"
            opacity="0.7"
          >
            {labels[i]}
          </text>
        )
      })}
      <g transform={`rotate(${from + 180} 32 32)`}>
        <path d="M32 14v34" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="m26 20 6-7 6 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

export default function Weather() {
  const { t, language, locale } = useT()
  const { place, setPlace } = usePlace()
  const [forecast, setForecast] = useState<Forecast | null>(null)
  const [attempt, setAttempt] = useState(0)
  const request = `${place.latitude},${place.longitude},${attempt}`
  const [failedRequest, setFailedRequest] = useState<string | null>(null)
  const failed = failedRequest === request
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[] | null>(null)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    let alive = true
    fetchForecast(place)
      .then((f) => alive && setForecast(f))
      .catch(() => alive && setFailedRequest(request))
    return () => {
      alive = false
    }
  }, [place, request])

  const search = async (e: FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return
    setResults(await searchPlaces(query.trim(), language))
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        setResults(null)
        setPlace({ name: t('weather.myLocation'), latitude: coords.latitude, longitude: coords.longitude, here: true })
      },
      () => setLocating(false),
      { maximumAge: 600_000, timeout: 10_000 },
    )
  }

  const clock = (local: string) => at(local).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })
  const now = forecast?.current
  const day = now ? now.is_day === 1 : true
  const current = now ? condition(now.weather_code, day) : null

  const golden =
    !!forecast &&
    !!now &&
    [forecast.daily.sunrise[0], forecast.daily.sunset[0]].some(
      (event) => Math.abs(at(now.time).getTime() - at(event).getTime()) < 45 * 60_000,
    )
  const scene = backdrop(current?.sky ?? 'clear', golden ? 'golden' : day ? 'day' : 'night')

  type Slot = { kind: 'hour'; time: string; i: number } | { kind: 'sun'; time: string; rise: boolean }
  const slots: Slot[] = []
  if (forecast && now) {
    const start = Math.max(
      0,
      forecast.hourly.time.findIndex((h) => h.slice(0, 13) >= now.time.slice(0, 13)),
    )
    const events = forecast.daily.sunrise
      .slice(0, 2)
      .map((time) => ({ time, rise: true }))
      .concat(forecast.daily.sunset.slice(0, 2).map((time) => ({ time, rise: false })))
    forecast.hourly.time.slice(start, start + 24).forEach((time, n) => {
      slots.push({ kind: 'hour', time, i: start + n })
      for (const event of events) {
        if (event.time.slice(0, 13) === time.slice(0, 13) && event.time > now.time)
          slots.push({ kind: 'sun', ...event })
      }
    })
  }

  const rainAt = forecast
    ? slots.find((s) => s.kind === 'hour' && forecast.hourly.precipitation_probability[s.i] >= 50)
    : undefined
  const summary = rainAt ? t('weather.summaryRain', { time: clock(rainAt.time) }) : t('weather.summaryDry')

  const weekLow = forecast ? Math.min(...forecast.daily.temperature_2m_min) : 0
  const weekHigh = forecast ? Math.max(...forecast.daily.temperature_2m_max) : 1
  const span = weekHigh - weekLow || 1
  const position = (temp: number) => Math.min(100, Math.max(0, ((temp - weekLow) / span) * 100))

  const uvLabel = (uv: number): MessageKey =>
    uv < 3
      ? 'weather.uvLow'
      : uv < 6
        ? 'weather.uvModerate'
        : uv < 8
          ? 'weather.uvHigh'
          : uv < 11
            ? 'weather.uvVeryHigh'
            : 'weather.uvExtreme'
  const feels = now ? now.apparent_temperature - now.temperature_2m : 0
  const nextSun =
    forecast && now
      ? at(now.time) < at(forecast.daily.sunrise[0])
        ? { rise: true, time: forecast.daily.sunrise[0], other: forecast.daily.sunset[0] }
        : at(now.time) < at(forecast.daily.sunset[0])
          ? { rise: false, time: forecast.daily.sunset[0], other: forecast.daily.sunrise[1] }
          : { rise: true, time: forecast.daily.sunrise[1], other: forecast.daily.sunset[1] }
      : null
  const unit = (text: string) => <span className="ml-1 text-[13px] opacity-80">{text}</span>

  return (
    <div className="relative isolate h-full text-white" style={{ background: scene.base }}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ background: scene.light }} />
      <div className="@container h-full overflow-y-auto">
        <div className="sticky top-0 z-10 px-4 pt-3 pb-2">
          <form onSubmit={search} className="relative mx-auto flex max-w-3xl gap-2">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-black/20 px-3 py-2 ring-1 ring-white/15 ring-inset">
              <Glyph name="search" className="size-4 shrink-0 opacity-80" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  if (!e.target.value) setResults(null)
                }}
                placeholder={t('weather.search')}
                aria-label={t('weather.search')}
                className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-white/65"
              />
            </label>
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              aria-label={t('weather.useLocation')}
              title={t('weather.useLocation')}
              className={`grid size-10 shrink-0 place-items-center rounded-xl bg-black/20 ring-1 ring-white/15 transition-colors ring-inset hover:bg-black/30 disabled:opacity-50 ${
                locating ? 'animate-pulse' : ''
              }`}
            >
              <Glyph name="location" className="size-4" />
            </button>
            {results && (
              <ul className="absolute inset-x-0 top-full mt-2 max-h-72 overflow-y-auto rounded-2xl bg-[#1d2636]/95 p-1 shadow-[0_20px_50px_rgb(0_0_0/0.35)]">
                {results.length === 0 && (
                  <li className="px-3 py-2.5 text-[14px] opacity-80">{t('weather.noPlaces')}</li>
                )}
                {results.map((r) => (
                  <li key={`${r.latitude},${r.longitude}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setPlace(r)
                        setResults(null)
                        setQuery('')
                      }}
                      className="w-full rounded-xl px-3 py-2 text-left hover:bg-white/10"
                    >
                      <span className="block text-[15px] font-medium">{r.name}</span>
                      {r.detail && <span className="block text-[12px] opacity-70">{r.detail}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </form>
        </div>

        <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 pb-4">
          <header className="flex flex-col items-center pt-4 pb-6 text-center [text-shadow:0_1px_12px_rgb(0_0_0/0.2)]">
            <h2 className="flex items-center gap-1.5 text-[28px] leading-tight font-medium">
              {place.here && <Glyph name="location" className="size-4" />}
              {place.here ? t('weather.myLocation') : place.name}
            </h2>
            {forecast && now && current ? (
              <>
                <p className="ml-4 text-[96px] leading-none font-thin tracking-tight">{round(now.temperature_2m)}°</p>
                <p className="text-[19px] font-medium">{t(current.label)}</p>
                <p className="text-[17px] font-medium">
                  {t('weather.highLow', {
                    high: round(forecast.daily.temperature_2m_max[0]),
                    low: round(forecast.daily.temperature_2m_min[0]),
                  })}
                </p>
              </>
            ) : failed ? (
              <div className={`${card} mt-6 flex flex-col items-center gap-3 px-6`}>
                <Glyph name="cloud" className="size-8 opacity-80" />
                <p className="text-[15px]">{t('weather.failed')}</p>
                <button
                  type="button"
                  onClick={() => setAttempt((a) => a + 1)}
                  className="rounded-full bg-white/25 px-4 py-1.5 text-[14px] font-medium hover:bg-white/35"
                >
                  {t('weather.retry')}
                </button>
              </div>
            ) : (
              <div
                role="status"
                aria-label={t('weather.loading')}
                className="mt-2 flex animate-pulse flex-col items-center gap-2"
              >
                <span className="h-24 w-36 rounded-2xl bg-white/20" />
                <span className="h-4 w-28 rounded-full bg-white/20" />
                <span className="h-4 w-32 rounded-full bg-white/15" />
              </div>
            )}
          </header>

          {!forecast && !failed && (
            <div aria-hidden className="flex animate-pulse flex-col gap-3">
              <span className="h-36 rounded-2xl bg-white/15" />
              <span className="h-72 rounded-2xl bg-white/15" />
            </div>
          )}

          {forecast && now && (
            <>
              <section className={card} aria-label={t('weather.hourly')}>
                <p className="mb-3 border-b border-white/15 pb-3 text-[14px] leading-snug">{summary}</p>
                <ol className="-mx-1 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
                  {slots.map((slot, n) => {
                    if (slot.kind === 'sun') {
                      return (
                        <li
                          key={`sun-${slot.time}`}
                          className="flex w-16 shrink-0 flex-col items-center gap-1.5 text-[13px] font-medium"
                        >
                          <span>{clock(slot.time)}</span>
                          <span className="grid h-10 place-items-center">
                            <Glyph name={slot.rise ? 'sunrise' : 'sunset'} className="size-6 text-[#ffd36b]" />
                          </span>
                          <span className="text-[12px]">{slot.rise ? t('weather.sunrise') : t('weather.sunset')}</span>
                        </li>
                      )
                    }
                    const { i } = slot
                    const c = condition(forecast.hourly.weather_code[i], forecast.hourly.is_day[i] === 1)
                    const rain = forecast.hourly.precipitation_probability[i]
                    return (
                      <li
                        key={slot.time}
                        className="flex w-12 shrink-0 flex-col items-center gap-1.5 text-[14px] font-medium"
                      >
                        <span className="text-[13px]">
                          {n === 0 ? t('weather.now') : at(slot.time).toLocaleTimeString(locale, { hour: 'numeric' })}
                        </span>
                        <span className="flex h-10 flex-col items-center justify-center">
                          <Glyph name={c.glyph} className="size-6" />
                          {rain >= 20 && <span className="text-[11px] font-semibold text-[#7fd6ff]">{rain}%</span>}
                        </span>
                        <span>{round(forecast.hourly.temperature_2m[i])}°</span>
                      </li>
                    )
                  })}
                </ol>
              </section>

              <div className="grid gap-3 @2xl:grid-cols-[1.15fr_1fr]">
                <section className={card} aria-label={t('weather.daily')}>
                  <CardTitle glyph="calendar">{t('weather.daily')}</CardTitle>
                  <ol className="divide-y divide-white/15">
                    {forecast.daily.time.map((date, i) => {
                      const c = condition(forecast.daily.weather_code[i])
                      const low = forecast.daily.temperature_2m_min[i]
                      const high = forecast.daily.temperature_2m_max[i]
                      const rain = forecast.daily.precipitation_probability_max[i]
                      return (
                        <li
                          key={date}
                          className="grid grid-cols-[3.75rem_2.25rem_2.25rem_1fr_2.25rem] items-center gap-2 py-2.5 text-[15px]"
                        >
                          <span className="font-medium capitalize">
                            {i === 0
                              ? t('weather.today')
                              : at(`${date}T12:00`).toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')}
                          </span>
                          <span className="flex flex-col items-center">
                            <Glyph name={c.glyph} className="size-5" />
                            {rain >= 30 && (
                              <span className="text-[10px] leading-tight font-semibold text-[#7fd6ff]">{rain}%</span>
                            )}
                          </span>
                          <span className="text-right opacity-65">{round(low)}°</span>
                          <span className="relative h-1.5 rounded-full bg-black/25">
                            <span
                              className="absolute inset-y-0 rounded-full"
                              style={{
                                left: `${position(low)}%`,
                                right: `${100 - position(high)}%`,
                                background: `linear-gradient(90deg, ${tempColor(low)}, ${tempColor(high)})`,
                              }}
                            />
                            {i === 0 && (
                              <span
                                aria-hidden
                                className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-black/30"
                                style={{ left: `${position(now.temperature_2m)}%` }}
                              />
                            )}
                          </span>
                          <span className="font-medium">{round(high)}°</span>
                        </li>
                      )
                    })}
                  </ol>
                </section>

                <div className="grid grid-cols-2 content-start gap-3">
                  <Tile
                    glyph="thermometer"
                    title={t('weather.feelsLike')}
                    value={`${round(now.apparent_temperature)}°`}
                    caption={
                      feels <= -2
                        ? t('weather.feelsColder')
                        : feels >= 2
                          ? t('weather.feelsWarmer')
                          : t('weather.feelsSimilar')
                    }
                  />
                  <Tile
                    glyph="sun"
                    title={t('weather.uvIndex')}
                    value={round(now.uv_index)}
                    caption={t(uvLabel(now.uv_index))}
                  >
                    <span className="relative mt-2 h-1.5 rounded-full bg-gradient-to-r from-[#4cd964] via-[#ffcc00] via-60% to-[#af52de]">
                      <span
                        aria-hidden
                        className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-black/30"
                        style={{ left: `${Math.min(100, (now.uv_index / 11) * 100)}%` }}
                      />
                    </span>
                  </Tile>
                  <Tile
                    glyph="wind"
                    title={t('weather.wind')}
                    value={
                      <span className="flex items-center justify-between gap-1">
                        <span>
                          {round(now.wind_speed_10m)}
                          {unit('km/h')}
                        </span>
                        <Compass from={now.wind_direction_10m} labels={compassPoints[language]} />
                      </span>
                    }
                    caption={t('weather.gusts', { speed: round(now.wind_gusts_10m) })}
                  />
                  <Tile
                    glyph="drop"
                    title={t('weather.humidity')}
                    value={`${round(now.relative_humidity_2m)} %`}
                    caption={t('weather.dewPoint', { dew: round(now.dew_point_2m) })}
                  />
                  {nextSun && (
                    <Tile
                      glyph={nextSun.rise ? 'sunrise' : 'sunset'}
                      title={nextSun.rise ? t('weather.sunrise') : t('weather.sunset')}
                      value={clock(nextSun.time)}
                      caption={t(nextSun.rise ? 'weather.sunsetAt' : 'weather.sunriseAt', {
                        time: clock(nextSun.other),
                      })}
                    />
                  )}
                  <Tile
                    glyph="umbrella"
                    title={t('weather.precipitation')}
                    value={
                      <>
                        {forecast.daily.precipitation_sum[0].toLocaleString(locale, { maximumFractionDigits: 1 })}
                        {unit('mm')}
                      </>
                    }
                    caption={t('weather.precipChance', { chance: forecast.daily.precipitation_probability_max[0] })}
                  />
                  <Tile
                    glyph="gauge"
                    title={t('weather.pressure')}
                    value={
                      <>
                        {round(now.pressure_msl)}
                        {unit('hPa')}
                      </>
                    }
                  />
                  <Tile
                    glyph="fog"
                    title={t('weather.visibility')}
                    value={
                      <>
                        {round(now.visibility / 1000)}
                        {unit('km')}
                      </>
                    }
                  />
                </div>
              </div>
            </>
          )}

          <p className="pt-1 text-center text-[11px] opacity-70">
            {now && `${t('weather.updated', { time: clock(now.time) })} · `}
            <a href="https://open-meteo.com/" className="underline">
              {t('weather.source')}
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
