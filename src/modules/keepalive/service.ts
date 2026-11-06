import { env } from '../../config'
import { Keepalive } from './model'

interface KeepaliveResult {
  success: boolean
  message: string
  timestamp: string
  latencyMs: number
  source?: 'cron' | 'manual'
}

const STATUS_KEY = 'appwrite'

export abstract class KeepaliveService {
  static isConfigured(): boolean {
    return !!(env.appwriteEndpoint && env.appwriteProjectId && env.appwriteApiKey)
  }

  static async ping(source: 'cron' | 'manual'): Promise<KeepaliveResult> {
    const result: KeepaliveResult = { ...(await this.request()), source }
    await this.save(result)
    return result
  }

  static async getStatus(): Promise<KeepaliveResult | null> {
    const doc = await Keepalive.findOne({ key: STATUS_KEY }).lean()
    if (!doc) return null
    return { success: doc.success, message: doc.message, timestamp: doc.timestamp, latencyMs: doc.latencyMs, source: doc.source }
  }

  private static async save(result: KeepaliveResult) {
    try {
      await Keepalive.updateOne({ key: STATUS_KEY }, { $set: { key: STATUS_KEY, ...result } }, { upsert: true })
    } catch (err) {
      console.error('keepalive: failed to save status', err)
    }
  }

  private static async request(): Promise<KeepaliveResult> {
    const timestamp = new Date().toISOString()
    if (!this.isConfigured()) {
      return {
        success: false,
        message: 'Appwrite is not configured (set APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY)',
        timestamp,
        latencyMs: 0,
      }
    }

    // Normalize: strip trailing slash and /v1 so we don't get /v1/v1/...
    const base = env.appwriteEndpoint.replace(/\/+$/, '').replace(/\/v1$/, '')

    // Hit a real project resource (list files in the bucket) so it counts as
    // project activity. Falls back to /health when no bucket is configured.
    const url = env.appwriteBucketId
      ? `${base}/v1/storage/buckets/${env.appwriteBucketId}/files`
      : `${base}/v1/health`

    const start = performance.now()
    try {
      const res = await fetch(url, {
        headers: {
          'x-appwrite-project': env.appwriteProjectId,
          'x-appwrite-key': env.appwriteApiKey,
        },
      })
      const latencyMs = Math.round(performance.now() - start)

      if (!res.ok) {
        // Surface Appwrite's own error (e.g. "Project is paused due to inactivity")
        const body = (await res.json().catch(() => null)) as { message?: string } | null
        return {
          success: false,
          message: `Appwrite responded with status ${res.status}${body?.message ? `: ${body.message}` : ''}`,
          timestamp,
          latencyMs,
        }
      }

      return { success: true, message: 'Appwrite project is alive', timestamp, latencyMs }
    } catch (err: unknown) {
      return {
        success: false,
        message: err instanceof Error ? err.message : 'Could not reach Appwrite',
        timestamp,
        latencyMs: Math.round(performance.now() - start),
      }
    }
  }
}
