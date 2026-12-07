const pesos = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
})
export const money = (value: string | number) => pesos.format(Number(value))
export const dateTime = (value: string) =>
  new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Manila',
  }).format(new Date(value))
export const calendarDate = (value: string) =>
  new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeZone: 'Asia/Manila',
  }).format(new Date(`${value}T00:00:00+08:00`))
export const dashboardDate = (value = new Date()) =>
  new Intl.DateTimeFormat('fil-PH', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'Asia/Manila',
  }).format(value)

export function greeting(value = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat('en-PH', {
      hour: '2-digit',
      hourCycle: 'h23',
      timeZone: 'Asia/Manila',
    }).format(value),
  )

  if (hour < 12) return 'Magandang umaga'
  if (hour < 18) return 'Magandang hapon'
  return 'Magandang gabi'
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function relativeDateTime(value: string, now = new Date()) {
  const date = new Date(value)
  const day = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
  })
  const targetDay = day.format(date)
  const today = day.format(now)
  const yesterday = day.format(new Date(now.getTime() - 86_400_000))
  const time = new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Manila',
  }).format(date)

  if (targetDay === today) return `Today, ${time}`
  if (targetDay === yesterday) return 'Yesterday'
  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    timeZone: 'Asia/Manila',
  }).format(date)
}
export function previewCents(value: string) {
  if (!/^\d{1,10}(\.\d{0,2})?$/.test(value)) return 0
  const [whole, fraction = ''] = value.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}
