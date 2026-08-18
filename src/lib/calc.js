/**
 * Toàn bộ phần tính toán của app, tách riêng khỏi giao diện.
 *
 * Quy ước:
 *   - Mỗi khoản chi được chia ĐỀU cho những người được chọn tham gia.
 *   - Người trả (payer) là người đã ứng tiền cho khoản đó.
 *   - balance = đã ứng - phải chịu.  balance > 0: được nhận lại.  balance < 0: còn nợ.
 */

/** Chỉ giữ lại các khoản chi hợp lệ (có tiền, có ít nhất 1 người tham gia còn tồn tại). */
export function validExpenses(expenses, people) {
  const ids = new Set(people.map((p) => p.id))
  return expenses
    .map((e) => ({ ...e, participantIds: e.participantIds.filter((id) => ids.has(id)) }))
    .filter((e) => e.amount > 0 && e.participantIds.length > 0)
}

/**
 * Một người phải chịu bao nhiêu trong một khoản chi.
 * Chia đều thì lấy tổng chia số người; chia riêng thì lấy đúng mức đã nhập.
 */
export function shareOf(expense, personId) {
  if (expense.splitMode === 'custom') return expense.shares?.[personId] ?? 0
  return expense.participantIds.length ? expense.amount / expense.participantIds.length : 0
}

/** Trả về { totals, byPerson } — số liệu tổng hợp cho từng người. */
export function computeBalances(expenses, people) {
  const list = validExpenses(expenses, people)

  const byPerson = new Map(
    people.map((p) => [p.id, { person: p, paid: 0, owed: 0, balance: 0, items: [] }])
  )

  for (const e of list) {
    for (const id of e.participantIds) {
      const row = byPerson.get(id)
      if (!row) continue
      const share = shareOf(e, id)
      row.owed += share
      row.items.push({ expenseId: e.id, title: e.title, share })
    }
    const payer = byPerson.get(e.payerId)
    if (payer) payer.paid += e.amount
  }

  for (const row of byPerson.values()) row.balance = row.paid - row.owed

  const totalSpent = list.reduce((s, e) => s + e.amount, 0)
  const unassigned = list
    .filter((e) => !byPerson.has(e.payerId))
    .reduce((s, e) => s + e.amount, 0)

  return {
    rows: [...byPerson.values()],
    totals: {
      totalSpent,
      unassigned, // tiền của các khoản chưa gán người trả
      expenseCount: list.length,
      average: people.length ? totalSpent / people.length : 0,
    },
  }
}

/**
 * Gợi ý chuyển khoản: ai trả ai bao nhiêu, với số lượt chuyển tối thiểu (greedy).
 * `unit` = bội số làm tròn (1 hoặc 1000).
 */
export function settle(rows, unit = 1) {
  const round = (n) => (unit > 1 ? Math.round(n / unit) * unit : Math.round(n))

  const debtors = rows
    .filter((r) => r.balance < -0.5)
    .map((r) => ({ person: r.person, amount: -r.balance }))
    .sort((a, b) => b.amount - a.amount)
  const creditors = rows
    .filter((r) => r.balance > 0.5)
    .map((r) => ({ person: r.person, amount: r.balance }))
    .sort((a, b) => b.amount - a.amount)

  const transfers = []
  let i = 0
  let j = 0
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount)
    const rounded = round(pay)
    if (rounded > 0) {
      transfers.push({ from: debtors[i].person, to: creditors[j].person, amount: rounded })
    }
    debtors[i].amount -= pay
    creditors[j].amount -= pay
    if (debtors[i].amount < 0.5) i++
    if (creditors[j].amount < 0.5) j++
  }
  return transfers
}

/** Xuất bản tóm tắt dạng text để dán vào Zalo / Messenger. */
export function summaryText({ tripName, rows, totals, transfers, fmt }) {
  const lines = []
  lines.push(`💰 ${tripName || 'Chuyến đi'}`)
  lines.push(`Tổng chi: ${fmt(totals.totalSpent)} · ${rows.length} người · ${totals.expenseCount} khoản`)
  lines.push('')
  lines.push('— Từng người —')
  for (const r of rows) {
    const tag = r.balance > 0.5 ? `được nhận ${fmt(r.balance)}` : r.balance < -0.5 ? `còn nợ ${fmt(-r.balance)}` : 'đã đủ'
    lines.push(`• ${r.person.name}: chịu ${fmt(r.owed)} · đã ứng ${fmt(r.paid)} → ${tag}`)
  }
  if (transfers.length) {
    lines.push('')
    lines.push('— Cần chuyển —')
    for (const t of transfers) lines.push(`• ${t.from.name} → ${t.to.name}: ${fmt(t.amount)}`)
  }
  return lines.join('\n')
}
