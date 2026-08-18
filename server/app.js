import express from 'express'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { store } from './store/index.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const isServerless = Boolean(process.env.VERCEL)

export const app = express()
app.use(express.json({ limit: '1mb' }))

/* ------------------------------ helpers ------------------------------ */

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next)
const uid = () => randomUUID()
const now = () => new Date().toISOString()

function str(value, { field, max = 200 }) {
  const s = String(value ?? '').trim()
  if (!s) throw new HttpError(400, `Thiếu ${field}`)
  if (s.length > max) throw new HttpError(400, `${field} quá dài`)
  return s
}

function money(value) {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n) || n < 0) throw new HttpError(400, 'Số tiền không hợp lệ')
  if (n > 1e15) throw new HttpError(400, 'Số tiền quá lớn')
  return n
}

/** Lọc người tham gia: bỏ id không tồn tại, bỏ trùng. */
function cleanMembers(trip, ids) {
  if (!Array.isArray(ids)) throw new HttpError(400, 'Danh sách người tham gia không hợp lệ')
  const valid = new Set(trip.people.map((p) => p.id))
  const out = [...new Set(ids.filter((id) => valid.has(id)))]
  if (!out.length) throw new HttpError(400, 'Phải chọn ít nhất một người để chia')
  return out
}

const payerOf = (trip, id) => (id && trip.people.some((p) => p.id === id) ? id : '')

const touch = (trip) => {
  trip.updatedAt = now()
  return trip
}

function newTrip(name) {
  return {
    id: uid(),
    name,
    createdAt: now(),
    updatedAt: now(),
    roundUnit: 1000,
    people: [],
    expenses: [],
  }
}

/** Bản rút gọn cho danh sách chuyến (không kèm toàn bộ chi tiêu). */
const summarize = (t) => ({
  id: t.id,
  name: t.name,
  createdAt: t.createdAt,
  updatedAt: t.updatedAt,
  peopleCount: t.people?.length || 0,
  expenseCount: t.expenses?.length || 0,
  total: (t.expenses || []).reduce((s, e) => s + e.amount, 0),
})

/** Sửa một chuyến rồi trả về bản mới; 404 nếu không tìm thấy. */
async function editTrip(id, fn) {
  const trip = await store.mutateTrip(id, (t) => touch(fn(t) || t))
  if (!trip) throw new HttpError(404, 'Không tìm thấy chuyến đi')
  return trip
}

/* ------------------------------- trips ------------------------------- */

app.get(
  '/api/health',
  wrap(async (req, res) => {
    res.json({ ok: true, storage: store.label })
  })
)

app.get(
  '/api/trips',
  wrap(async (req, res) => {
    const trips = await store.listTrips()
    res.json({
      trips: trips
        .map(summarize)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))),
      storage: store.label,
    })
  })
)

app.post(
  '/api/trips',
  wrap(async (req, res) => {
    const trip = await store.createTrip(newTrip(str(req.body?.name || 'Chuyến đi mới', { field: 'tên chuyến' })))
    res.status(201).json({ trip })
  })
)

/** Nhập nguyên một chuyến từ dữ liệu cũ trong localStorage hoặc file JSON. */
app.post(
  '/api/trips/import',
  wrap(async (req, res) => {
    const src = req.body?.trip
    if (!src) throw new HttpError(400, 'Thiếu dữ liệu chuyến đi')

    const trip = newTrip(str(src.name || 'Chuyến đi nhập vào', { field: 'tên chuyến' }))
    const idMap = new Map()

    for (const p of Array.isArray(src.people) ? src.people : []) {
      const person = { id: uid(), name: str(p?.name, { field: 'tên thành viên', max: 80 }) }
      idMap.set(p?.id, person.id)
      trip.people.push(person)
    }

    for (const e of Array.isArray(src.expenses) ? src.expenses : []) {
      const members = (Array.isArray(e?.participantIds) ? e.participantIds : [])
        .map((id) => idMap.get(id))
        .filter(Boolean)
      if (!members.length) continue
      trip.expenses.push({
        id: uid(),
        title: str(e?.title || 'Khoản chi', { field: 'tên mục chi' }),
        amount: money(e?.amount),
        payerId: idMap.get(e?.payerId) || '',
        participantIds: [...new Set(members)],
        createdAt: now(),
      })
    }

    if ([1, 1000, 10000].includes(Number(src.roundUnit))) trip.roundUnit = Number(src.roundUnit)

    await store.createTrip(trip)
    res.status(201).json({ trip })
  })
)

app.get(
  '/api/trips/:id',
  wrap(async (req, res) => {
    const trip = await store.getTrip(req.params.id)
    if (!trip) throw new HttpError(404, 'Không tìm thấy chuyến đi')
    res.json({ trip })
  })
)

app.patch(
  '/api/trips/:id',
  wrap(async (req, res) => {
    const trip = await editTrip(req.params.id, (t) => {
      if (req.body?.name !== undefined) t.name = str(req.body.name, { field: 'tên chuyến' })
      if (req.body?.roundUnit !== undefined) {
        const unit = Number(req.body.roundUnit)
        t.roundUnit = [1, 1000, 10000].includes(unit) ? unit : 1
      }
    })
    res.json({ trip })
  })
)

app.delete(
  '/api/trips/:id',
  wrap(async (req, res) => {
    const ok = await store.deleteTrip(req.params.id)
    if (!ok) throw new HttpError(404, 'Không tìm thấy chuyến đi')
    res.json({ ok: true })
  })
)

/* ------------------------------ people ------------------------------- */

app.post(
  '/api/trips/:id/people',
  wrap(async (req, res) => {
    const trip = await editTrip(req.params.id, (t) => {
      t.people.push({ id: uid(), name: str(req.body?.name, { field: 'tên thành viên', max: 80 }) })
    })
    res.status(201).json({ trip })
  })
)

app.patch(
  '/api/trips/:id/people/:personId',
  wrap(async (req, res) => {
    const trip = await editTrip(req.params.id, (t) => {
      const person = t.people.find((p) => p.id === req.params.personId)
      if (!person) throw new HttpError(404, 'Không tìm thấy thành viên')
      person.name = str(req.body?.name, { field: 'tên thành viên', max: 80 })
    })
    res.json({ trip })
  })
)

app.delete(
  '/api/trips/:id/people/:personId',
  wrap(async (req, res) => {
    const pid = req.params.personId
    const trip = await editTrip(req.params.id, (t) => {
      t.people = t.people.filter((p) => p.id !== pid)
      // Gỡ người đó khỏi mọi khoản chi; khoản nào không còn ai thì bỏ luôn.
      t.expenses = t.expenses
        .map((e) => ({
          ...e,
          payerId: e.payerId === pid ? '' : e.payerId,
          participantIds: e.participantIds.filter((x) => x !== pid),
        }))
        .filter((e) => e.participantIds.length > 0)
    })
    res.json({ trip })
  })
)

/* ----------------------------- expenses ------------------------------ */

app.post(
  '/api/trips/:id/expenses',
  wrap(async (req, res) => {
    const trip = await editTrip(req.params.id, (t) => {
      t.expenses.unshift({
        id: uid(),
        title: str(req.body?.title, { field: 'tên mục chi' }),
        amount: money(req.body?.amount),
        payerId: payerOf(t, req.body?.payerId),
        participantIds: cleanMembers(t, req.body?.participantIds),
        createdAt: now(),
      })
    })
    res.status(201).json({ trip })
  })
)

app.patch(
  '/api/trips/:id/expenses/:expenseId',
  wrap(async (req, res) => {
    const trip = await editTrip(req.params.id, (t) => {
      const expense = t.expenses.find((e) => e.id === req.params.expenseId)
      if (!expense) throw new HttpError(404, 'Không tìm thấy khoản chi')
      const b = req.body || {}
      if (b.title !== undefined) expense.title = str(b.title, { field: 'tên mục chi' })
      if (b.amount !== undefined) expense.amount = money(b.amount)
      if (b.payerId !== undefined) expense.payerId = payerOf(t, b.payerId)
      if (b.participantIds !== undefined) expense.participantIds = cleanMembers(t, b.participantIds)
    })
    res.json({ trip })
  })
)

app.delete(
  '/api/trips/:id/expenses/:expenseId',
  wrap(async (req, res) => {
    const trip = await editTrip(req.params.id, (t) => {
      t.expenses = t.expenses.filter((e) => e.id !== req.params.expenseId)
    })
    res.json({ trip })
  })
)

/* --------------------- bản build tĩnh (chỉ khi self-host) ------------- */

if (!isServerless) {
  app.use(express.static(path.join(ROOT, 'dist')))
  app.get(/^(?!\/api\/).*/, (req, res, next) => {
    res.sendFile(path.join(ROOT, 'dist', 'index.html'), (err) => (err ? next() : undefined))
  })
}

app.use((err, req, res, _next) => {
  const status = err.status || 500
  if (status >= 500) console.error(err)
  res.status(status).json({ error: err.message || 'Lỗi máy chủ' })
})
