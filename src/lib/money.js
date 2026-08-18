const vnd = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 })

/** 1234567 -> "1.234.567 đ" */
export function formatVND(n) {
  return `${vnd.format(Math.round(n || 0))} đ`
}

/** 1234567 -> "1.234.567" (không kèm đơn vị) */
export function formatNumber(n) {
  return vnd.format(Math.round(n || 0))
}

/** 1234567 -> "1,23tr" — dùng cho ô thống kê nhỏ */
export function formatShort(n) {
  const v = Math.round(n || 0)
  const abs = Math.abs(v)
  if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1).replace('.', ',')}tr`
  if (abs >= 10_000) return `${Math.round(v / 1000)}k`
  return vnd.format(v)
}

/**
 * Đọc số tiền người dùng gõ tay. Chấp nhận:
 *   "500000" | "500.000" | "500,000" | "500 000" | "500k" | "1tr" | "1,5tr" | "2m"
 * Trả về số nguyên đồng, hoặc 0 nếu không đọc được.
 */
export function parseAmount(input) {
  if (typeof input === 'number') return Math.max(0, Math.round(input))
  const raw = String(input ?? '').trim().toLowerCase().replace(/\s+/g, '')
  if (!raw) return 0

  const suffix = raw.match(/(tr|trieu|triệu|m|k|ngan|ngàn|nghìn|nghin)$/)
  if (suffix) {
    const unit = /^(tr|trieu|triệu|m)$/.test(suffix[1]) ? 1_000_000 : 1_000
    // phần số đứng trước hậu tố: "1,5" hoặc "1.5" đều là số thập phân
    const numPart = raw.slice(0, raw.length - suffix[1].length).replace(',', '.')
    const value = parseFloat(numPart)
    return Number.isFinite(value) ? Math.max(0, Math.round(value * unit)) : 0
  }

  // Không có hậu tố: mọi dấu chấm/phẩy đều coi là dấu phân cách hàng nghìn
  const digits = raw.replace(/[^\d]/g, '')
  const value = parseInt(digits, 10)
  return Number.isFinite(value) ? Math.max(0, value) : 0
}
