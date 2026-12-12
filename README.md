# nukem-next

**NUKEM_COMMAND** is a parody online shop for nuclear weapons (and a few
in-jokes). It is a full-stack Next.js app with accounts, a cart, checkout,
reviews, coupons and an admin panel, plus a pile of easter eggs.

Live: <https://nukem-next.vercel.app>

> Nothing here is real. No weapons, no payments: the "card" field only keeps
> the last four digits for show.

## Features

- **Shop**: product listing, product pages, slide-out cart, multi-step
  checkout (details, payment, two-key launch) and a confirmation page with
  live shipment tracking on a world map.
- **Accounts**: register, log in, change password, and a user control panel
  with order history and achievements.
- **Reviews**: rate items on blast radius and subtlety.
- **Coupons**: percent off, fixed amount off, or a free item; with expiry and
  usage limits.
- **Fun stuff**: a DEFCON meter driven by recent orders, a purchase ticker,
  achievements with toast notifications, a Konami-code unlock for classified
  items, a secret page, and cyber-style page transitions.
- **Admin panel** (`/admin`): manage users, items (with image upload),
  coupons, reviews and the DEFCON level.
- **Android app** (`android/`): a native Kotlin and Jetpack Compose client
  for the shop, cart, checkout, orders and account. See
  [android/README.md](android/README.md).

## Stack

| Area | Choice |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) App Router, React 19, server actions |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL through Prisma 6 (Neon on Vercel, `postgres:17` in Docker) |
| Auth | JWT session cookies signed with [`jose`](https://github.com/panva/jose), salted scrypt password hashes |
| Images | Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, otherwise `public/img/products` |
| Analytics | Vercel Analytics |
| Tests | [Vitest](https://vitest.dev) unit tests for pricing and coupons |
| Mobile | Native Android app in `android/` (Kotlin, Jetpack Compose, Material 3) using the JSON API in `src/app/api/v1` |

### Project layout

```
prisma/
  schema.prisma     data model
  migrations/       SQL migrations (applied with `prisma migrate deploy`)
  seed.ts           default users and product catalogue
src/
  app/              routes (pages) and app/actions (server actions)
  app/api/v1/       JSON API for the Android app (Bearer-token auth)
  components/       React components
  lib/              session, Prisma client, coupons, DEFCON, achievements, ...
public/             static images and sounds
android/            native Android app (Gradle project)
```

## Local development

You need Node.js 20+ and a Postgres database. The quickest way to get one is
the `db` service from the bundled compose file:

```sh
docker compose up -d db
```

Create a `.env` file in the project root:

```sh
DATABASE_URL="postgresql://nukem:nukem@localhost:5432/nukem"
DATABASE_URL_UNPOOLED="postgresql://nukem:nukem@localhost:5432/nukem"
```

Then install, migrate, seed and run:

```sh
npm install            # also runs `prisma generate`
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open <http://localhost:3000>.

The seed is safe to re-run and creates two accounts:

| Username | Password | Role |
|---|---|---|
| `admin` | `admin123` | admin |
| `user` | `user123` | customer |

**Change both passwords right away on any deployment that is reachable from
the internet.**

### Changing the schema

Edit `prisma/schema.prisma`, then create a migration:

```sh
npx prisma migrate dev --name describe_your_change
```

Commit the new folder under `prisma/migrations/`. Deployments apply it with
`prisma migrate deploy`.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests |
| `npx prisma db seed` | Load default users and products |
| `npx prisma studio` | Browse the database in a web UI |

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres connection string used by the app. On Neon this is the pooled URL. |
| `DATABASE_URL_UNPOOLED` | Yes | Direct (non-pooled) connection used by Prisma migrations. Can be the same as `DATABASE_URL` when there is no pooler. |
| `SESSION_SECRET` | In production | Signs session cookies. The app refuses to start sessions in production without it. Generate with `openssl rand -hex 32`. |
| `SECURE_COOKIES` | Behind HTTPS | Set to `true` to mark the session cookie `Secure`. |
| `BLOB_READ_WRITE_TOKEN` | No | Store admin-uploaded product images in Vercel Blob. Without it, uploads are written to `public/img/products`. |

## Deployment

- **Vercel** (current production): connect the repo, add a Neon Postgres
  database (which sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`) and a Blob
  store, and set `SESSION_SECRET` and `SECURE_COOKIES=true`. `vercel.json`
  makes every build run `prisma migrate deploy && next build`.
- **Docker / Docker Compose**: see [DOCKER.md](DOCKER.md).
- **Pterodactyl / Pelican panel**: see [PTERODACTYL.md](PTERODACTYL.md).

Seeding is not part of the Vercel build. Run `npx prisma db seed` once against
the production database if you want the default catalogue there.
