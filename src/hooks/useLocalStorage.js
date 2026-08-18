import { useEffect, useState } from 'react'

/** State đồng bộ xuống localStorage — mở lại trình duyệt là dữ liệu vẫn còn. */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = window.localStorage.getItem(key)
      return stored != null ? JSON.parse(stored) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* hết quota hoặc chế độ ẩn danh — bỏ qua */
    }
  }, [key, value])

  return [value, setValue]
}
