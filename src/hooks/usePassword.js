import { useCallback, useEffect, useRef, useState } from 'react'
import { api, hasEditPassword, setEditPassword } from '../lib/api.js'

/**
 * Khoá các thao tác sửa/xoá bằng mật khẩu.
 *
 * Máy chủ mới là nơi kiểm tra thật (xem EDIT_PASSWORD trong server/app.js);
 * chỗ này chỉ lo phần hỏi và nhớ mật khẩu cho đỡ phải gõ lại.
 *
 *   const pw = usePassword()
 *   if (await pw.unlock()) { ...làm việc... }
 */
export function usePassword() {
  const [enabled, setEnabled] = useState(false)
  const [unlocked, setUnlocked] = useState(hasEditPassword())
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const pending = useRef(null)

  useEffect(() => {
    api
      .health()
      .then((h) => setEnabled(Boolean(h?.lock)))
      .catch(() => {})
  }, [])

  /** Trả về true nếu được phép làm tiếp. Nếu chưa mở khoá thì hiện hộp thoại. */
  const unlock = useCallback(() => {
    if (!enabled || unlocked) return Promise.resolve(true)
    setError('')
    setAsking(true)
    return new Promise((resolve) => {
      pending.current = resolve
    })
  }, [enabled, unlocked])

  const submit = useCallback(async (value) => {
    setChecking(true)
    setError('')
    try {
      await api.checkPassword(value)
      setEditPassword(value)
      setUnlocked(true)
      setAsking(false)
      pending.current?.(true)
      pending.current = null
    } catch (err) {
      setError(err.status === 403 || err.status === 401 ? 'Mật khẩu không đúng' : err.message)
    } finally {
      setChecking(false)
    }
  }, [])

  const cancel = useCallback(() => {
    setAsking(false)
    setError('')
    pending.current?.(false)
    pending.current = null
  }, [])

  /** Mật khẩu đổi ở máy chủ thì bắt nhập lại. */
  const forget = useCallback(() => {
    setEditPassword('')
    setUnlocked(false)
  }, [])

  return { enabled, unlocked, asking, error, checking, unlock, submit, cancel, forget }
}
