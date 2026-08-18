import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as store from './store.js'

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

const roundUnitOf = (value) => {
  const unit = Number(value)
  if (![1, 1000, 10000].includes(unit)) throw new HttpError(400, 'Mức làm tròn không hợp lệ')
  return unit
}

/** Lọc người tham gia theo danh sách thành viên thật của chuyến. */
function cleanMembers(trip, ids) {
  if (!Array.isArray(ids)) throw new HttpError(400, 'Danh sách người tham gia không hợp lệ')
  const valid = new Set(trip.people.map((p) => p.id))
  const out = [...new Set(ids.filter((id) => valid.has(id)))]
  if (!out.length) throw new HttpError(400, 'Phải chọn ít nhất một người để chia')
  return out
}

const payerOf = (trip, id) => (id && trip.people.some((p) => p.id === id) ? id : '')

/**
 * Mọi khoá chính đều là uuid. Chặn sớm những id sai định dạng, nếu không Postgres
 * sẽ trả về lỗi kiểu dữ liệu thô thay vì một câu 404 tử tế.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

for (const [param, label] of [
  ['id', 'chuyến đi'],
  ['personId', 'thành viên'],
  ['expenseId', 'khoản chi'],
]) {
  app.param(param, (req, res, next, value) =>
    next(UUID.test(value) ? undefined : new HttpError(404, `Không tìm thấy ${label}`))
  )
}

/** Lấy chuyến đi, 404 nếu không có. */
async function requireTrip(id) {
  const trip = await store.getTrip(id)
  if (!trip) throw new HttpError(404, 'Không tìm thấy chuyến đi')
  return trip
}

/** Kết quả từ store: null nghĩa là bản ghi không tồn tại. */
function ok(result, message) {
  if (!result) throw new HttpError(404, message)
  return result
}

/* ------------------------------- trips ------------------------------- */

app.get(
  '/api/health',
  wrap(async (req, res) => {
    res.json({ ok: store.isConfigured, storage: store.storeLabel })
  })
)

app.get(
  '/api/trips',
  wrap(async (req, res) => {
    res.json({ trips: await store.listTrips(), storage: store.storeLabel })
  })
)

app.post(
  '/api/trips',
  wrap(async (req, res) => {
    const trip = await store.createTrip(str(req.body?.name || 'Chuyến đi mới', { field: 'tên chuyến' }))
    res.status(201).json({ trip })
  })
)

/** Nhập nguyên một chuyến từ dữ liệu cũ (localStorage hoặc file JSON xuất ra). */
app.post(
  '/api/trips/import',
  wrap(async (req, res) => {
    const src = req.body?.trip
    if (!src) throw new HttpError(400, 'Thiếu dữ liệu chuyến đi')

    const people = (Array.isArray(src.people) ? src.people : []).map((p) => ({
      sourceId: p?.id,
      name: str(p?.name, { field: 'tên thành viên', max: 80 }),
    }))

    const expenses = (Array.isArray(src.expenses) ? src.expenses : []).map((e) => ({
      title: str(e?.title || 'Khoản chi', { field: 'tên mục chi' }),
      amount: money(e?.amount),
      payerSourceId: e?.payerId,
      participantSourceIds: Array.isArray(e?.participantIds) ? e.participantIds : [],
    }))

    const trip = await store.importTrip({
      name: str(src.name || 'Chuyến đi nhập vào', { field: 'tên chuyến' }),
      roundUnit: [1, 1000, 10000].includes(Number(src.roundUnit)) ? Number(src.roundUnit) : 1000,
      people,
      expenses,
    })

    res.status(201).json({ trip })
  })
)

app.get(
  '/api/trips/:id',
  wrap(async (req, res) => {
    res.json({ trip: await requireTrip(req.params.id) })
  })
)

app.patch(
  '/api/trips/:id',
  wrap(async (req, res) => {
    const changes = {}
    if (req.body?.name !== undefined) changes.name = str(req.body.name, { field: 'tên chuyến' })
    if (req.body?.roundUnit !== undefined) changes.roundUnit = roundUnitOf(req.body.roundUnit)
    const trip = ok(await store.updateTrip(req.params.id, changes), 'Không tìm thấy chuyến đi')
    res.json({ trip })
  })
)

app.delete(
  '/api/trips/:id',
  wrap(async (req, res) => {
    ok(await store.deleteTrip(req.params.id), 'Không tìm thấy chuyến đi')
    res.json({ ok: true })
  })
)

/* ------------------------------ people ------------------------------- */

app.post(
  '/api/trips/:id/people',
  wrap(async (req, res) => {
    await requireTrip(req.params.id)
    const name = str(req.body?.name, { field: 'tên thành viên', max: 80 })
    res.status(201).json({ trip: await store.addPerson(req.params.id, name) })
  })
)

app.patch(
  '/api/trips/:id/people/:personId',
  wrap(async (req, res) => {
    const name = str(req.body?.name, { field: 'tên thành viên', max: 80 })
    const trip = ok(
      await store.renamePerson(req.params.id, req.params.personId, name),
      'Không tìm thấy thành viên'
    )
    res.json({ trip })
  })
)

app.delete(
  '/api/trips/:id/people/:personId',
  wrap(async (req, res) => {
    const trip = ok(
      await store.removePerson(req.params.id, req.params.personId),
      'Không tìm thấy thành viên'
    )
    res.json({ trip })
  })
)

/* ----------------------------- expenses ------------------------------ */

app.post(
  '/api/trips/:id/expenses',
  wrap(async (req, res) => {
    const current = await requireTrip(req.params.id)
    const trip = await store.addExpense(req.params.id, {
      title: str(req.body?.title, { field: 'tên mục chi' }),
      amount: money(req.body?.amount),
      payerId: payerOf(current, req.body?.payerId),
      participantIds: cleanMembers(current, req.body?.participantIds),
    })
    res.status(201).json({ trip })
  })
)

app.patch(
  '/api/trips/:id/expenses/:expenseId',
  wrap(async (req, res) => {
    const current = await requireTrip(req.params.id)
    const body = req.body || {}
    const changes = {}
    if (body.title !== undefined) changes.title = str(body.title, { field: 'tên mục chi' })
    if (body.amount !== undefined) changes.amount = money(body.amount)
    if (body.payerId !== undefined) changes.payerId = payerOf(current, body.payerId)
    if (body.participantIds !== undefined) changes.participantIds = cleanMembers(current, body.participantIds)

    const trip = ok(
      await store.updateExpense(req.params.id, req.params.expenseId, changes),
      'Không tìm thấy khoản chi'
    )
    res.json({ trip })
  })
)

app.delete(
  '/api/trips/:id/expenses/:expenseId',
  wrap(async (req, res) => {
    const trip = ok(
      await store.removeExpense(req.params.id, req.params.expenseId),
      'Không tìm thấy khoản chi'
    )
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
