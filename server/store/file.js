import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const DB_FILE = process.env.DB_FILE
  ? path.resolve(process.env.DB_FILE)
  : path.join(DIR, '..', 'db.json')

const EMPTY = { version: 1, trips: [] }

let cache = null
/** Hàng đợi ghi: các lần ghi nối đuôi nhau nên file không bị ghi chồng lên nhau. */
let writeChain = Promise.resolve()

async function load() {
  if (cache) return cache
  try {
    const parsed = JSON.parse(await fs.readFile(DB_FILE, 'utf8'))
    cache = { ...EMPTY, ...parsed, trips: Array.isArray(parsed.trips) ? parsed.trips : [] }
  } catch (err) {
    if (err.code !== 'ENOENT') {
      // File hỏng: giữ lại bản cũ để không mất dữ liệu, rồi bắt đầu lại từ rỗng.
      const backup = `${DB_FILE}.corrupt-${Date.now()}`
      await fs.rename(DB_FILE, backup).catch(() => {})
      console.error(`[db] Không đọc được ${DB_FILE} (${err.message}) → đã đổi tên thành ${backup}`)
    }
    cache = structuredClone(EMPTY)
    await flush()
  }
  return cache
}

/** Ghi nguyên tử: ra file tạm rồi rename, tránh db.json bị cụt nếu tắt máy giữa chừng. */
function flush() {
  const snapshot = JSON.stringify(cache, null, 2)
  writeChain = writeChain.then(async () => {
    const tmp = `${DB_FILE}.tmp`
    await fs.mkdir(path.dirname(DB_FILE), { recursive: true })
    await fs.writeFile(tmp, snapshot, 'utf8')
    await fs.rename(tmp, DB_FILE)
  })
  return writeChain
}

export function createFileStore() {
  return {
    label: `file · ${DB_FILE}`,

    async listTrips() {
      const db = await load()
      return db.trips
    },

    async getTrip(id) {
      const db = await load()
      return db.trips.find((t) => t.id === id) || null
    },

    async createTrip(trip) {
      const db = await load()
      db.trips.push(trip)
      await flush()
      return trip
    },

    /** Đọc → cho callback sửa tại chỗ → ghi. Trả về null nếu không có chuyến đó. */
    async mutateTrip(id, fn) {
      const db = await load()
      const index = db.trips.findIndex((t) => t.id === id)
      if (index === -1) return null
      const updated = fn(db.trips[index]) || db.trips[index]
      db.trips[index] = updated
      await flush()
      return updated
    },

    async deleteTrip(id) {
      const db = await load()
      const index = db.trips.findIndex((t) => t.id === id)
      if (index === -1) return false
      db.trips.splice(index, 1)
      await flush()
      return true
    },
  }
}
