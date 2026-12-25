import type { ProjectColor, WorkspaceType } from '@/types'

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

// Tailwind v4's build-time scanner only picks up class names that appear as
// literal text somewhere in source — a template-literal like
// `bg-[var(--color-${color})]` never resolves to a scannable string, so
// these must be spelled out in full rather than built dynamically.
const PROJECT_COLOR_CLASSES: Record<ProjectColor, { dot: string; bg: string; border: string; borderMuted: string; text: string }> = {
  'project-1': { dot: 'bg-[var(--color-project-1)]', bg: 'bg-[var(--color-project-1)]/25', border: 'border-[var(--color-project-1)]', borderMuted: 'border-[var(--color-project-1)]/40', text: 'text-[var(--color-project-1)]' },
  'project-2': { dot: 'bg-[var(--color-project-2)]', bg: 'bg-[var(--color-project-2)]/25', border: 'border-[var(--color-project-2)]', borderMuted: 'border-[var(--color-project-2)]/40', text: 'text-[var(--color-project-2)]' },
  'project-3': { dot: 'bg-[var(--color-project-3)]', bg: 'bg-[var(--color-project-3)]/25', border: 'border-[var(--color-project-3)]', borderMuted: 'border-[var(--color-project-3)]/40', text: 'text-[var(--color-project-3)]' },
  'project-4': { dot: 'bg-[var(--color-project-4)]', bg: 'bg-[var(--color-project-4)]/25', border: 'border-[var(--color-project-4)]', borderMuted: 'border-[var(--color-project-4)]/40', text: 'text-[var(--color-project-4)]' },
  'project-5': { dot: 'bg-[var(--color-project-5)]', bg: 'bg-[var(--color-project-5)]/25', border: 'border-[var(--color-project-5)]', borderMuted: 'border-[var(--color-project-5)]/40', text: 'text-[var(--color-project-5)]' },
  'project-6': { dot: 'bg-[var(--color-project-6)]', bg: 'bg-[var(--color-project-6)]/25', border: 'border-[var(--color-project-6)]', borderMuted: 'border-[var(--color-project-6)]/40', text: 'text-[var(--color-project-6)]' },
  'project-7': { dot: 'bg-[var(--color-project-7)]', bg: 'bg-[var(--color-project-7)]/25', border: 'border-[var(--color-project-7)]', borderMuted: 'border-[var(--color-project-7)]/40', text: 'text-[var(--color-project-7)]' },
  'project-8': { dot: 'bg-[var(--color-project-8)]', bg: 'bg-[var(--color-project-8)]/25', border: 'border-[var(--color-project-8)]', borderMuted: 'border-[var(--color-project-8)]/40', text: 'text-[var(--color-project-8)]' },
}

/** Tailwind-safe class names for auto-assigned pastel project colours. */
export function projectColorClasses(color: ProjectColor) {
  return PROJECT_COLOR_CLASSES[color]
}

const WORKSPACE_COLOR_CLASSES: Record<WorkspaceType, { accent: string; bg: string; border: string; text: string }> = {
  professional: {
    accent: 'bg-[var(--color-workspace-professional)]', bg: 'bg-[var(--color-workspace-professional-bg)]',
    border: 'border-[var(--color-workspace-professional)]', text: 'text-[var(--color-workspace-professional)]',
  },
  personal: {
    accent: 'bg-[var(--color-workspace-personal)]', bg: 'bg-[var(--color-workspace-personal-bg)]',
    border: 'border-[var(--color-workspace-personal)]', text: 'text-[var(--color-workspace-personal)]',
  },
  learning: {
    accent: 'bg-[var(--color-workspace-learning)]', bg: 'bg-[var(--color-workspace-learning-bg)]',
    border: 'border-[var(--color-workspace-learning)]', text: 'text-[var(--color-workspace-learning)]',
  },
}

/** Tailwind-safe class names for the per-workspace-type pastel accent. */
export function workspaceColorClasses(type: WorkspaceType) {
  return WORKSPACE_COLOR_CLASSES[type]
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function formatDateShort(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function formatDateFull(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
}

export function formatDuration(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return `${m}:${String(sec).padStart(2, '0')}`
}

export function parseDurationToSeconds(label: string): number {
  return label.split(':').reduce((acc, part) => acc * 60 + Number(part), 0)
}

export const PRIORITY_LABEL: Record<string, string> = {
  low: 'Low', medium: 'Medium', high: 'High', urgent: 'Urgent',
}

export const PRIORITY_RANK: Record<string, number> = {
  urgent: 0, high: 1, medium: 2, low: 3,
}
