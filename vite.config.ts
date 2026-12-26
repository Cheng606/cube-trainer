import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// The port is fixed on purpose. Chrome stores progress per address, so quietly
// moving to another port would make saved progress seem to vanish.
export default defineConfig({
  plugins: [react()],
  server: { host: 'localhost', port: 5280, strictPort: true },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
