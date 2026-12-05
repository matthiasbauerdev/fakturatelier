import { useLingui } from '@lingui/react'
import { setLocale, type Locale } from './index'
import { cn } from '@/lib/utils'

const options: Locale[] = ['de', 'en']

export function LanguageSwitcher() {
  const { i18n } = useLingui()
  const active = (i18n.locale === 'en' ? 'en' : 'de') as Locale

  return (
    <div className="flex items-center rounded-md border p-0.5">
      {options.map((locale) => (
        <button
          key={locale}
          type="button"
          onClick={() => setLocale(locale)}
          className={cn(
            'rounded px-2 py-1 text-xs font-medium uppercase transition-colors',
            active === locale
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
          )}
        >
          {locale}
        </button>
      ))}
    </div>
  )
}
