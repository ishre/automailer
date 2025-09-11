export function isBusinessTime(date: Date, startHour = 9, endHour = 17, tz?: string): boolean {
  const local = toTz(date, tz)
  const day = local.getDay() // 0 Sun .. 6 Sat
  if (day === 0 || day === 6) return false
  const hour = local.getHours()
  return hour >= startHour && hour < endHour
}

export function nextBusinessTime(date: Date, startHour = 9, tz?: string): Date {
  const local = toTz(date, tz)
  const result = new Date(local)
  const day = local.getDay()
  const hour = local.getHours()
  // If weekend, push to Monday at startHour
  if (day === 6) { // Sat -> Monday
    const diffDays = 2
    result.setDate(result.getDate() + diffDays)
    result.setHours(startHour, 0, 0, 0)
    return fromTz(result)
  }
  if (day === 0) { // Sun -> Monday
    const diffDays = 1
    result.setDate(result.getDate() + diffDays)
    result.setHours(startHour, 0, 0, 0)
    return fromTz(result)
  }
  if (hour >= startHour) {
    // same day next startHour (tomorrow) if already past start
    result.setDate(result.getDate() + 1)
  }
  result.setHours(startHour, 0, 0, 0)
  return fromTz(result)
}

export function scheduleWithBusinessHours(base: Date, delayMs: number, startHour = 9, endHour = 17, tz?: string): Date {
  const target = new Date(base.getTime() + delayMs)
  if (isBusinessTime(target, startHour, endHour, tz)) return target
  return nextBusinessTime(target, startHour, tz)
}

function toTz(date: Date, tz?: string): Date {
  if (!tz) return new Date(date)
  const iso = date.toLocaleString('en-CA', { timeZone: tz })
  return new Date(iso)
}

function fromTz(localDate: Date): Date {
  // Best effort: assume localDate represents wall time in tz; return as Date in system tz
  return new Date(localDate)
}


