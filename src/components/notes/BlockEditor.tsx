import {
  Check, Code, GripVertical, Heading2, List, ListOrdered, Plus, Table as TableIcon, Trash2, Type,
} from 'lucide-react'
import { useRef, useState, type KeyboardEvent } from 'react'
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

// Notion/AppFlowy-style "/" shortcuts, typed directly into a block instead of
// reaching for the "+ Add block" picker. Typing "/h1", "/todo", "/table" etc.
// converts the current block in place once a command is picked.
interface SlashCommand {
  keys: string[]
  label: string
  type: NoteBlock['type']
  level?: 1 | 2 | 3
}

const SLASH_COMMANDS: SlashCommand[] = [
  { keys: ['h1', 'heading1', 'title'], label: 'Heading 1', type: 'heading', level: 1 },
  { keys: ['h2', 'heading2', 'subheading'], label: 'Heading 2', type: 'heading', level: 2 },
  { keys: ['h3', 'heading3'], label: 'Heading 3', type: 'heading', level: 3 },
  { keys: ['text', 'paragraph', 'p'], label: 'Text', type: 'paragraph' },
  { keys: ['bullet', 'bulleted', 'ul', 'list'], label: 'Bulleted list', type: 'bulleted_list' },
  { keys: ['number', 'numbered', 'ol', 'ordered'], label: 'Numbered list', type: 'numbered_list' },
  { keys: ['todo', 'check', 'checklist', 'task'], label: 'Checklist', type: 'checklist' },
  { keys: ['code'], label: 'Code', type: 'code' },
  { keys: ['table'], label: 'Table', type: 'table' },
  { keys: ['image', 'img'], label: 'Image', type: 'image' },
]

function matchSlashCommands(query: string) {
  if (!query) return SLASH_COMMANDS
  return SLASH_COMMANDS.filter((c) => c.keys.some((k) => k.startsWith(query)))
}

const HEADING_SIZE: Record<number, string> = { 1: 'text-2xl', 2: 'text-xl', 3: 'text-lg' }

export function BlockEditor({ note }: { note: Note }) {
  const updateNoteBlocks = useAppStore((s) => s.updateNoteBlocks)
  const [showPicker, setShowPicker] = useState(false)
  const [slashBlockId, setSlashBlockId] = useState<string | null>(null)
  const [highlight, setHighlight] = useState(0)
  const inputRefs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({})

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

  function focusBlock(id: string) {
    requestAnimationFrame(() => inputRefs.current[id]?.focus())
  }

  /** Detect "/" shortcuts as the user types into a text-like block. */
  function handleTextChange(block: NoteBlock, value: string) {
    updateBlock(block.id, { content: value })
    if (value.startsWith('/')) {
      setSlashBlockId(block.id)
      setHighlight(0)
    } else if (slashBlockId === block.id) {
      setSlashBlockId(null)
    }
  }

  function applySlashCommand(block: NoteBlock, cmd: SlashCommand) {
    updateBlock(block.id, { type: cmd.type, level: cmd.level, content: '', checked: false })
    setSlashBlockId(null)
    focusBlock(block.id)
  }

  /** Inserts a new block right after `afterId` and focuses it — used for Enter-to-split. */
  function insertBlockAfter(afterId: string, type: NoteBlock['type']) {
    const idx = note.blocks.findIndex((b) => b.id === afterId)
    const newBlock: NoteBlock = { id: crypto.randomUUID(), type, content: '', checked: false }
    const blocks = [...note.blocks]
    blocks.splice(idx + 1, 0, newBlock)
    setBlocks(blocks)
    focusBlock(newBlock.id)
  }

  /**
   * Enter creates a new block below (continuing the same type for list /
   * checklist items, dropping to plain text after a heading) — Shift+Enter
   * inserts a line break within the current block instead, matching
   * Notion/AppFlowy conventions. When the "/" command menu is open for this
   * block, Enter/Escape/arrows control that menu instead.
   */
  function handleBlockKeyDown(block: NoteBlock, e: KeyboardEvent) {
    if (slashBlockId === block.id) {
      const matches = matchSlashCommands(block.content.slice(1).toLowerCase())
      if (e.key === 'Escape') { e.preventDefault(); setSlashBlockId(null); return }
      if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight((h) => Math.min(h + 1, Math.max(matches.length - 1, 0))); return }
      if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)); return }
      if (e.key === 'Enter' && matches.length > 0) { e.preventDefault(); applySlashCommand(block, matches[highlight] ?? matches[0]); return }
      return
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      const nextType = block.type === 'heading' ? 'paragraph' : block.type
      insertBlockAfter(block.id, nextType)
    }
  }

  function SlashMenu({ block }: { block: NoteBlock }) {
    if (slashBlockId !== block.id) return null
    const matches = matchSlashCommands(block.content.slice(1).toLowerCase())
    if (matches.length === 0) return null
    return (
      <div className="absolute left-0 top-full z-20 mt-1 w-48 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-1 shadow-lg">
        {matches.map((cmd, i) => (
          <button
            key={cmd.label}
            onMouseDown={(e) => { e.preventDefault(); applySlashCommand(block, cmd) }}
            className={cx('block w-full rounded px-2 py-1.5 text-left text-xs', i === highlight ? 'bg-[var(--color-surface-sunken)]' : 'hover:bg-[var(--color-surface-sunken)]')}
          >
            {cmd.label}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      <p className="px-1 text-[11px] text-[var(--color-text-faint)]">
        Type <span className="font-mono">/</span> at the start of a block for quick formatting (e.g. <span className="font-mono">/h1</span>, <span className="font-mono">/todo</span>, <span className="font-mono">/table</span>).
      </p>
      {note.blocks.map((b) => (
        <div key={b.id} className="group flex items-start gap-1.5">
          <GripVertical size={14} className="mt-2 shrink-0 text-[var(--color-text-faint)] opacity-0 group-hover:opacity-100" />
          <div className="relative min-w-0 flex-1">
            {b.type === 'heading' && (
              <input
                ref={(el) => { inputRefs.current[b.id] = el }}
                value={b.content}
                onChange={(e) => handleTextChange(b, e.target.value)}
                onKeyDown={(e) => handleBlockKeyDown(b, e)}
                placeholder={`Heading ${b.level ?? 1}`}
                className={cx('w-full bg-transparent font-semibold outline-none', HEADING_SIZE[b.level ?? 1])}
              />
            )}
            {b.type === 'paragraph' && (
              <textarea
                ref={(el) => { inputRefs.current[b.id] = el }}
                value={b.content}
                onChange={(e) => handleTextChange(b, e.target.value)}
                onKeyDown={(e) => handleBlockKeyDown(b, e)}
                placeholder="Write something, or type / for commands…"
                rows={Math.max(1, b.content.split('\n').length)}
                className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none"
              />
            )}
            {(b.type === 'bulleted_list' || b.type === 'numbered_list') && (
              <div className="flex items-center gap-1.5">
                <span className="text-sm text-[var(--color-text-faint)]">{b.type === 'bulleted_list' ? '•' : '1.'}</span>
                <input
                  ref={(el) => { inputRefs.current[b.id] = el }}
                  value={b.content}
                  onChange={(e) => handleTextChange(b, e.target.value)}
                  onKeyDown={(e) => handleBlockKeyDown(b, e)}
                  placeholder="List item"
                  className="flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            )}
            {b.type === 'checklist' && (
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={!!b.checked} onChange={(e) => updateBlock(b.id, { checked: e.target.checked })} />
                <input
                  ref={(el) => { inputRefs.current[b.id] = el }}
                  value={b.content}
                  onChange={(e) => handleTextChange(b, e.target.value)}
                  onKeyDown={(e) => handleBlockKeyDown(b, e)}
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
            <SlashMenu block={b} />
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
