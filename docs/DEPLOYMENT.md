# Production deployment

## 1. MongoDB Atlas

Create a database user with access only to the TravAI database, restrict network access to the Render service where practical, and copy the SRV connection string into Render as `MONGODB_URI`. Do not run either seed script against production without reviewing its target and content. Existing collections are never dropped by application startup.

## 2. Backend on Render

The repository includes `render.yaml`. Manual settings are:

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Runtime | Node |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check | `/api/health` |

Required variables: `NODE_ENV=production`, `MONGODB_URI`, a random `JWT_SECRET` of at least 32 characters, and `CLIENT_URL=https://your-vercel-domain.example`. Add comma-separated preview/custom domains only when deliberately allowed. `PORT` is supplied by Render.

For AI planning add `GEMINI_API_KEY`; `GEMINI_MODEL` and `GEMINI_TIMEOUT_MS` are optional. The Node backend calls Gemini directly—there is no separate Python/FastAPI runtime. For persistent admin uploads configure all three `CLOUDINARY_*` credentials; Render's ordinary local filesystem is ephemeral.

After deployment, confirm `GET https://your-api.example/api/health` returns HTTP 200 with `database: "available"`.

## 3. Frontend on Vercel

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Framework | Vite |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |

Set `VITE_API_URL=https://your-api.example/api` before the build. Never create `VITE_` variables for MongoDB, JWT, Gemini, or Cloudinary secrets. `frontend/vercel.json` rewrites non-API paths to `index.html`, so direct visits to journal, destination, account, and admin routes work.

## 4. Release verification

1. Confirm Atlas connectivity through `/api/health`.
2. Load the Vercel site and verify browser requests target the Render HTTPS origin, never localhost.
3. Test registration, login/logout, destination and journal search, AI errors/success, save/delete trip, and image fallback behavior.
4. Assign one administrator through Atlas and test destination/article CRUD plus suspension authorization.
5. Verify an unlisted Origin receives no CORS access and that logs contain no tokens or secrets.
6. Check 320, 375, 390, 430, 768, 1024, 1280, 1440, and 1920px layouts in real browsers.

One API instance matches the current memory-backed rate limiter. Horizontal scaling requires a compatible shared limiter store; Redis is not otherwise required by TravAI.
