import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { STRINGS, type Key, type Lang } from './strings'

type Ctx = {
  lang: Lang
  setLang: (l: Lang) => void
  t: (k: Key, vars?: Record<string, string | number>) => string
  eur: (n: number) => string
  num: (n: number, digits?: number, min?: number) => string
}

const I18nContext = createContext<Ctx | null>(null)
// en-GB rather than en-FI: English readers expect 13.5 and €7.90, not 13,5 and 7,90 €.
const LOCALE: Record<Lang, string> = { fi: 'fi-FI', sv: 'sv-FI', en: 'en-GB' }

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('lang') as Lang | null
    if (saved && saved in STRINGS) return saved
  } catch { /* storage unavailable */ }
  const nav = navigator.language.slice(0, 2)
  return nav === 'fi' || nav === 'sv' ? nav : 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const value = useMemo<Ctx>(() => {
    const locale = LOCALE[lang]
    const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' })
    return {
      lang,
      setLang: (l) => {
        setLangState(l)
        try { localStorage.setItem('lang', l) } catch { /* ignore */ }
        document.documentElement.lang = l
      },
      t: (k, vars) => STRINGS[lang][k].replace(/\{(\w+)\}/g, (_, v) => String(vars?.[v] ?? '')),
      eur: (n) => money.format(n),
      num: (n, digits = 1, min = 0) => new Intl.NumberFormat(locale, { minimumFractionDigits: min, maximumFractionDigits: digits }).format(n),
    }
  }, [lang])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider')
  return ctx
}
