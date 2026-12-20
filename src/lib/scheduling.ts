// Shared scheduling engine used by Calendar, Dashboard and the Weekly Planner.
// Keeps "auto-allocate tasks into available working hours" and
// "prevent overlapping meetings/tasks" logic in one place so every surface
// that schedules time behaves identically.
import { addDays, addMinutes, isWithinInterval, set, startOfDay } from 'date-fns'
import type { Meeting, Task, WorkingHoursConfig } from '@/types'

export interface BusyInterval { start: Date; end: Date }

export function getBusyIntervals(tasks: Task[], meetings: Meeting[], excludeTaskId?: string): BusyInterval[] {
  const intervals: BusyInterval[] = []
  for (const m of meetings) intervals.push({ start: new Date(m.start), end: new Date(m.end) })
  for (const t of tasks) {
    if (t.id === excludeTaskId || !t.scheduledStart || !t.scheduledEnd) continue
    intervals.push({ start: new Date(t.scheduledStart), end: new Date(t.scheduledEnd) })
  }
  return intervals
}

export function overlaps(a: BusyInterval, b: BusyInterval) {
  return a.start < b.end && b.start < a.end
}

/** True when the given [start, end) window collides with any existing busy interval. */
export function hasConflict(start: Date, end: Date, busy: BusyInterval[]) {
  return busy.some((b) => overlaps({ start, end }, b))
}

function parseTime(day: Date, hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  return set(startOfDay(day), { hours: h, minutes: m })
}

/** Working windows for a single day, with configured breaks subtracted. */
export function workingWindowsForDay(day: Date, cfg: WorkingHoursConfig): BusyInterval[] {
  if (!cfg.workingDays.includes(day.getDay())) return []
  const dayStart = parseTime(day, cfg.startTime)
  const dayEnd = parseTime(day, cfg.endTime)
  const breaks = cfg.breaks
    .map((b) => ({ start: parseTime(day, b.start), end: parseTime(day, b.end) }))
    .sort((a, b) => a.start.getTime() - b.start.getTime())

  const windows: BusyInterval[] = []
  let cursor = dayStart
  for (const brk of breaks) {
    if (brk.start > cursor) windows.push({ start: cursor, end: brk.start })
    if (brk.end > cursor) cursor = brk.end
  }
  if (dayEnd > cursor) windows.push({ start: cursor, end: dayEnd })
  return windows
}

/**
 * Greedily finds the first free slot of `minutes` length on/after `from`,
 * within configured working hours, that doesn't collide with existing busy
 * intervals. Searches up to `horizonDays` ahead; returns null (task flagged
 * "unschedulable") if nothing fits.
 */
export function findNextAvailableSlot(
  minutes: number,
  from: Date,
  busy: BusyInterval[],
  cfg: WorkingHoursConfig,
  horizonDays = 21,
): BusyInterval | null {
  for (let i = 0; i < horizonDays; i++) {
    const day = addDays(startOfDay(from), i)
    const windows = workingWindowsForDay(day, cfg)
    for (const w of windows) {
      let slotStart = w.start > from ? w.start : from > w.start ? from : w.start
      if (slotStart < w.start) slotStart = w.start
      while (addMinutes(slotStart, minutes) <= w.end) {
        const slotEnd = addMinutes(slotStart, minutes)
        if (!hasConflict(slotStart, slotEnd, busy)) return { start: slotStart, end: slotEnd }
        // jump past the conflicting interval
        const conflict = busy.find((b) => overlaps({ start: slotStart, end: slotEnd }, b))
        slotStart = conflict ? conflict.end : addMinutes(slotStart, minutes)
      }
    }
  }
  return null
}

export function isWithinWorkingWindow(date: Date, cfg: WorkingHoursConfig) {
  return workingWindowsForDay(date, cfg).some((w) => isWithinInterval(date, { start: w.start, end: w.end }))
}
