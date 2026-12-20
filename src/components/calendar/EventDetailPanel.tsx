import { X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import type { Meeting, Task } from '@/types'
import { formatDateFull, formatTime } from '@/lib/utils'

export function EventDetailPanel({
  task, meeting, onClose,
}: { task?: Task; meeting?: Meeting; onClose: () => void }) {
  const { projects, notes, addNote, updateTask, updateMeeting, deleteTask, deleteMeeting } = useAppStore()
  const item = task ?? meeting!
  const project = projects.find((p) => p.id === (task ? task.projectId : meeting?.projectId))
  const linkedNotes = notes.filter((n) => item.noteIds.includes(n.id))
  const [creating, setCreating] = useState(false)

  function addLinkedNote() {
    setCreating(true)
    const note = addNote({
      collection: task ? 'project_notes' : 'meeting_notes',
      title: `Notes — ${item.title}`,
      projectId: project?.id,
      taskId: task?.id,
      meetingId: meeting?.id,
    })
    if (task) updateTask(task.id, { noteIds: [...task.noteIds, note.id] })
    else if (meeting) updateMeeting(meeting.id, { noteIds: [...meeting.noteIds, note.id] })
    setCreating(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/20" onClick={onClose}>
      <div className="h-full w-full max-w-sm overflow-y-auto border-l border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between">
          <div className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${task ? 'bg-[var(--color-task)]' : 'bg-[var(--color-meeting)]'}`} />
            <h3 className="text-sm font-semibold">{item.title}</h3>
          </div>
          <button onClick={onClose}><X size={16} /></button>
        </div>

        <div className="space-y-2 text-xs text-[var(--color-text-muted)]">
          <p>{task ? formatTime(task.scheduledStart ?? item.createdAt) : formatDateFull(meeting!.start)}</p>
          {meeting && <p>{formatTime(meeting.start)} – {formatTime(meeting.end)}</p>}
          {task?.deadline && <p>Deadline: {formatDateFull(task.deadline)}</p>}
          {task?.priority && <p>Priority: <span className="font-medium text-[var(--color-text)]">{task.priority}</span></p>}
          {task?.unschedulable && <p className="font-medium text-[var(--color-meeting)]">⚠ Could not fit into available working hours</p>}
          {project && <p>Project: <Link to={`/projects/${project.id}`} className="font-medium text-[var(--color-text)] underline">{project.name}</Link></p>}
        </div>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-text-faint)]">Linked notes</p>
            <button onClick={addLinkedNote} disabled={creating} className="text-[11px] font-medium text-[var(--color-task)]">+ Add note</button>
          </div>
          <div className="space-y-1">
            {linkedNotes.map((n) => (
              <Link key={n.id} to={`/notes/${n.id}`} className="block rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface-sunken)]">{n.title}</Link>
            ))}
            {linkedNotes.length === 0 && <p className="text-xs text-[var(--color-text-faint)]">No notes linked yet.</p>}
          </div>
        </div>

        {task && (
          <div className="mt-4 flex gap-2">
            <button onClick={() => { updateTask(task.id, { status: 'done', completedAt: new Date().toISOString() }); onClose() }} className="flex-1 rounded-md bg-[var(--color-completed)] py-1.5 text-xs font-medium text-white">Mark complete</button>
            <button onClick={() => { deleteTask(task.id); onClose() }} className="rounded-md border border-[var(--color-border)] px-3 py-1.5 text-xs">Delete</button>
          </div>
        )}
        {meeting && (
          <div className="mt-4">
            <button onClick={() => { deleteMeeting(meeting.id); onClose() }} className="w-full rounded-md border border-[var(--color-border)] py-1.5 text-xs">Delete meeting</button>
          </div>
        )}
      </div>
    </div>
  )
}
