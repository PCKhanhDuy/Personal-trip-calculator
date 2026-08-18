/**
 * Toàn bộ truy cập dữ liệu — chạy trên Supabase (Postgres) qua PostgREST.
 * Gọi bằng fetch nên không cần cài thêm thư viện; chạy được cả ở máy nhà lẫn
 * trong serverless của Vercel.
 *
 * Lược đồ quan hệ thật (xem schema.sql):
 *   trips ─┬─< people
 *          └─< expenses ─< expense_members >─ people
 *
 * Nhờ khoá ngoại + ON DELETE CASCADE, việc xoá người / xoá khoản chi do chính
 * Postgres bảo đảm nhất quán, không phải đọc-sửa-ghi cả cục dữ liệu như trước.
 *
 * Biến môi trường:
 *   SUPABASE_URL                 https://xxxx.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY    key service_role (chỉ ở server, không lộ ra web)
 */

const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '')
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || ''

export const isConfigured = Boolean(url && serviceKey)
export const storeLabel = isConfigured ? `supabase · ${url.replace(/^https?:\/\//, '')}` : 'chưa cấu hình'

const MISSING_CONFIG =
  'Chưa cấu hình Supabase. Cần SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY ' +
  '(ở máy nhà: tạo file .env; trên Vercel: Settings → Environment Variables). Xem README.'

/* ------------------------------ gọi PostgREST ----------------------------- */

async function rest(path, { method = 'GET', body, prefer } = {}) {
  if (!isConfigured) throw Object.assign(new Error(MISSING_CONFIG), { status: 503 })

  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : null),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  })

  if (!res.ok) {
    const text = await res.text()

    // 42P01 / PGRST205: chưa có bảng. 42703: có bảng nhưng thiếu cột mới thêm.
    // Cả hai đều do chưa chạy schema.sql, nên nói thẳng việc cần làm.
    if (/relation .* does not exist|PGRST205|42P01/i.test(text)) {
      throw Object.assign(
        new Error('Database chưa có bảng. Mở Supabase → SQL Editor và chạy file schema.sql.'),
        { status: 503 }
      )
    }
    if (/42703|column .* does not exist/i.test(text)) {
      throw Object.assign(
        new Error('Database thiếu cột mới. Mở Supabase → SQL Editor và chạy lại file schema.sql.'),
        { status: 503 }
      )
    }

    throw Object.assign(new Error(`Supabase ${res.status}: ${text}`), { status: 502 })
  }

  if (res.status === 204) return null
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

const select = (path, params) => rest(`${path}?${params}`)
const insert = (path, rows) => rest(path, { method: 'POST', body: rows, prefer: 'return=representation' })
const patch = (path, params, body) =>
  rest(`${path}?${params}`, { method: 'PATCH', body, prefer: 'return=representation' })
const remove = (path, params) => rest(`${path}?${params}`, { method: 'DELETE', prefer: 'return=minimal' })

const eq = (column, value) => `${column}=eq.${encodeURIComponent(value)}`

/* --------------------------- chuyển đổi kiểu dữ liệu --------------------------- */

const TRIP_FIELDS =
  'id,name,round_unit,created_at,updated_at,' +
  'people(id,name,created_at),' +
  'expenses(id,title,amount,payer_id,split_mode,created_at,expense_members(person_id,amount))'

/** Dòng Postgres → object mà phần còn lại của app dùng. */
function toTrip(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    roundUnit: row.round_unit,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    people: (row.people || [])
      .slice()
      .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
      .map((p) => ({ id: p.id, name: p.name })),
    expenses: (row.expenses || [])
      .slice()
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
      .map((e) => ({
        id: e.id,
        title: e.title,
        amount: Number(e.amount),
        payerId: e.payer_id || '',
        splitMode: e.split_mode === 'custom' ? 'custom' : 'even',
        participantIds: (e.expense_members || []).map((m) => m.person_id),
        // Chỉ có khi chia không đều: mỗi người một mức
        shares:
          e.split_mode === 'custom'
            ? Object.fromEntries((e.expense_members || []).map((m) => [m.person_id, Number(m.amount) || 0]))
            : null,
        createdAt: e.created_at,
      })),
  }
}

/** Đánh dấu chuyến vừa đổi, để máy khác nhận ra khi đồng bộ nền. */
const touch = (tripId) => patch('trips', eq('id', tripId), { updated_at: new Date().toISOString() })

/* --------------------------------- chuyến đi -------------------------------- */

export async function listTrips() {
  const rows = await select(
    'trips',
    'select=id,name,updated_at,created_at,people(id),expenses(amount)&order=updated_at.desc'
  )
  return (rows || []).map((t) => ({
    id: t.id,
    name: t.name,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    peopleCount: (t.people || []).length,
    expenseCount: (t.expenses || []).length,
    total: (t.expenses || []).reduce((s, e) => s + Number(e.amount), 0),
  }))
}

export async function getTrip(id) {
  const rows = await select('trips', `${eq('id', id)}&select=${TRIP_FIELDS}&limit=1`)
  return rows?.length ? toTrip(rows[0]) : null
}

export async function createTrip(name) {
  const [row] = await insert('trips', { name })
  return getTrip(row.id)
}

export async function updateTrip(id, { name, roundUnit }) {
  const body = { updated_at: new Date().toISOString() }
  if (name !== undefined) body.name = name
  if (roundUnit !== undefined) body.round_unit = roundUnit
  const rows = await patch('trips', eq('id', id), body)
  return rows?.length ? getTrip(id) : null
}

export async function deleteTrip(id) {
  const existing = await select('trips', `${eq('id', id)}&select=id&limit=1`)
  if (!existing?.length) return false
  await remove('trips', eq('id', id)) // cascade xoá luôn people / expenses / expense_members
  return true
}

/* -------------------------------- thành viên -------------------------------- */

export async function addPerson(tripId, name) {
  await insert('people', { trip_id: tripId, name })
  await touch(tripId)
  return getTrip(tripId)
}

export async function renamePerson(tripId, personId, name) {
  const rows = await patch('people', `${eq('id', personId)}&${eq('trip_id', tripId)}`, { name })
  if (!rows?.length) return null
  await touch(tripId)
  return getTrip(tripId)
}

export async function removePerson(tripId, personId) {
  const rows = await select('people', `${eq('id', personId)}&${eq('trip_id', tripId)}&select=id&limit=1`)
  if (!rows?.length) return null

  // Khoá ngoại lo phần khó: gỡ khỏi mọi khoản chi và đặt payer_id = null
  await remove('people', eq('id', personId))

  // Khoản chi nào không còn ai chia thì bỏ luôn
  const expenses = await select('expenses', `${eq('trip_id', tripId)}&select=id,expense_members(person_id)`)
  const orphans = (expenses || []).filter((e) => !e.expense_members?.length).map((e) => e.id)
  if (orphans.length) await remove('expenses', `id=in.(${orphans.join(',')})`)

  await touch(tripId)
  return getTrip(tripId)
}

/* -------------------------------- khoản chi --------------------------------- */

/** Dòng expense_members cho một khoản chi: chia đều thì amount = null. */
const memberRows = (expenseId, participantIds, splitMode, shares) =>
  participantIds.map((person_id) => ({
    expense_id: expenseId,
    person_id,
    amount: splitMode === 'custom' ? (shares?.[person_id] ?? 0) : null,
  }))

export async function addExpense(tripId, { title, amount, payerId, participantIds, splitMode, shares }) {
  const [expense] = await insert('expenses', {
    trip_id: tripId,
    title,
    amount,
    payer_id: payerId || null,
    split_mode: splitMode,
  })
  await insert('expense_members', memberRows(expense.id, participantIds, splitMode, shares))
  await touch(tripId)
  return getTrip(tripId)
}

export async function updateExpense(tripId, expenseId, changes) {
  const { title, amount, payerId, participantIds, splitMode, shares } = changes

  const body = {}
  if (title !== undefined) body.title = title
  if (amount !== undefined) body.amount = amount
  if (payerId !== undefined) body.payer_id = payerId || null
  if (splitMode !== undefined) body.split_mode = splitMode

  const rows = Object.keys(body).length
    ? await patch('expenses', `${eq('id', expenseId)}&${eq('trip_id', tripId)}`, body)
    : await select('expenses', `${eq('id', expenseId)}&${eq('trip_id', tripId)}&select=id&limit=1`)
  if (!rows?.length) return null

  if (participantIds !== undefined) {
    await remove('expense_members', eq('expense_id', expenseId))
    await insert('expense_members', memberRows(expenseId, participantIds, splitMode, shares))
  }

  await touch(tripId)
  return getTrip(tripId)
}

export async function removeExpense(tripId, expenseId) {
  const rows = await select('expenses', `${eq('id', expenseId)}&${eq('trip_id', tripId)}&select=id&limit=1`)
  if (!rows?.length) return null
  await remove('expenses', eq('id', expenseId))
  await touch(tripId)
  return getTrip(tripId)
}

/* ------------------- nhập nguyên một chuyến (dữ liệu cũ) -------------------- */

export async function importTrip({ name, roundUnit, people, expenses }) {
  const [trip] = await insert('trips', { name, round_unit: roundUnit ?? 1000 })

  const idMap = new Map()
  if (people.length) {
    const created = await insert(
      'people',
      people.map((p) => ({ trip_id: trip.id, name: p.name }))
    )
    // PostgREST trả về đúng thứ tự đã gửi
    created.forEach((row, i) => idMap.set(people[i].sourceId, row.id))
  }

  const rows = expenses
    .map((e) => ({
      source: e,
      members: e.participantSourceIds.map((id) => idMap.get(id)).filter(Boolean),
    }))
    .filter((x) => x.members.length)

  if (rows.length) {
    const created = await insert(
      'expenses',
      rows.map(({ source }) => ({
        trip_id: trip.id,
        title: source.title,
        amount: source.amount,
        payer_id: idMap.get(source.payerSourceId) || null,
      }))
    )
    const members = created.flatMap((row, i) =>
      rows[i].members.map((person_id) => ({ expense_id: row.id, person_id }))
    )
    if (members.length) await insert('expense_members', members)
  }

  return getTrip(trip.id)
}
