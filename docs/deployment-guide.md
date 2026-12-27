# Docker Deployment Guide

## Prerequisites

- Docker Engine
- Docker Compose
- Git

## Environment setup

Create the untracked runtime environment file:

```bash
cp .env.example .env
```

Do not commit `.env`. Replace the example password and JWT secret with long local values before deployment.

## Build and start

```bash
docker compose build
docker compose up -d
docker compose ps
```

Expected status:

- `database`: running and healthy
- `backend`: running and healthy
- `frontend`: running

The frontend is available at `http://localhost:3000`. The API is available at `http://localhost:4000/api`.

## Inspect and test

```bash
docker compose logs
curl http://localhost:4000/api/health
docker compose exec database pg_isready -U peopleflow -d peopleflow
docker compose exec database psql -U peopleflow -d peopleflow -c "SELECT COUNT(*) FROM employees;"
```

## Persistent storage test

1. Start Compose.
2. Add or update a database record.
3. Run `docker compose down`.
4. Run `docker compose up -d`.
5. Query the record again.

The named volume `peopleflow-postgres` survives container recreation.

## Shutdown

```bash
docker compose down
```

To delete database data permanently:

```bash
docker compose down -v
```

