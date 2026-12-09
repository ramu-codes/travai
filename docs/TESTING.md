# Testing

## Automated commands

| Command | What it verifies |
|---|---|
| `frontend: npm run build` | JSX, imports, CSS/Tailwind processing and production bundles |
| `frontend: npm run lint` | JavaScript quality and React hooks rules |
| `backend: npm run check` | Syntax of all handwritten backend JavaScript |
| `backend: npm test` | Admin authorization/content operations, role suspension, and Gemini response normalization without network access |

All four passed on 9 December 2026. See `TEST_REPORT.md` for exact verified and blocked scopes.

## Manual test matrix

- Guest: home → filter Explore → destination → planner → result.
- Theme: System/Light/Dark persistence and OS preference reaction.
- Auth: registration validation, duplicate email, invalid login, reload restoration and logout.
- Redirect: favourite/save as guest → login → prior page.
- Ownership: user A cannot read/delete user B's trip IDs.
- AI: missing key, quota 429, timeout, malformed response and valid response.
- Responsive: 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920px; keyboard through navigation, Spotlight, forms and modals.

## Current verification limitation

No supported browser controller or installed headless browser was available in the implementation environment. The production build was inspected, but screenshot-level rendering and live external-service flows were not claimed.
