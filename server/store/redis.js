/**
 * Store dùng Upstash Redis qua REST API — chạy được trong môi trường serverless
 * của Vercel (nơi ổ đĩa chỉ đọc nên không ghi db.json được).
 *
 * Gọi thẳng bằng fetch nên không cần cài thêm thư viện nào.
 * Biến môi trường: KV_REST_API_URL / KV_REST_API_TOKEN
 *   (Vercel Marketplace → Upstash tự thêm, cũng chấp nhận UPSTASH_REDIS_REST_*)
 */

const INDEX_KEY = 'trip-calculator:index' // SET chứa id của mọi chuyến
const key = (id) => `trip-calculator:trip:${id}`

export function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
  return url && token ? { url: url.replace(/\/$/, ''), token } : null
}

export function createRedisStore({ url, token }) {
  async function cmd(...args) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args.map(String)),
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`Redis ${res.status}: ${await res.text()}`)
    const data = await res.json()
    if (data.error) throw new Error(`Redis: ${data.error}`)
    return data.result
  }

  const parse = (raw) => {
    if (!raw) return null
    try {
      return typeof raw === 'string' ? JSON.parse(raw) : raw
    } catch {
      return null
    }
  }

  async function save(trip) {
    await cmd('SET', key(trip.id), JSON.stringify(trip))
    await cmd('SADD', INDEX_KEY, trip.id)
    return trip
  }

  return {
    label: 'upstash-redis',

    async listTrips() {
      const ids = (await cmd('SMEMBERS', INDEX_KEY)) || []
      if (!ids.length) return []
      const raws = await cmd('MGET', ...ids.map(key))
      const trips = (raws || []).map(parse).filter(Boolean)
      // Dọn id rác nếu key đã hết hạn hoặc bị xoá tay
      const alive = new Set(trips.map((t) => t.id))
      const stale = ids.filter((id) => !alive.has(id))
      if (stale.length) await cmd('SREM', INDEX_KEY, ...stale).catch(() => {})
      return trips
    },

    async getTrip(id) {
      return parse(await cmd('GET', key(id)))
    },

    async createTrip(trip) {
      return save(trip)
    },

    async mutateTrip(id, fn) {
      const trip = parse(await cmd('GET', key(id)))
      if (!trip) return null
      return save(fn(trip) || trip)
    },

    async deleteTrip(id) {
      const removed = await cmd('DEL', key(id))
      await cmd('SREM', INDEX_KEY, id)
      return Boolean(removed)
    },
  }
}
