import { Files } from 'files-sdk'
import { neon } from 'files-sdk/neon'
import { env } from '../../config'
import { ok, fail } from '../../shared'

// Neon Object Storage (public_read bucket). Credentials, endpoint and region
// come from the AWS_* env vars injected by `neon env pull` / `neon deploy`.
let files: Files | null = null
const getFiles = () => (files ??= new Files({ adapter: neon({ bucket: env.storageBucket }) }))

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
}

const extFor = (contentType: string, fileName?: string) => {
  const fromMime = EXT_BY_MIME[contentType.split(';')[0].trim().toLowerCase()]
  if (fromMime) return fromMime
  const fromName = fileName?.match(/\.([a-z0-9]{1,8})$/i)?.[1]
  return fromName?.toLowerCase() ?? 'bin'
}

const isConfigured = () => !!(env.storageEndpoint && env.storagePublicBaseUrl)

export abstract class StorageService {
  /** Public URL for an object key in the bucket. */
  static publicUrl(key: string) {
    return `${env.storagePublicBaseUrl}/${key.split('/').map(encodeURIComponent).join('/')}`
  }

  /** Object key for a URL in this bucket, or null if the URL points elsewhere. */
  static keyFromUrl(url: string) {
    const prefix = `${env.storagePublicBaseUrl}/`
    if (!env.storagePublicBaseUrl || !url.startsWith(prefix)) return null
    return url.slice(prefix.length).split('/').map(decodeURIComponent).join('/')
  }

  /** Uploads bytes under `<folder>/<uuid>.<ext>` and returns its key + public URL. */
  static async put(
    body: Blob | Uint8Array | ArrayBuffer,
    contentType: string,
    opts: { folder?: string; fileName?: string; key?: string } = {},
  ) {
    const folder = (opts.folder ?? 'projects').replace(/^\/+|\/+$/g, '')
    const key = opts.key ?? `${folder}/${crypto.randomUUID()}.${extFor(contentType, opts.fileName)}`
    const data = body instanceof Blob ? body : new Blob([body as BlobPart], { type: contentType })
    await getFiles().upload(key, data, {
      contentType,
      // Keys are unique per upload, so objects never change — let CDNs/browsers cache them.
      cacheControl: 'public, max-age=31536000, immutable',
    })
    return { key, url: StorageService.publicUrl(key) }
  }

  /** Route handler: upload an image from the CMS. */
  static async upload(file: File, folder?: string) {
    if (!isConfigured()) return fail(503, 'Object storage is not configured (run `neon env pull`)')
    const result = await StorageService.put(file, file.type || 'application/octet-stream', {
      folder,
      fileName: file.name,
    })
    return ok(result, 'File uploaded')
  }

  /** Route handler: delete an object by its public URL (only URLs in our bucket). */
  static async remove(url: string) {
    if (!isConfigured()) return fail(503, 'Object storage is not configured (run `neon env pull`)')
    const key = StorageService.keyFromUrl(url)
    if (!key) return fail(400, 'URL does not belong to this storage bucket')
    await getFiles().delete(key)
    return ok(null, 'File deleted')
  }
}
