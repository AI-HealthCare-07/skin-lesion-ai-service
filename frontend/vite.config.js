import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// 도커 컨테이너(/certs) 또는 로컬 상위 폴더(../certs)에서 인증서 경로 자동 탐색
const certDir = fs.existsSync('/certs/localhost.pem')
  ? '/certs'
  : fs.existsSync('../certs/localhost.pem')
    ? '../certs'
    : null

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    ...(certDir && {
      https: {
        key: fs.readFileSync(`${certDir}/localhost-key.pem`),
        cert: fs.readFileSync(`${certDir}/localhost.pem`),
      },
    }),
  },
})