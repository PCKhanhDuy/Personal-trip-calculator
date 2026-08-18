import { app } from './app.js'
import { store } from './store/index.js'

const PORT = Number(process.env.PORT) || 3001

app.listen(PORT, '0.0.0.0', () => {
  console.log(`  API      http://localhost:${PORT}/api`)
  console.log(`  Storage  ${store.label}`)
})
