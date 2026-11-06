import mongoose, { Schema } from 'mongoose'

// ─── Mongoose ────────────────────────────────────────────────────────────────

// Last ping result is stored in Mongo — Vercel functions are stateless, so an
// in-memory variable is lost between the cron run and the dashboard request.
export interface IKeepalive {
  key: string
  success: boolean
  message: string
  timestamp: string
  latencyMs: number
  source: 'cron' | 'manual'
}

const KeepaliveSchema = new Schema<IKeepalive>(
  {
    key: { type: String, required: true, unique: true },
    success: { type: Boolean, required: true },
    message: { type: String, required: true },
    timestamp: { type: String, required: true },
    latencyMs: { type: Number, required: true },
    source: { type: String, enum: ['cron', 'manual'], default: 'manual' },
  },
  { timestamps: true },
)

export const Keepalive = mongoose.model<IKeepalive>('Keepalive', KeepaliveSchema)
