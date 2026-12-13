
# World Class Properties Kenya — Real Estate Website

A full-stack real estate website built with **Node.js + Express** and a lightweight file-based database (JSON). It includes property listings, photo galleries, search/filtering, lead capture, and an admin dashboard for managing listings and inquiries.

## Features

- **Property listings & galleries**: Browse homes, apartments, and land with price, location, description, features, and photo galleries.
- **Search & filters**: Filter by keyword, location, property type, status, price range, bedrooms, bathrooms, and area. Sort by featured, newest, price, or size.
- **Property detail pages**: Dedicated page per listing with image gallery/lightbox, key facts, feature list, and a location map embed.
- **Lead capture & management**: Contact/inquiry form and viewing request forms. Submissions are stored and manageable in the admin dashboard.
- **Admin dashboard**: Password-protected (admin key) area to create, edit, and delete listings, upload photos, and track lead status.
- **Backend & persistence**: Express API + JSON database (`data/db.json`) with uploaded images stored in `uploads/`. Easy to deploy and swap for a real database (e.g., SQLite/Postgres/Appwrite) later.

## Project structure

```text
real-estate-site/
├── server.js           # Express server + API + file DB
├── package.json
├── data/
│   └── db.json         # Auto-created on first run (seeded listings)
├── uploads/            # Uploaded property images
└── public/
    ├── index.html      # Home/listings page
    ├── property.html   # Property detail page
    ├── admin.html      # Admin dashboard
    ├── styles.css      # Shared styles
    ├── app.js          # Home page logic
    ├── property.js     # Property detail logic
    └── admin.js        # Admin dashboard logic
```

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Run the server

```bash
npm start
```

The site will be available at:

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin.html

### 3. Admin access

The admin dashboard is protected by an admin key.

- **Default key:** `haven-admin-2026`
- **Change it:** set the `ADMIN_KEY` environment variable before starting:

```bash
ADMIN_KEY="your-secure-key" npm start
```

## API overview

### Public
- `GET /api/properties` — list properties (supports filters via query params)
- `GET /api/properties/:id` — get a single property
- `POST /api/leads` — submit an inquiry/viewing request
- `GET /api/meta` — locations/types/statuses for filters

### Admin (requires `x-admin-key` header)
- `POST /api/admin/login` — validate admin key
- `GET /api/admin/properties` — list all properties
- `POST /api/admin/properties` — create a property
- `PUT /api/admin/properties/:id` — update a property
- `DELETE /api/admin/properties/:id` — delete a property
- `POST /api/admin/upload` — upload images (multipart form field: `images`)
- `GET /api/admin/leads` — list leads
- `PATCH /api/admin/leads/:id` — update lead status
- `DELETE /api/admin/leads/:id` — delete a lead

## Deployment notes

- Set a strong `ADMIN_KEY` in production.
- For persistent deployments, ensure the `data/` and `uploads/` directories are stored on a persistent volume.
- To use a managed backend (e.g., **Appwrite**, Supabase, or a SQL database), replace the JSON read/write helpers in `server.js` with your database client. The frontend API contract can remain the same.
- Serve behind HTTPS in production (via a reverse proxy like Nginx/Caddy or your platform's TLS).

## Customization

- **Branding:** update the name/logo/colors in `public/styles.css` and the HTML files.
- **Seed listings:** edit `seedDb()` in `server.js` (or delete `data/db.json` to regenerate).
- **Contact details:** update the phone/email/address in the HTML files.
