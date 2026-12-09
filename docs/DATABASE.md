# Database

MongoDB Atlas is the production source of truth. The API refuses to start without `MONGODB_URI`; it does not fall back to a local database, auto-seed, drop collections, or auto-create indexes in production.

| Model | Important fields | Relationships/indexes |
|---|---|---|
| User | normalized unique email, hidden bcrypt password, `role`, `accountStatus`, preferences/settings | Referenced by Trip/Favourite; role/status and created date indexed |
| Place | name/slug, city/state, categories/tags, media, attractions, transport, status | Unique slug; public compound/search indexes; referenced by Blog/Favourite |
| Blog | title/slug, place, author, tags/category, Markdown content, status | Unique slug; publication/date and text-search indexes |
| Trip | user, preferences snapshot, normalized AI plan | user + updatedAt |
| Favourite | user, place | unique user + place |
| State | name/slug, editorial fields, status | unique name and slug |
| AIChatHistory | user, city, messages | legacy collection, not used by the V2 planner |

## Schema changes in this release

- `User.role`: `user` (default) or `admin`.
- `User.accountStatus`: `active` (default) or `suspended`.
- Administrator access uses `role`. Existing legacy Boolean values are ignored.
- Added query-supporting indexes to User, Place, and Blog schemas. Because production uses `autoIndex: false`, review and create these indexes through Atlas before high traffic. Index creation is additive; do not use `syncIndexes()` blindly because it may remove unrelated indexes.

Existing accounts without the new fields behave as normal active users. Assign approved legacy administrators `{ role: "admin", accountStatus: "active" }` through Atlas.

The `experiencesettings` collection stores one `public-experience` document. Defaults apply when the document has yet to be created. Only the public feature toggles and announcement introduction are returned by the public settings endpoint.

`Trip.preferences` and `Trip.plan` are snapshots because AI output has a flexible but server-normalized shape. All personal-resource queries also include the authenticated user ID.
