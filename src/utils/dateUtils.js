export function formatRelativeDate(dateString) {
  if (!dateString) return 'Невідома дата'
  
  const date = new Date(dateString)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  
  // Скидаємо час для порівняння тільки дат
  const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate())
  
  if (dateOnly.getTime() === todayOnly.getTime()) {
    return 'Сьогодні'
  }
  
  if (dateOnly.getTime() === yesterdayOnly.getTime()) {
    return 'Вчора'
  }
  
  // Якщо не сьогодні і не вчора, показуємо дату у форматі DD.MM.YYYY
  return date.toLocaleDateString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

// Альтернативна версія з часом (якщо потрібно)
export function formatRelativeDateWithTime(dateString) {
  if (!dateString) return 'Невідома дата'
  
  const date = new Date(dateString)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  
  const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate())
  
  const timeString = date.toLocaleTimeString('uk-UA', {
    hour: '2-digit',
    minute: '2-digit'
  })
  
  if (dateOnly.getTime() === todayOnly.getTime()) {
    return `Сьогодні о ${timeString}`
  }
  
  if (dateOnly.getTime() === yesterdayOnly.getTime()) {
    return `Вчора о ${timeString}`
  }
  
  return `${date.toLocaleDateString('uk-UA')} о ${timeString}`
}

// Коротка дата для карток: «Сьогодні», «16 груд.», а для минулих років «16.12.25»
export function shortDate(dateString) {
  const date = new Date(dateString || NaN)
  if (Number.isNaN(date.getTime())) return ''
  const today = new Date()
  const days = Math.round(
    (new Date(today.getFullYear(), today.getMonth(), today.getDate()) -
      new Date(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000,
  )
  if (days === 0) return 'Сьогодні'
  if (days === 1) return 'Вчора'
  return date.getFullYear() === today.getFullYear()
    ? date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' })
    : date.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', year: '2-digit' })
}
