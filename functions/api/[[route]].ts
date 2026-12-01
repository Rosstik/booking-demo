import { handle } from 'hono/cloudflare-pages'
import { app } from '../../src/api/app'

// Cloudflare Pages Function: every /api/* request goes to the Hono app.
export const onRequest = handle(app)
