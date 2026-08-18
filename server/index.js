import { app } from './app.js'
import { isConfigured, storeLabel } from './store.js'

const PORT = Number(process.env.PORT) || 3001

app.listen(PORT, '0.0.0.0', () => {
  console.log(`  API      http://localhost:${PORT}/api`)
  console.log(`  Storage  ${storeLabel}`)
  if (!isConfigured) {
    console.log('')
    console.log('  ⚠ Chưa có SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY.')
    console.log('    Tạo file .env ở thư mục gốc (xem .env.example) rồi chạy lại.')
  }
})
