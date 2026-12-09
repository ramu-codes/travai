# Test report — 9 December 2026

| Feature | Test performed | Result | Remaining issue |
|---|---|---|---|
| Frontend production bundle | `npm run build` with Vite 8 | Passed | Browser rendering still needs device QA |
| Frontend static quality | `npm run lint` | Passed | None found by ESLint |
| Browser render | Running Vite/Express app captured and visually inspected in Chrome at 1440px | Passed: navigation, hero, Spotlight trigger, planner and category layout rendered cleanly | Full interactive/mobile device matrix remains manual; shared desktop control was unavailable |
| Backend syntax | `npm run check` across handwritten CommonJS | Passed | None |
| Backend tests | `node --test tests/*.test.js` | Passed: 3 tests | MongoDB integration is mocked in admin tests |
| Production dependency audit | `npm audit --omit=dev --audit-level=high` in both packages | Passed: 0 vulnerabilities in each | Re-run during every release |
| MongoDB connectivity | Read-only configured-database ping | Passed | No writes or migrations performed |
| Search API + health | Started the Express app locally against configured MongoDB; requested `/api/health` and `/api/search?q=go` | Passed: HTTP 200; 7 live suggestions across destinations, states and journals | Browser overlay E2E not run |
| Admin content authorization | Unauthenticated/user/admin mocked API flow | Passed | Live role-changing CRUD was not performed to protect existing data |
| Role and suspension enforcement | JWT middleware test reloads changed database state | Passed | None in automated scope |
| Gemini normalization | Valid structured itinerary normalization | Passed | None in unit scope |
| Live Gemini request | One bounded two-day Jaipur request with configured key | Provider returned handled HTTP 503/busy response | Live successful generation remains blocked by provider availability |
| Global search | Source/build verification of debounce, abort, grouping, keyboard navigation | Passed at build level | Live results require populated MongoDB; browser E2E not run |
| Journal filters/pagination | Source/build verification; backend returns pagination metadata | Passed at build level | Browser E2E not run |
| Vercel routing | SPA rewrite configuration inspected | Configured | Not deployed from this workspace |
| Render health/startup | Blueprint and server startup path inspected | Configured | Live Render/Atlas startup not run |
| Image behavior | Shared lazy image component plus a visual audit of representative remote files | Partial: two wrong destination images corrected and hero alt corrected | Remaining Atlas/admin media still requires a full editorial/licence review |

No live external account changes or destructive database operations were performed.
