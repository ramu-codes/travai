# Product experience

The shared website layout owns the welcome, announcement and cross-route tour. The tour follows stable `data-tour` targets across lazy routes and positions a native dialog beside the visible highlight. The `travai-onboarding-v1` browser key stores dismissal, progress and completion. Use the footer or account menu to open the tour again.

The demo at `/admin/demo` injects an in-memory adapter into the same dashboard and article editor used by `/admin`. Sample changes are discarded when the demo unmounts. The real dashboard uses the authorized Express endpoints, including the settings write endpoint. Public settings are read from `GET /api/experience`.

Copilot keeps conversation state in memory while navigating the website. Travel questions use `POST /api/ai/assistant`, and structured plans use the existing `POST /api/ai/plans`. Both share the server-side Gemini integration and the guest AI rate limit. The assistant endpoint accepts a bounded question and recent turns and can load public destination or article context. The frontend sanitizes Markdown and uses the existing full-plan route and save workflow.

Deploy with the existing Vercel and Render settings. The browser requires `VITE_API_URL` pointing at the backend’s `/api` base. The backend uses the existing `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, and Gemini variables. There are no new deployment variables.

For a fixture-based browser smoke test, set `VITE_API_URL=/api` for a local test build only, run `npm run build` from `frontend`, set `TRAVAI_CHROME` to the Chrome executable and run `node scripts/experience-smoke.mjs`. Run `npm run lint` in the frontend and `npm run check` and `npm test` in the backend.

## Verification

| Area | Executed check | Result |
| --- | --- | --- |
| Build and lint | Vite production build and ESLint | Passed |
| Backend | JavaScript syntax check and four automated tests | Passed |
| Onboarding and assistant | Headless Chrome checked welcome, announcement dismissal, route changes, assistant conversation, and full-plan handoff using fixtures | Passed |
| Demo | Chrome edited a destination, created an article, suspended a sample account, opened the guided tour, verified reset, and checked horizontal overflow at 320, 375, 390, 430, 768, 1024 and 1440 px | Passed with zero protected admin API calls |
| Admin authorization | Browser restored regular and admin fixture accounts, ignored cached role data, and rendered the admin link and account menu for the canonical admin role | Passed |
| Configured MongoDB | Local backend returned HTTP 200 for health/settings and HTTP 401 for an unauthenticated admin request | Passed. The configured `users` collection had no non-suspended account with the exact admin role |
| Live assistant | One fictional travel question through the local backend and configured Gemini provider | HTTP 200 with a response |

Production account login, live admin write persistence, deployed Vercel/Render routing, and physical mobile keyboard behavior were not exercised.

## Files

- Layout and interactions use `AppLayout.jsx`, `ProductExperience.jsx`, `FloatingAssistant.jsx`, `Navbar.jsx`, `AccountMenu.jsx`, `Footer.jsx`, `SpotlightSearch.jsx`, and `global.css`.
- Route and dashboard changes use `App.jsx`, `Admin.jsx`, `AdminDemo.jsx`, `AdminStates.jsx`, `AdminBlogs.jsx`, `ExperienceSettings.jsx`, `adminService.js`, and `adminDemoAdapter.js`.
- Authentication changes use `AuthContext.jsx`, `AdminRoute.jsx`, `Profile.jsx`, and the server’s user model, auth controller, validator, middleware, response serializer and admin routes.
- Server settings and Gemini work use `ExperienceSettings.js`, `server.js`, `aiRoutes.js`, and `geminiService.js`. The browser services use `api.js` and `tripService.js`.
- Verification uses `frontend/scripts/experience-smoke.mjs`, `backend/tests/authorization.test.js`, and the admin content API smoke test.
