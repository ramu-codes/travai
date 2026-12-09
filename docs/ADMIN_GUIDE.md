# Admin guide

TravAI exposes the administrator console at `/admin`. The API reloads the account on each protected request and checks `role` and `accountStatus`. Registration creates a regular user. Existing documents that only have the legacy Boolean field need an explicit Atlas role assignment.

## Assign an administrator in MongoDB Atlas

1. Register normally through TravAI so the password is hashed by the application.
2. In Atlas, open the project and choose **Database → Browse Collections**.
3. Open the TravAI database, then the `users` collection.
4. Find the account by its normalized email address.
5. Edit only `role`, changing it from `user` to `admin`, and save. Ensure `accountStatus` is `active`.
6. Log out and log back in (or refresh the session). The backend evaluates the database role on every protected request, while logging in again refreshes the navigation state.
7. Open `/admin`.

To revoke access, set `role` to `user`. To block protected operations, set `accountStatus` to `suspended`. If the link is missing after signing in, verify the frontend’s `VITE_API_URL`, then confirm that this Render service’s `MONGODB_URI` names the same database and `users` collection you edited. Check the signed-in account’s `GET /api/auth/profile` response for the exact role and status.

The public workspace at `/admin/demo` uses temporary fictional records and the same presentation components. Its changes are discarded on leaving the route. The real dashboard’s Settings tab saves public experience settings through the protected API.

## Optional local provisioning

For a local/demo database only, set `DEMO_ADMIN_NAME`, `DEMO_ADMIN_EMAIL`, and `DEMO_ADMIN_PASSWORD` in the current shell, then run `npm run seed:admin` from `backend`. The script does not contain credentials and updates the matching account idempotently.

## Console sections

- Overview: real user, destination, publication, article, state, and saved-trip counts.
- Destinations: search, create, edit, publish/draft, and delete records with confirmation.
- Articles: create/edit Markdown, link a destination, manage tags/categories, preview through the public article route, and publish/draft.
- Users: promote/demote, activate/suspend, or delete accounts. Password data is never returned.
- System: health and database-content status.

The API prevents an administrator changing or suspending their own account and prevents removing the final canonical administrator. State deletion is refused while destinations still reference that state.
