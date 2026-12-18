import { t } from 'elysia'

// ─── TypeBox (Elysia validation) ─────────────────────────────────────────────

export const storageUpload = t.Object({
  file: t.File({ type: 'image', maxSize: '4m' }),
  // Optional key prefix, e.g. "projects" (default) or "projects/screenshots"
  folder: t.Optional(t.String({ pattern: '^[a-z0-9-]+(/[a-z0-9-]+)*$', maxLength: 100 })),
})

export const storageDelete = t.Object({
  url: t.String({ maxLength: 1000 }),
})

export type StorageUpload = typeof storageUpload.static
export type StorageDelete = typeof storageDelete.static
