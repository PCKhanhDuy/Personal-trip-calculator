import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api.js'
import { useLocalStorage } from './useLocalStorage.js'

const POLL_MS = 5000

/**
 * Quản lý toàn bộ dữ liệu chuyến đi: danh sách chuyến, chuyến đang mở, và mọi
 * thao tác thêm/sửa/xoá. Mỗi thao tác gọi API rồi nhận về nguyên bản chuyến mới,
 * nên máy này sửa thì máy kia thấy ngay ở lần đồng bộ kế tiếp.
 */
export function useTrip() {
  const [trips, setTrips] = useState([])
  const [tripId, setTripId] = useLocalStorage('trip.currentId', null)
  const [trip, setTrip] = useState(null)
  const [status, setStatus] = useState('loading') // loading | idle | saving | offline
  const [error, setError] = useState(null)
  const busy = useRef(0)

  const applyTrip = useCallback(
    (next) => {
      setTrip(next)
      setTrips((prev) => {
        const summary = {
          id: next.id,
          name: next.name,
          updatedAt: next.updatedAt,
          peopleCount: next.people.length,
          expenseCount: next.expenses.length,
          total: next.expenses.reduce((s, e) => s + e.amount, 0),
        }
        const rest = prev.filter((t) => t.id !== next.id)
        return [summary, ...rest]
      })
    },
    []
  )

  /** Bọc mọi lời gọi API: bật cờ đang lưu, bắt lỗi, cập nhật state. */
  const run = useCallback(
    async (fn) => {
      busy.current += 1
      setStatus('saving')
      setError(null)
      try {
        const result = await fn()
        if (result?.trip) applyTrip(result.trip)
        return result
      } catch (err) {
        // Sai/thiếu mật khẩu không phải mất mạng — để hộp thoại mật khẩu lo
        const authIssue = err.status === 401 || err.status === 403
        if (!authIssue) {
          setError(err.message)
          setStatus('offline')
        }
        throw err
      } finally {
        busy.current -= 1
        if (busy.current === 0) setStatus((s) => (s === 'offline' ? s : 'idle'))
      }
    },
    [applyTrip]
  )

  /* ------- nạp lần đầu: lấy danh sách, mở chuyến gần nhất, tạo mới nếu chưa có ------- */
  useEffect(() => {
    let cancelled = false

    async function boot() {
      try {
        const { trips: list } = await api.listTrips()
        if (cancelled) return
        setTrips(list)

        let openId = list.some((t) => t.id === tripId) ? tripId : list[0]?.id

        if (!openId) {
          const legacy = readLegacyLocalTrip()
          const created = legacy
            ? await api.importTrip(legacy)
            : await api.createTrip('Chuyến đi đầu tiên')
          if (cancelled) return
          if (legacy) clearLegacyLocalTrip()
          openId = created.trip.id
          setTrips((prev) => [{ ...created.trip, peopleCount: created.trip.people.length }, ...prev])
          applyTrip(created.trip)
          setTripId(openId)
          setStatus('idle')
          return
        }

        const { trip: full } = await api.getTrip(openId)
        if (cancelled) return
        setTrip(full)
        setTripId(openId)
        setStatus('idle')
      } catch (err) {
        if (!cancelled) {
          setError(err.message)
          setStatus('offline')
        }
      }
    }

    boot()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ------- đồng bộ định kỳ để thấy thay đổi từ máy/điện thoại khác ------- */
  useEffect(() => {
    if (!tripId) return undefined

    const timer = setInterval(async () => {
      if (busy.current > 0 || document.hidden) return
      try {
        const { trip: fresh } = await api.getTrip(tripId)
        setTrip((current) => (current && current.updatedAt === fresh.updatedAt ? current : fresh))
        setStatus((s) => (s === 'offline' ? 'idle' : s))
        setError(null)
      } catch {
        /* mạng chập chờn — lần sau thử lại */
      }
    }, POLL_MS)

    return () => clearInterval(timer)
  }, [tripId])

  /* --------------------------- thao tác --------------------------- */

  const selectTrip = useCallback(
    async (id) => {
      setTripId(id)
      setStatus('loading')
      try {
        const { trip: full } = await api.getTrip(id)
        setTrip(full)
        setStatus('idle')
      } catch (err) {
        setError(err.message)
        setStatus('offline')
      }
    },
    [setTripId]
  )

  const createTrip = useCallback(
    async (name) => {
      const { trip: created } = await run(() => api.createTrip(name))
      setTripId(created.id)
      return created
    },
    [run, setTripId]
  )

  const deleteTrip = useCallback(
    async (id) => {
      await run(() => api.deleteTrip(id).then(() => ({})))
      const rest = trips.filter((t) => t.id !== id)
      setTrips(rest)
      if (id === tripId) {
        if (rest[0]) await selectTrip(rest[0].id)
        else {
          const { trip: created } = await run(() => api.createTrip('Chuyến đi mới'))
          setTripId(created.id)
        }
      }
    },
    [run, trips, tripId, selectTrip, setTripId]
  )

  const actions = {
    renameTrip: (name) => run(() => api.updateTrip(tripId, { name })),
    setRoundUnit: (roundUnit) => run(() => api.updateTrip(tripId, { roundUnit })),
    addPerson: (name) => run(() => api.addPerson(tripId, name)),
    renamePerson: (personId, name) => run(() => api.renamePerson(tripId, personId, name)),
    removePerson: (personId) => run(() => api.removePerson(tripId, personId)),
    addExpense: (expense) => run(() => api.addExpense(tripId, expense)),
    updateExpense: (expenseId, patch) => run(() => api.updateExpense(tripId, expenseId, patch)),
    removeExpense: (expenseId) => run(() => api.removeExpense(tripId, expenseId)),
  }

  return { trips, trip, tripId, status, error, selectTrip, createTrip, deleteTrip, ...actions }
}

/* ---- chuyển dữ liệu cũ còn kẹt trong localStorage sang máy chủ (chạy 1 lần) ---- */

function readLegacyLocalTrip() {
  try {
    const people = JSON.parse(localStorage.getItem('trip.people') || '[]')
    const expenses = JSON.parse(localStorage.getItem('trip.expenses') || '[]')
    if (!people.length && !expenses.length) return null
    return {
      name: JSON.parse(localStorage.getItem('trip.name') || '"Chuyến đi cũ"'),
      roundUnit: JSON.parse(localStorage.getItem('trip.roundUnit') || '1000'),
      people,
      expenses,
    }
  } catch {
    return null
  }
}

function clearLegacyLocalTrip() {
  for (const key of ['trip.people', 'trip.expenses', 'trip.name', 'trip.roundUnit']) {
    localStorage.removeItem(key)
  }
}
