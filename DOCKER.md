# Docker Deployment Guide

## Prerequisites

- Docker and Docker Compose installed on the server
- A reverse proxy (nginx, Caddy, etc.) already running on the same server

## First-time setup

### 1. Generate a session secret

```sh
openssl rand -hex 32
```

Copy the output and replace `change-me-in-production` in `docker-compose.yml`:

```yaml
SESSION_SECRET: your-generated-secret-here
```

### 2. Build and start

```sh
docker compose up -d --build
```

The container will:
1. Apply any pending migrations to the database (`prisma migrate deploy`)
2. Seed the default users and products (safe to re-run)
3. Start the Next.js server on port 3000

The port is bound to `127.0.0.1:3000` — it is only reachable from the server itself, not from the internet.

## Reverse proxy configuration

### nginx

```nginx
server {
    listen 443 ssl;
    server_name yourdomain.com;

    # ... your SSL cert config ...

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

### Caddy

```caddy
yourdomain.com {
    reverse_proxy 127.0.0.1:3000
}
```

## Common commands

| Task | Command |
|---|---|
| Start | `docker compose up -d` |
| Stop | `docker compose down` |
| Rebuild and restart | `docker compose up -d --build` |
| View logs | `docker compose logs -f app` |
| Open a shell in the container | `docker compose exec app sh` |

## Updating the app

```sh
docker compose up -d --build
```

Docker will build a new image and swap the container with zero manual steps. The database volume is preserved across rebuilds.

## Database

Postgres runs in the `db` service and stores its data in a named Docker volume (`db_data`). It persists across container restarts and rebuilds.

### Backup

```sh
docker compose exec db pg_dump -U nukem nukem > backup.sql
```

### Restore

```sh
docker compose exec -T db psql -U nukem nukem < backup.sql
docker compose restart app
```

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Postgres connection string. The compose file points it at the `db` service. |
| `DATABASE_URL_UNPOOLED` | Yes | Direct (non-pooled) connection used for migrations. Same as `DATABASE_URL` in Docker. |
| `SESSION_SECRET` | Yes | Secret used to sign JWT session tokens. Must be a strong random value. |
| `SECURE_COOKIES` | Yes | Set to `true` — required since users connect over HTTPS via the reverse proxy. |

## Troubleshooting

**Container exits immediately**
Check the logs: `docker compose logs app`

**Session issues / getting logged out**
- Confirm `SESSION_SECRET` is set and has not changed between rebuilds.
- Confirm the reverse proxy is forwarding the `Host` header correctly.

**Database errors on startup**
The entrypoint runs `prisma migrate deploy` before starting. If it fails, check `docker compose logs db` and that the migrations in `prisma/migrations` match the database. Back up and inspect the database, or drop the volume to start fresh:
```sh
docker compose down -v
docker compose up -d --build
```
> **Warning:** `-v` deletes all data in the volume.
