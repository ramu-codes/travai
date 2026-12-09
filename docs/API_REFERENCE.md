# API Reference

Base path: `/api`. JSON errors use `{ "message": "...", "details": optional }`.

| Method | Endpoint | Auth | Purpose | Common responses |
|---|---|---:|---|---|
| GET | `/health` | No | Service and database availability metadata | 200, 503 |
| POST | `/auth/register` | No | Create account; body: name, email, password, optional mobile | 201, 400, 409, 429 |
| POST | `/auth/login` | No | Return safe user and JWT | 200, 400, 401, 429 |
| GET | `/auth/profile` | Yes | Restore current user | 200, 401 |
| PUT | `/auth/profile` | Yes | Update name/mobile/preferences | 200, 400, 401 |
| PUT | `/auth/settings` | Yes | Update notification settings | 200, 401 |
| GET | `/places` | No | Published destinations with search, state, category, budget, sort, page, limit and showOnHomepage filters | 200, 400 |
| GET | `/places/filters` | No | Available state, category and budget filters | 200 |
| GET | `/places/:idOrSlug` | No | One published destination | 200, 404 |
| GET | `/states` | No | Published states with optional search, category and season filters | 200, 400 |
| GET | `/states/:slug` | No | Published state and its published destinations | 200, 404 |
| GET | `/blogs` | No | Published articles with search, category, placeId, sort and limit filters | 200, 400 |
| GET | `/blogs/:slug` | No | Published article, destination and related articles | 200, 404 |
| GET | `/search?q=go` | No | Grouped, database-backed destination/state/journal/category suggestions | 200, 400 |
| GET / POST | `/admin/blogs` | Admin | List or create articles | 200, 201, 400, 401, 403, 409 |
| PUT / DELETE | `/admin/blogs/:id` | Admin | Edit, publish, unpublish or delete an article | 200, 400, 401, 403, 404, 409 |
| PUT | `/admin/users/:id/role` | Admin | Set role to `user` or `admin` | 200, 400, 401, 403, 404 |
| PUT | `/admin/users/:id/status` | Admin | Set account status to `active` or `suspended` | 200, 400, 401, 403, 404 |
| POST | `/ai/plans` | No | Generate validated plan from preferences | 200, 400, 429, 502, 503, 504 |
| POST | `/ai/generate-itinerary` | No | Backward-compatible alias for plan generation | Same as above |
| GET | `/trips` | Yes | List current user's trips | 200, 401 |
| POST | `/trips` | Yes | Save validated preferences + plan | 201, 400, 401 |
| DELETE | `/trips/:id` | Yes | Delete current user's trip | 204, 401, 404 |
| GET | `/trips/favourites/list` | Yes | List populated favourite places | 200, 401 |
| POST | `/trips/favourites/:placeId` | Yes | Add published destination | 201, 401, 404 |
| DELETE | `/trips/favourites/:placeId` | Yes | Remove favourite | 204, 401 |

Example planner body:

```json
{
  "startingLocation": "Pune",
  "destination": "Munnar",
  "days": 5,
  "travellers": 2,
  "budget": 45000,
  "interests": ["Nature"],
  "environment": "Mountains",
  "travelStyle": "Balanced",
  "transport": "Flexible"
}
```

The blog listing returns an array by default. Supplying a 1-based `page` returns an object with `items`, `categories`, and `pagination`. Article detail returns the article fields plus `related`.

Admin and upload mutations require `requireAdmin`.
