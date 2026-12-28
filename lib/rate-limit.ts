import 'server-only'

type Bucket = { count: number; resetAt: number }

const globalStore = globalThis as typeof globalThis & { __everlightRateLimits?: Map<string, Bucket> }

function buckets(): Map<string, Bucket> {
  if (!globalStore.__everlightRateLimits) {
    globalStore.__everlightRateLimits = new Map()
  }
  return globalStore.__everlightRateLimits
}

export function checkRateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfterSeconds: number } {
  const map = buckets()
  const now = Date.now()
  if (map.size > 2000) {
    for (const [bucketKey, bucket] of map) {
      if (bucket.resetAt <= now) map.delete(bucketKey)
    }
  }
  const existing = map.get(key)
  if (!existing || existing.resetAt <= now) {
    map.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfterSeconds: 0 }
  }
  if (existing.count >= limit) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)) }
  }
  existing.count += 1
  return { allowed: true, retryAfterSeconds: 0 }
}
