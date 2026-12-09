# Production readiness status

TravAI is deployable as a portfolio-grade single-instance application after environment configuration and live data verification. The production build, lint, syntax checks, and automated backend tests pass. Core public discovery, database-backed search, journal filtering, AI planning boundary, authentication, owner-scoped trips, and role-protected administration are implemented.

## Ready

- Vercel/Render configuration and SPA fallback.
- Atlas-only backend connection, health reporting, graceful shutdown, CORS allowlist, security headers, bounded bodies, rate limits, and consistent errors.
- Database-managed `user`/`admin` roles with suspended-account enforcement.
- Spotlight search with debouncing, cancellation, grouped results, keyboard controls, scroll lock, focus restoration, and mobile full-screen layout.
- Journal/destination server filtering and metadata-driven pagination.
- Lazy images with meaningful text/fallback behavior.

## Must be verified before a public launch

- Real Atlas connection, index creation, data quality, and duplicate review.
- A restricted Gemini key, quota behavior, and one complete live generation/save journey.
- Every external image's subject, availability, resolution, and licence; move production uploads to Cloudinary or equivalent persistent storage.
- Browser console/network and responsive visual QA at all requested widths.
- Live administrator CRUD, CORS, Vercel deep links, Render cold starts, and custom-domain HTTPS.

The app should not be described as fully production-verified until those credential- and deployment-dependent checks pass.
