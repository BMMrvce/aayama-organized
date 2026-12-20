import { useAppStore } from '@/data/store'
import { projectColorClasses } from '@/lib/utils'

export function ProjectBadge({ projectId }: { projectId: string }) {
  const project = useAppStore((s) => s.projects.find((p) => p.id === projectId))
  if (!project) return null
  const c = projectColorClasses(project.color)
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium ${c.bg} ${c.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {project.name}
    </span>
  )
}

export function ProjectDot({ projectId }: { projectId: string }) {
  const project = useAppStore((s) => s.projects.find((p) => p.id === projectId))
  if (!project) return null
  const c = projectColorClasses(project.color)
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${c.dot}`} />
}
