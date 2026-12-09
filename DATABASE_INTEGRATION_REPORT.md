# TravAI MongoDB Atlas integration

## Connection and inspection

The backend connected to Atlas and selected **`travai`**. The restricted execution environment initially returned `EACCES` on MongoDB sockets. The same configuration connected successfully with network access. The server uses one Mongoose connection and disables automatic collection and index creation. The ignored backend configuration now has one MongoDB URI. The legacy destructive seed requires a separate local `travai_seed` database.

The database account could list `travai`, `easyshop`, `student_tracker`, `test`, `admin`, and `local`. Document inspection was limited to TravAI. Counts and field types below are from read-only Atlas queries. All nonempty collections were sampled in full for top-level field presence. Nested array summaries describe observed elements. Every collection has the default `_id` index.

| Collection | Documents | Observed structure and additional indexes | Website use |
| --- | ---: | --- | --- |
| `blogs` | 20 | Strings for title, slug, excerpt, content, category, author, image URL, reading time and status. ObjectId for place, numeric views, tags array and BSON dates for timestamps. Unique slug. All 20 are published, contain HTML, and link to existing places. | Travel Journal, article details, related articles and destination links |
| `places` | 21 | Name, slug, state, description, tagline, category, budget tier and status are strings. Homepage flag is boolean, rating is numeric. Arrays hold categories, tags, media, article references, attractions, hotels, foods, transport, tips, culture and reviews. Unique slug. All 21 are published and homepage-eligible. | Home, Explore, destination details and admin editing |
| `states` | 10 | String name, slug, tagline, image URL, category and status. Numeric place count and BSON timestamps. Unique name and slug. All 10 are published. | Homepage state navigation and public state endpoints |
| `users` | 15 | Identity and password fields, boolean role and premium flags, preference and settings objects, wishlist and trip arrays, and optional legacy account metadata. Mobile and several legacy settings fields are missing on some records. Unique email. | Existing authenticated profile, session and admin access |
| `aichathistories` | 0 | Indexes on city and user, plus unique user/city compound index. | Existing model. The current planner has a separate Gemini workflow. |
| `cities` | 0 | Unique name index. | None |
| `payments` | 0 | Default index only. | None |
| `travai` | 0 | Default index only. | None |

Attractions contain names, fees and timings. Hotels contain names, prices, ratings and tiers. Food entries contain names, prices and vegetarian flags. Transport entries contain type, origin and cost. Destination-to-state joins use the stored state name. For articles, the article's `place` reference is the source of truth. There is no observed featured flag or dedicated publication date on articles, so cards use the record's creation date and the journal orders newest first. Optional description and season fields on states and optional destination fields such as best time and coordinates were absent in the sample.

The inspected records include web URLs for 20 article covers, 10 state images, 61 place photos and 21 YouTube entries. Image rendering uses a local placeholder when a URL is missing or fails. Gallery arrays did not contain additional media in the inspected records.

## Application changes

| Endpoint | Behavior |
| --- | --- |
| `GET /api/blogs` | Published article listing. Supports literal text search, category, destination and sorting. The original array shape remains available. Supplying `page` returns cards, category options and pagination metadata. |
| `GET /api/blogs/:slug` | Published article, linked published destination and up to three related published articles. Reads leave the stored view count unchanged. |
| `GET /api/places` and `GET /api/places/filters` | Bounded destination paging and filter options derived from published documents. |
| `GET /api/places/:idOrSlug` and `GET /api/states/:slug` | Published destination details. Responses omit private review data. |
| `GET /api/states` | Published state navigation with validated filters. |
| `GET/POST /api/admin/blogs`, `PUT/DELETE /api/admin/blogs/:id` | JWT-protected editorial listing and validated article create, edit, publish, unpublish and delete. |

Home and Explore use Atlas for featured destinations, state navigation and filter options. The destination detail screen uses stored attractions, hotels, transport, food, videos and linked articles. The Travel Journal provides searchable, paginated cards, category filtering, related links, and loading, error and empty states. Article bodies use Marked and DOMPurify for HTML, Markdown and text rendering. The admin adds an article editor and destination controls for the stored attraction, hotel, transport and video arrays.

Bundled destination records and hardcoded state/filter lists are no longer used by Home, Explore or destination detail. The homepage hero and planner preference options are presentation and input controls. The saved-trip and favourite routes still use their existing authenticated models. Neither collection existed at inspection, so legacy embedded user arrays were kept separate from those workflows.

### Files changed

- Backend: `config/database.js`, `controllers/destinationController.js`, `middleware/errorMiddleware.js`, `models/Blog.js`, `routes/adminRoutes.js`, `routes/blogRoutes.js`, `routes/placeRoutes.js`, `routes/stateRoutes.js`, `seed_advanced.js`, `server.js`, and `tests/adminBlogs.test.js`.
- Frontend: `package.json`, `package-lock.json`, `src/App.jsx`, `src/components/blogs/{AdminBlogs,BlogCard}.jsx`, `src/components/destinations/DestinationCard.jsx`, `src/components/layout/Navbar.jsx`, `src/components/ui/{ContentImage,StatusState}.jsx`, `src/pages/{Admin,BlogDetails,Blogs,DestinationDetails,Explore,Home}.jsx`, `src/services/{adminService,blogService,destinationService}.js`, and `src/styles/global.css`.
- The duplicate local URI was removed from the ignored backend environment file.
- The public and editorial routes are documented in `docs/API_REFERENCE.md`.

## Verification

- Live Atlas API assertions covered database selection, article counts and details, search, category, pagination, related articles, validation, missing resources, unchanged view counts, destination fields, state listing, guest/member/admin authorization, and authenticated reads for profiles, trips and favourites.
- Backend source checks and both tests passed. Admin article and destination mutations were exercised through HTTP against mocked models.
- Headless Chrome verified home state and experience links, journal links, search, category filtering, pagination, HTML rendering, related articles, destination filtering and details, image loading and the broken-image fallback, light/dark mode, 390 px mobile and 768 px tablet viewports, and the admin article list and editor. Chrome reported zero page or console errors during the live website flow. Some external Unsplash image requests failed and used the fallback.
- Browser fixtures verified Markdown rendering, HTML form removal by the sanitizer and the complete planner flow through itinerary display with a mocked Gemini response.
- Frontend lint and production build passed. The frontend dependency audit found zero vulnerabilities after updating the lockfile's `cross-spawn` development dependency.

## Outstanding work and future improvements

- Use isolated fixtures to verify login, registration, saving trips and favourites end to end. Production tests used read-only Atlas operations.
- Live itinerary generation returned an upstream Gemini HTTP 503 on both attempts. The planner showed its form and the backend returned the configured temporary-unavailability message.
- Consider editorial publication dates and featured flags if the content team needs those features. Add workload-driven indexes explicitly after reviewing query plans and production change requirements.
- Replace the broad Atlas IPv4 access rule with known application egress addresses once deployment networking is confirmed.
