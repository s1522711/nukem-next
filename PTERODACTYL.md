# Running nukem-next on Pterodactyl / Pelican

This guide covers deploying nukem-next on a
[Pterodactyl](https://pterodactyl.io) or [Pelican](https://pelican.dev) panel
using a generic Node.js egg. The app needs a PostgreSQL database, which runs
outside the Node.js server (see step 2).

---

## Prerequisites

- A Pterodactyl or Pelican panel with at least one node configured
- A Node.js 20+ egg (the default "Node.js Generic" egg works)
- A reachable PostgreSQL 14+ database (see step 2)
- The application source code uploaded or pulled via the file manager / git

---

## 1. Create the Server

In your panel, create a new server with the following settings:

| Setting | Value |
|---|---|
| Egg | Node.js Generic (or any Node 20+ egg) |
| Docker image | `ghcr.io/pelican-eggs/nodejs:20` (or equivalent) |
| Startup command | `npm run start` |
| Memory | 512 MB minimum, 1 GB recommended (the build needs the extra headroom) |
| Disk | 2 GB minimum |
| CPU | 100% (1 core) minimum |

---

## 2. Provision a PostgreSQL Database

Pick one of these:

- **A Postgres server on your host or network.** Create a database and a user
  for the app:
  ```sql
  CREATE USER nukem WITH PASSWORD 'a-strong-password';
  CREATE DATABASE nukem OWNER nukem;
  ```
  Make sure the node's containers can reach it: listen on an address other
  than `localhost` in `postgresql.conf`, and allow the Docker network (often
  `172.18.0.0/16` on Pterodactyl nodes) in `pg_hba.conf`. From inside the
  server, the host is usually reachable at the node's Docker gateway IP
  (for example `172.18.0.1`) rather than `localhost`.
- **A separate Postgres server in the panel**, using a PostgreSQL egg if your
  panel has one. Use that server's allocation IP and port in the URL.
- **A hosted database** such as [Neon](https://neon.tech) or Supabase. Use the
  connection strings it gives you, including `?sslmode=require`.

> On Pterodactyl, the built-in **Databases** tab only creates MySQL/MariaDB databases.
> This app's Prisma schema and migrations are for PostgreSQL, so that tab
> cannot be used.

The connection string looks like:

```
postgresql://USER:PASSWORD@HOST:5432/DATABASE
```

URL-encode any special characters in the password (for example `@` becomes
`%40`).

---

## 3. Environment Variables

Set these in the panel's **Startup** tab under "Variables" (or in a `.env`
file in `/home/container`):

| Variable | Required | Example | Notes |
|---|---|---|---|
| `DATABASE_URL` | Yes | `postgresql://nukem:secret@172.18.0.1:5432/nukem` | Connection the app uses at runtime. With a pooler (PgBouncer, Neon), use the pooled URL. |
| `DATABASE_URL_UNPOOLED` | Yes | `postgresql://nukem:secret@172.18.0.1:5432/nukem` | Direct connection used by `prisma migrate deploy`. Same as `DATABASE_URL` when there is no pooler. |
| `SESSION_SECRET` | Yes | output of `openssl rand -hex 32` | Signs session cookies. In production the app throws on login without it. Changing it logs everyone out. |
| `SECURE_COOKIES` | Yes, behind HTTPS | `true` | Marks the session cookie `Secure`. Leave unset only if you serve plain HTTP (cookies won't work over HTTP when it is `true`). |
| `NODE_ENV` | Yes | `production` | Enables Next.js production optimisations. |
| `PORT` | No | `3000` | Port Next.js listens on. Must match the panel's port allocation. |
| `HOSTNAME` | No | `0.0.0.0` | Bind address. Leave as `0.0.0.0` so the panel proxy can reach it. |
| `BLOB_READ_WRITE_TOKEN` | No | `vercel_blob_rw_...` | Store admin-uploaded product images in Vercel Blob instead of on disk (see step 6). |

---

## 4. Upload the Source Code

### Option A: via the panel file manager

1. Zip the project (excluding `node_modules/`, `.next/` and any `.env` file).
2. Upload the zip through the panel file manager and extract it.

### Option B: via git (recommended)

Most Node.js eggs have a "Git Repo Address" variable that clones the repo on
install and can pull on start. Otherwise, clone into the server's home
directory once from the panel console, and use a startup command that pulls
first:

```bash
git pull --ff-only 2>/dev/null || true && npm run start
```

---

## 5. Install, Migrate, Seed and Build

Run these once in the panel **Console** (or via a startup script):

```bash
npm install --production=false   # also runs `prisma generate`
npx prisma migrate deploy        # creates the tables in Postgres
npm run build
```

After this the `.next/` directory is present and the app is ready to serve.

### One-time database seed (optional)

To load the default product catalogue and two accounts:

```bash
npx prisma db seed
```

The seed is safe to re-run. It creates `admin` / `admin123` (admin) and
`user` / `user123`. **Log in and change both passwords immediately.**

---

## 6. Product Image Uploads

Admin-uploaded product images go to Vercel Blob when `BLOB_READ_WRITE_TOKEN`
is set. Without it they are written to `public/img/products/` inside
`/home/container`, which persists across restarts.

Next.js only serves `public/` files that existed when `npm run build` ran, so
an image uploaded on disk may not show until the next build. If you upload
images often, either set `BLOB_READ_WRITE_TOKEN` or use
`npm run build && npm run start` as the startup command.

---

## 7. Startup Command

Set the panel startup command to:

```bash
npm run start
```

`npm run start` runs `next start`, which serves the pre-built `.next/` output.
Do **not** use `npm run dev` in production: it is slower, rebuilds on every
request, and exposes source maps.

To apply migrations and rebuild automatically on each start, use:

```bash
npx prisma migrate deploy && npm run build && npm run start
```

This adds about a minute to startup but guarantees the database schema and
running code always match what is on disk.

---

## 8. Port Allocation

Allocate one TCP port for the server in the panel. Set that port as the `PORT`
environment variable (default `3000` if unset). Put a reverse proxy (nginx,
Caddy) with HTTPS in front of it; see [DOCKER.md](DOCKER.md) for example
proxy configs.

---

## 9. Egg Startup Variables (custom egg)

If you are packaging a custom egg, add these variables to the egg JSON:

```json
[
  {
    "name": "Database URL",
    "env_variable": "DATABASE_URL",
    "default_value": "postgresql://nukem:password@172.18.0.1:5432/nukem",
    "required": true
  },
  {
    "name": "Database URL (unpooled)",
    "env_variable": "DATABASE_URL_UNPOOLED",
    "default_value": "postgresql://nukem:password@172.18.0.1:5432/nukem",
    "required": true
  },
  {
    "name": "Session Secret",
    "env_variable": "SESSION_SECRET",
    "default_value": "",
    "required": true
  },
  {
    "name": "Secure Cookies",
    "env_variable": "SECURE_COOKIES",
    "default_value": "true",
    "required": false
  },
  {
    "name": "Node Environment",
    "env_variable": "NODE_ENV",
    "default_value": "production",
    "required": true
  }
]
```

---

## 10. Checklist Before First Start

- [ ] Postgres database and user exist and are reachable from the server
- [ ] `DATABASE_URL` and `DATABASE_URL_UNPOOLED` are set
- [ ] `SESSION_SECRET` is set to a long random string
- [ ] `SECURE_COOKIES=true` if served over HTTPS
- [ ] `NODE_ENV=production`
- [ ] `npm install --production=false` has been run
- [ ] `npx prisma migrate deploy` has been run (creates tables)
- [ ] `npm run build` has been run (creates `.next/`)
- [ ] Port allocation in panel matches `PORT`
- [ ] Default `admin` / `user` passwords changed (if you seeded)

---

## 11. Upgrading

When deploying a new version:

1. Upload/pull new source files.
2. In the panel console:
   ```bash
   npm install --production=false
   npx prisma migrate deploy
   npm run build
   ```
3. Restart the server from the panel.

`migrate deploy` only applies committed migrations from `prisma/migrations/`
and never resets the database. Back up first with
`pg_dump "$DATABASE_URL_UNPOOLED" > backup.sql` if you have the Postgres
client tools available.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `Error: Cannot find module '.prisma/client'` | `prisma generate` not run | Run `npx prisma generate` |
| `Environment variable not found: DATABASE_URL` (or `_UNPOOLED`) | Variable not set in panel | Add both database variables to startup variables |
| `P1001: Can't reach database server` | Wrong host, firewall or `pg_hba.conf` | Use the node's Docker gateway IP instead of `localhost`; allow the Docker subnet in `pg_hba.conf` and the firewall |
| `P1000: Authentication failed` | Wrong user/password, or unencoded special characters | Check credentials; URL-encode the password |
| `The table ... does not exist` | Migrations not applied | Run `npx prisma migrate deploy` |
| `SESSION_SECRET is not set` / 500 on login | Missing secret | Set `SESSION_SECRET` and restart |
| Login succeeds but you stay logged out | `SECURE_COOKIES=true` over plain HTTP | Serve over HTTPS, or unset `SECURE_COOKIES` |
| Uploaded product image is a broken link | Uploaded to disk after the build | Rebuild, or set `BLOB_READ_WRITE_TOKEN` |
| Port already in use | Another process on the allocated port | Check panel port allocation, restart node |
| `next: not found` | Build deps not installed | Run `npm install --production=false` (not `--production`) |
