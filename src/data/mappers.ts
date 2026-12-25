// Generic camelCase (TS) <-> snake_case (Supabase column) helpers used by
// src/data/supabaseSync.ts. Table-specific exceptions (columns that don't
// exist in either direction) are handled by the caller via the `keys`
// allowlist, not here.

function toSnakeKey(key: string): string {
  return key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)
}

function toCamelKey(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase())
}

/** Builds a DB-ready row containing only the given (camelCase) keys that are defined on `obj`, plus any extra columns. */
export function toRow<T>(
  obj: Partial<T>,
  keys: (keyof T & string)[],
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  const row: Record<string, unknown> = { ...extra }
  for (const key of keys) {
    const value = obj[key]
    if (value !== undefined) row[toSnakeKey(key)] = value
  }
  return row
}

/** Maps a DB row's snake_case columns back to camelCase. Unknown/null columns are dropped (caller applies defaults). */
export function fromRow<T>(row: Record<string, unknown>): Partial<T> {
  const obj: Record<string, unknown> = {}
  for (const [col, value] of Object.entries(row)) {
    if (value === null) continue
    obj[toCamelKey(col)] = value
  }
  return obj as Partial<T>
}
