/**
 * Điểm vào cho Vercel Serverless Function.
 *
 * vercel.json chuyển mọi đường dẫn /api/... về đúng file này (giữ nguyên URL gốc),
 * rồi Express tự định tuyến như khi chạy ở máy nhà.
 *
 * Lưu ý: KHÔNG dùng tên file catch-all kiểu api/[...path].js — ngoài Next.js nó chỉ
 * khớp được một tầng đường dẫn, nên /api/trips chạy mà /api/trips/<id> trả 404.
 */
import { app } from '../server/app.js'

export default app
