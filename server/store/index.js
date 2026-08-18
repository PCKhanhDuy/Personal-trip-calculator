import { createFileStore } from './file.js'
import { createRedisStore, redisConfig } from './redis.js'
import { createSupabaseStore, supabaseConfig } from './supabase.js'

/**
 * Chọn nơi lưu dữ liệu theo biến môi trường:
 *   1. Supabase  — có SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY  (khuyến nghị khi deploy)
 *   2. Upstash   — có KV_REST_API_URL + KV_REST_API_TOKEN
 *   3. File      — mặc định khi chạy ở máy nhà: server/db.json
 *
 * Trên môi trường serverless (Vercel) ổ đĩa chỉ đọc, nên nếu không cấu hình
 * Supabase/Upstash thì phải báo lỗi rõ ràng thay vì âm thầm mất dữ liệu.
 */

const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)

function pick() {
  const supabase = supabaseConfig()
  if (supabase) return createSupabaseStore(supabase)

  const redis = redisConfig()
  if (redis) return createRedisStore(redis)

  if (isServerless) {
    const message =
      'Chưa cấu hình cơ sở dữ liệu. Trên Vercel không ghi file được — hãy thêm biến môi trường ' +
      'SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY (xem README).'
    const fail = async () => {
      throw Object.assign(new Error(message), { status: 503 })
    }
    return {
      label: 'chưa cấu hình',
      listTrips: fail,
      getTrip: fail,
      createTrip: fail,
      mutateTrip: fail,
      deleteTrip: fail,
    }
  }

  return createFileStore()
}

export const store = pick()
