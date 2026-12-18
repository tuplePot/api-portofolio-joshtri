import { Elysia } from 'elysia'
import { storageDelete, storageUpload } from './model'
import { StorageService } from './service'
import { guard } from '../../shared'

export const storageModule = new Elysia({ prefix: '/storage' })
  // Protected (JWT required) — CMS image uploads to Neon Object Storage
  .use(guard)
  .post(
    '/',
    ({ body }) => StorageService.upload(body.file, body.folder),
    {
      body: storageUpload,
      detail: {
        summary: 'Upload an image',
        description: 'multipart/form-data with `file` (image, max 4 MB, under the 4.5 MB Vercel request body limit) and optional `folder`. Returns the public URL to store on the record.',
        tags: ['Storage'],
      },
    },
  )
  .delete(
    '/',
    ({ body }) => StorageService.remove(body.url),
    {
      body: storageDelete,
      detail: { summary: 'Delete an uploaded image by its public URL', tags: ['Storage'] },
    },
  )
