/**
 * Store dùng Supabase (Postgres) qua PostgREST — gọi thẳng bằng fetch, không cần
 * cài thêm thư viện. Đây là lựa chọn ưu tiên khi deploy lên Vercel.
 *
 * Biến môi trường:
 *   SUPABASE_URL                 https://xxxx.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY    key "service_role" (CHỈ để ở server, không lộ ra web)
 *
 * Bảng cần tạo (chạy trong Supabase → SQL Editor):
 *
 *   create table if not exists public.trips (
 *     id          uuid primary key,
 *     name        text        not null default '',
 *     data        jsonb       not null default '{}'::jsonb,
 *     created_at  timestamptz not null default now(),
 *     updated_at  timestamptz not null default now()
 *   );
 *   alter table public.trips enable row level security;
 *   -- Không tạo policy nào: chỉ service_role (server) đọc/ghi được.
 *
 * Toàn bộ nội dung một chuyến (people + expenses) nằm trong cột `data` kiểu jsonb,
 * nên logic tính toán dùng chung với store file, không phải viết lại.
 */

const TABLE = 'trips'

export function supabaseConfig() {
  const url = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY
  return url && serviceKey ? { url: url.replace(/\/$/, ''), serviceKey } : null
}

export function createSupabaseStore({ url, serviceKey }) {
  const endpoint = `${url}/rest/v1/${TABLE}`
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  async function req(path, options = {}) {
    const res = await fetch(`${endpoint}${path}`, { ...options, headers: { ...headers, ...options.headers } })
    if (!res.ok) {
      const body = await res.text()
      if (res.status === 404 || /relation .* does not exist/i.test(body)) {
        throw new Error(
          `Chưa có bảng "${TABLE}" trong Supabase. Mở Supabase → SQL Editor và chạy đoạn SQL trong README.`
        )
      }
      throw new Error(`Supabase ${res.status}: ${body}`)
    }
    return res.status === 204 ? null : res.json()
  }

  /** Một dòng trong bảng → object chuyến đi mà phần còn lại của app hiểu được. */
  const toTrip = (row) =>
    row?.data
      ? { ...row.data, id: row.id, name: row.name ?? row.data.name, updatedAt: row.updated_at ?? row.data.updatedAt }
      : null

  const toRow = (trip) => ({
    id: trip.id,
    name: trip.name,
    data: trip,
    created_at: trip.createdAt,
    updated_at: trip.updatedAt,
  })

  async function save(trip) {
    await req('', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(toRow(trip)),
    })
    return trip
  }

  return {
    label: 'supabase',

    async listTrips() {
      const rows = await req('?select=id,name,data,updated_at&order=updated_at.desc')
      return (rows || []).map(toTrip).filter(Boolean)
    },

    async getTrip(id) {
      const rows = await req(`?select=id,name,data,updated_at&id=eq.${encodeURIComponent(id)}&limit=1`)
      return rows?.length ? toTrip(rows[0]) : null
    },

    async createTrip(trip) {
      return save(trip)
    },

    async mutateTrip(id, fn) {
      const trip = await this.getTrip(id)
      if (!trip) return null
      return save(fn(trip) || trip)
    },

    async deleteTrip(id) {
      await req(`?id=eq.${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=minimal' },
      })
      return true
    },
  }
}
