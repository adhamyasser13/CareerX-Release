const locale = (language) => language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-u-nu-latn'

// Isolate untranslated source text inside complete translated sentences.
export function isolateText(value) {
  return `\u2068${value}\u2069`
}

export function formatNumber(language, number, options) {
  return new Intl.NumberFormat(locale(language), { ...options, numberingSystem: 'latn' }).format(number)
}

// Accept the existing CareerX 0–100 representation.
export function formatPercent(language, percent) {
  return formatNumber(language, percent / 100, { style: 'percent' })
}

export function formatDuration(language, amount, unit) {
  return formatNumber(language, amount, { style: 'unit', unit, unitDisplay: 'long' })
}

export function formatDate(language, date, options) {
  return new Intl.DateTimeFormat(locale(language), { ...options, numberingSystem: 'latn' }).format(date)
}

export function pluralCategory(language, count) {
  return new Intl.PluralRules(locale(language)).select(count)
}
