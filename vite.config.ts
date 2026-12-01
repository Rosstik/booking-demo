import { defineConfig, type Plugin, type Connect } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

/** Serves the same Hono API locally that Cloudflare Pages Functions serves in production. */
function localApi(): Plugin {
  const mw = (server: { ssrLoadModule: (id: string) => Promise<Record<string, unknown>> }): Connect.NextHandleFunction =>
    async (req, res, next) => {
      if (!req.url?.startsWith('/api')) return next()
      const { app } = (await server.ssrLoadModule('/src/api/app.ts')) as { app: { fetch: (r: Request) => Promise<Response> } }
      const chunks: Buffer[] = []
      for await (const ch of req) chunks.push(ch as Buffer)
      const body = chunks.length ? Buffer.concat(chunks) : undefined
      const r = await app.fetch(new Request(`http://localhost${req.url}`, { method: req.method, headers: req.headers as Record<string, string>, body }))
      res.statusCode = r.status
      r.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(Buffer.from(await r.arrayBuffer()))
    }
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(mw(server))
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: { include: ['src/**/*.test.ts'] },
} as never)
