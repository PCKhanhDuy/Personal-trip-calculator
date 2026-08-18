/**
 * Điểm vào cho Vercel Serverless Function.
 *
 * Tên file dạng catch-all nên MỌI đường dẫn /api/... đều rơi vào đây và giữ nguyên
 * URL gốc, để Express tự định tuyến như khi chạy ở máy nhà.
 */
import { app } from '../server/app.js'

export default app
