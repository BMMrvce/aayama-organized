import { ArrowLeft, Mail, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAppStore } from '@/data/store'
import { BlockEditor } from '@/components/notes/BlockEditor'
import { generateWithClaude } from '@/lib/aiGenerate'
import { ProjectBadge } from '@/components/shared/ProjectBadge'

function blocksToPlainText(blocks: { type: string; content: string }[]) {
  return blocks.map((b) => (b.type === 'heading' ? `## ${b.content}` : `- ${b.content}`)).join('\n')
}

export function NoteEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { notes, meetings, updateNote, addEmail } = useAppStore()
  const note = notes.find((n) => n.id === id)
  const [generating, setGenerating] = useState(false)
  const [generatedNotice, setGeneratedNotice] = useState<string | null>(null)

  if (!note) {
    return <div className="p-6 text-sm text-[var(--color-text-muted)]">Note not found. <Link to="/notes" className="underline">Back to Notes</Link></div>
  }

  const meeting = note.meetingId ? meetings.find((m) => m.id === note.meetingId) : undefined

  async function generateMinutes() {
    if (!note) return
    setGenerating(true)
    const prompt = `You are drafting a professional minutes-of-meeting email based on these meeting notes.\n\nMeeting: ${meeting?.title ?? note.title}\n\nNotes:\n${blocksToPlainText(note.blocks)}\n\nWrite an email with sections: Agenda, Discussion Summary, Decisions, Action Items (with owners and deadlines where recorded). Keep it concise and professional.`
    const { text, simulated } = await generateWithClaude(prompt)
    addEmail({
      folder: 'drafts',
      subject: `Minutes — ${meeting?.title ?? note.title}`,
      body: text,
      bodyPreview: text.slice(0, 80),
      recipients: meeting?.attendees ?? [],
    })
    setGenerating(false)
    setGeneratedNotice(simulated ? 'Draft saved to Mails → Drafts (simulated — connect a Claude API key for real generation).' : 'Draft saved to Mails → Drafts.')
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <button onClick={() => navigate('/notes')} className="mb-4 flex w-fit items-center gap-1 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
        <ArrowLeft size={13} /> Notes
      </button>

      <input
        value={note.title}
        onChange={(e) => updateNote(note.id, { title: e.target.value })}
        className="mb-1 w-full bg-transparent text-2xl font-semibold tracking-tight outline-none"
      />
      <div className="mb-5 flex items-center gap-2">
        {note.projectId && <ProjectBadge projectId={note.projectId} />}
        {meeting && (
          <button onClick={generateMinutes} disabled={generating} className="ml-auto flex items-center gap-1 rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs hover:bg-[var(--color-surface-sunken)] disabled:opacity-50">
            <Sparkles size={13} /> {generating ? 'Generating…' : 'Generate minutes email'}
          </button>
        )}
      </div>

      {generatedNotice && (
        <div className="mb-4 flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-task-bg)] px-3 py-2 text-xs">
          <Mail size={13} /> {generatedNotice}
          <button onClick={() => navigate('/mails')} className="ml-auto underline">Open Drafts</button>
        </div>
      )}

      <BlockEditor note={note} />
    </div>
  )
}
