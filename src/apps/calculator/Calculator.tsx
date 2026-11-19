import { useEffect, useState } from 'react'
import { useT } from '@/core/i18n'
import { playSound } from '@/core/sounds'

type Operator = '+' | '−' | '×' | '÷'

interface State {
  entry: string
  stored: number | null
  operator: Operator | null
  fresh: boolean
  error: boolean
}

const initial: State = { entry: '0', stored: null, operator: null, fresh: false, error: false }

function apply(a: number, b: number, op: Operator): number {
  switch (op) {
    case '+':
      return a + b
    case '−':
      return a - b
    case '×':
      return a * b
    case '÷':
      return b === 0 ? NaN : a / b
  }
}

const tidy = (n: number) => String(Number.parseFloat(n.toPrecision(12)))

function press(state: State, key: string): State {
  const s = state.error ? initial : state
  if (/^\d$/.test(key)) {
    if (s.fresh || s.entry === '0') return { ...s, entry: key, fresh: false }
    if (s.entry.replace(/[-.]/g, '').length >= 9) return s
    return { ...s, entry: s.entry + key }
  }
  switch (key) {
    case '.':
      if (s.fresh) return { ...s, entry: '0.', fresh: false }
      return s.entry.includes('.') ? s : { ...s, entry: `${s.entry}.` }
    case 'AC':
      return initial
    case 'C':
      return { ...s, entry: '0' }
    case '±':
      return { ...s, entry: s.entry.startsWith('-') ? s.entry.slice(1) : s.entry === '0' ? s.entry : `-${s.entry}` }
    case '%':
      return { ...s, entry: tidy(Number(s.entry) / 100) }
    case '⌫':
      return s.fresh ? s : { ...s, entry: s.entry.length > 1 && s.entry !== '-0' ? s.entry.slice(0, -1) : '0' }
    case '=': {
      if (s.operator === null || s.stored === null) return { ...s, fresh: true }
      const result = apply(s.stored, Number(s.entry), s.operator)
      if (!Number.isFinite(result)) return { ...initial, error: true }
      return { entry: tidy(result), stored: null, operator: null, fresh: true, error: false }
    }
    default: {
      const op = key as Operator
      if (s.operator && s.stored !== null && !s.fresh) {
        const result = apply(s.stored, Number(s.entry), s.operator)
        if (!Number.isFinite(result)) return { ...initial, error: true }
        return { entry: tidy(result), stored: result, operator: op, fresh: true, error: false }
      }
      return { ...s, stored: Number(s.entry), operator: op, fresh: true }
    }
  }
}

const keyMap: Record<string, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  x: '×',
  '/': '÷',
  Enter: '=',
  '=': '=',
  ',': '.',
  '.': '.',
  '%': '%',
  Escape: 'AC',
  Backspace: '⌫',
}

export default function Calculator() {
  const { t, language, locale } = useT()
  const [state, setState] = useState(initial)
  const [pressed, setPressed] = useState<string | null>(null)

  const hit = (key: string) => {
    setState((s) => {
      const next = press(s, key)
      if (next.error && !s.error) playSound('error')
      return next
    })
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (!(e.target as Element).closest?.('[data-calculator]')) return
      const key = /^\d$/.test(e.key) ? e.key : keyMap[e.key]
      if (!key) return
      e.preventDefault()
      hit(key)
      setPressed(key)
      window.setTimeout(() => setPressed((p) => (p === key ? null : p)), 120)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const [whole, fraction] = state.entry.split('.')
  const sign = whole.startsWith('-') ? '-' : ''
  const digits = Number(whole.replace('-', '')).toLocaleString(locale)
  const point = language === 'fr' ? ',' : '.'
  const shown = state.error ? t('calc.error') : `${sign}${digits}${fraction !== undefined ? point + fraction : ''}`
  const clearKey = state.entry !== '0' && !state.fresh ? 'C' : 'AC'

  const rows: { key: string; tone: 'fn' | 'num' | 'op'; wide?: boolean }[][] = [
    [
      { key: clearKey, tone: 'fn' },
      { key: '±', tone: 'fn' },
      { key: '%', tone: 'fn' },
      { key: '÷', tone: 'op' },
    ],
    [
      { key: '7', tone: 'num' },
      { key: '8', tone: 'num' },
      { key: '9', tone: 'num' },
      { key: '×', tone: 'op' },
    ],
    [
      { key: '4', tone: 'num' },
      { key: '5', tone: 'num' },
      { key: '6', tone: 'num' },
      { key: '−', tone: 'op' },
    ],
    [
      { key: '1', tone: 'num' },
      { key: '2', tone: 'num' },
      { key: '3', tone: 'num' },
      { key: '+', tone: 'op' },
    ],
    [
      { key: '0', tone: 'num', wide: true },
      { key: '.', tone: 'num' },
      { key: '=', tone: 'op' },
    ],
  ]
  const tones = {
    fn: 'bg-[#5c5c5e] text-white active:bg-[#8a8a8d]',
    num: 'bg-[#2c2c2e] text-white active:bg-[#636366]',
    op: 'bg-[#ff9f0a] text-white active:bg-[#ffc66d]',
  }

  const fontSize = `min(${Math.min(22, 160 / Math.max(shown.length, 1))}cqw, 4rem)`

  return (
    <div
      data-calculator
      tabIndex={-1}
      className="@container flex h-full flex-col bg-[#1c1c1e] px-3 pt-1 pb-3 text-white outline-none select-none"
    >
      <output
        aria-live="polite"
        aria-label={t('calc.result')}
        className="flex min-h-[26cqw] flex-1 items-end justify-end overflow-hidden px-1.5 pb-1 leading-none font-light whitespace-nowrap tabular-nums"
        style={{ fontSize }}
      >
        {shown}
      </output>
      <div className="grid shrink-0 grid-cols-4 gap-2.5">
        {rows.flat().map(({ key, tone, wide }) => {
          const active = tone === 'op' && key !== '=' && state.operator === key && state.fresh
          return (
            <button
              key={key}
              type="button"
              aria-label={key === '⌫' ? t('calc.delete') : key}
              onClick={() => hit(key)}
              className={`grid place-items-center rounded-full text-[min(9cqw,2rem)] transition-colors duration-100 ${
                wide ? 'col-span-2 justify-items-start pl-[8cqw]' : 'aspect-square'
              } ${active ? 'bg-white text-[#ff9f0a]' : tones[tone]} ${pressed === key ? 'brightness-150' : ''}`}
            >
              {key === '.' ? point : key}
            </button>
          )
        })}
      </div>
    </div>
  )
}
