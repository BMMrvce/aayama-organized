import {
  Check, Code, GripVertical, Heading2, List, ListOrdered, Plus, Table as TableIcon, Trash2, Type,
} from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/data/store'
import { cx } from '@/lib/utils'
import type { Note, NoteBlock } from '@/types'

const BLOCK_TYPES: { type: NoteBlock['type']; label: string; icon: typeof Type }[] = [
  { type: 'paragraph', label: 'Text', icon: Type },
  { type: 'heading', label: 'Heading', icon: Heading2 },
  { type: 'bulleted_list', label: 'Bulleted list', icon: List },
  { type: 'numbered_list', label: 'Numbered list', icon: ListOrdered },
  { type: 'checklist', label: 'Checklist', icon: Check },
  { type: 'code', label: 'Code', icon: Code },
  { type: 'table', label: 'Table', icon: TableIcon },
]

export function BlockEditor({ note }: { note: Note }) {
  const updateNoteBlocks = useAppStore((s) => s.updateNoteBlocks)
  const [showPicker, setShowPicker] = useState(false)

  function setBlocks(blocks: NoteBlock[]) {
    updateNoteBlocks(note.id, blocks)
  }

  function addBlock(type: NoteBlock['type']) {
    setBlocks([...note.blocks, { id: crypto.randomUUID(), type, content: '', checked: false }])
    setShowPicker(false)
  }

  function updateBlock(id: string, patch: Partial<NoteBlock>) {
    setBlocks(note.blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  }

  function removeBlock(id: string) {
    setBlocks(note.blocks.filter((b) => b.id !== id))
  }

  return (
    <div className="space-y-1.5">
      {note.blocks.map((b) => (
        <div key={b.id} className="group flex items-start gap-1.5">
          <GripVertical size={14} className="mt-2 shrink-0 text-[var(--color-text-faint)] opacity-0 group-hover:opacity-100" />
          <div className="min-w-0 flex-1">
            {b.type === 'heading' && (
              <input
                value={b.content}
                onChange={(e) => updateBlock(b.id, { content: e.target.value })}
                placeholder="Heading"
                className="w-full bg-transparent text-lg font-semibold outline-none"
              />
            )}
            {b.type === 'paragraph' && (
              <textarea
                value={b.content}
                onChange={(e) => updateBlock(b.id, { content: e.target.value })}
                placeholder="Write something…"
                rows={Math.max(1, b.content.split('\n').length)}
                className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none"
              />
            )}
            {(b.type === 'bulleted_list' || b.type === 'numbered_list') && (
              <div className="flex items-center gap-1.5">
                <span className="text-sm text-[var(--color-text-faint)]">{b.type === 'bulleted_list' ? '•' : '1.'}</span>
                <input value={b.content} onChange={(e) => updateBlock(b.id, { content: e.target.value })} placeholder="List item" className="flex-1 bg-transparent text-sm outline-none" />
              </div>
            )}
            {b.type === 'checklist' && (
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={!!b.checked} onChange={(e) => updateBlock(b.id, { checked: e.target.checked })} />
                <input
                  value={b.content}
                  onChange={(e) => updateBlock(b.id, { content: e.target.value })}
                  placeholder="To-do"
                  className={cx('flex-1 bg-transparent text-sm outline-none', b.checked && 'text-[var(--color-text-faint)] line-through')}
                />
              </label>
            )}
            {b.type === 'code' && (
              <textarea
                value={b.content}
                onChange={(e) => updateBlock(b.id, { content: e.target.value })}
                placeholder="Code"
                rows={Math.max(2, b.content.split('\n').length)}
                className="w-full resize-none rounded-md bg-[var(--color-surface-sunken)] p-2 font-mono text-xs outline-none"
              />
            )}
            {b.type === 'table' && (
              <textarea
                value={b.content}
                onChange={(e) => updateBlock(b.id, { content: e.target.value })}
                placeholder="Row 1 | Col A | Col B&#10;Row 2 | ... | ..."
                rows={3}
                className="w-full resize-none rounded-md border border-[var(--color-border)] p-2 font-mono text-xs outline-none"
              />
            )}
            {b.type === 'image' && (
              <input
                value={b.content}
                onChange={(e) => updateBlock(b.id, { content: e.target.value })}
                placeholder="Image URL"
                className="w-full rounded-md border border-[var(--color-border)] px-2 py-1 text-xs outline-none"
              />
            )}
          </div>
          <button onClick={() => removeBlock(b.id)} className="mt-1.5 shrink-0 text-[var(--color-text-faint)] opacity-0 group-hover:opacity-100"><Trash2 size={13} /></button>
        </div>
      ))}

      <div className="relative">
        <button onClick={() => setShowPicker((v) => !v)} className="flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-[var(--color-text-faint)] hover:bg-[var(--color-surface-sunken)]">
          <Plus size={13} /> Add block
        </button>
        {showPicker && (
          <div className="absolute z-10 mt-1 w-44 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-1 shadow-lg">
            {BLOCK_TYPES.map(({ type, label, icon: Icon }) => (
              <button key={type} onClick={() => addBlock(type)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-[var(--color-surface-sunken)]">
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
