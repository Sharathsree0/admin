# Misbah Admin – B2B Wholesale

Admin panel for the wholesale storefront. Only admins sign in (storefront has no accounts).

## Run
```bash
npm install
npm run dev          # http://localhost:3000  (backend defaults to http://localhost:5000)
```
Production: the backend defaults to https://apx.ptmisbahftc.com. Override with `BACKEND_URL`
(set it BEFORE `npm run build`; Next bakes the proxy rewrites in at build time).

## Pages -> API
| Page | Endpoints |
|------|-----------|
| `/login` | `POST /api/auth/login` (via local route that sets the `token` cookie), `POST /api/auth/logout` |
| `/` Dashboard | `GET /api/dashboard/overview?weekOffset=0` |
| `/products` | `GET/POST /api/products`, `PUT/DELETE /api/products/:id` (form-data: name, category, description, moq, contact_phone, contact_email, image) |
| `/inquiries` | `GET /api/inquiries`, `PATCH /api/inquiries/:id/status`, `DELETE /api/inquiries/:id` |
| `/community` (Video Showcase) | `GET/POST /api/community` (form-data: media, content, product_id), `DELETE /api/community/:id` |

Removed (retail only): Orders, Product Comments, Customer Ratings, Stock Alerts.

Shared helpers: `src/utils/helpers.ts`. `/uploads/*` is proxied to the backend so images/videos load in dev and prod.
If a response field is named differently from what the pages expect, adjust `normalizeStats` in `src/app/page.tsx`
or the interfaces at the top of each page.
