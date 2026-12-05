import { i18n } from '@lingui/core'
import { messages as deMessages } from '@/locales/de/messages.po'
import { messages as enMessages } from '@/locales/en/messages.po'

export const locales = ['de', 'en'] as const
export type Locale = (typeof locales)[number]

i18n.load('de', deMessages)
i18n.load('en', enMessages)

const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('locale') : null
i18n.activate(stored === 'en' ? 'en' : 'de')

export function setLocale(locale: Locale) {
  i18n.activate(locale)
  localStorage.setItem('locale', locale)
}

export { i18n }
